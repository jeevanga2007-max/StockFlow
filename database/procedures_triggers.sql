-- ============================================================================
-- StockFlow: Stored Procedures & Triggers
-- ============================================================================

-- 1. Trigger Function: Generic updated_at timestamp maintainer
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_warehouses_updated_at BEFORE UPDATE ON warehouses FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_po_updated_at BEFORE UPDATE ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_so_updated_at BEFORE UPDATE ON sales_orders FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_shipments_updated_at BEFORE UPDATE ON shipments FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- 2. Trigger Function: Automatic Audit Logging for Inventory & Orders
CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data)
        VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', NULL, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data)
        VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data)
        VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD), NULL);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_inventory
AFTER INSERT OR UPDATE OR DELETE ON inventory
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_purchase_orders
AFTER INSERT OR UPDATE OR DELETE ON purchase_orders
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_sales_orders
AFTER INSERT OR UPDATE OR DELETE ON sales_orders
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- 3. Trigger Function: Sync Shipment Tracking History on Status Insert/Update
CREATE OR REPLACE FUNCTION fn_sync_shipment_history()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
        INSERT INTO shipment_tracking_history (shipment_id, status, remarks)
        VALUES (NEW.id, NEW.status, COALESCE(NEW.notes, 'Status updated to ' || NEW.status));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_shipment_history
AFTER INSERT OR UPDATE ON shipments
FOR EACH ROW EXECUTE FUNCTION fn_sync_shipment_history();

-- 4. Stored Procedure: Atomic Warehouse-to-Warehouse Stock Transfer
CREATE OR REPLACE PROCEDURE sp_transfer_stock(
    p_product_id INT,
    p_source_warehouse_id INT,
    p_dest_warehouse_id INT,
    p_quantity INT,
    p_user_id INT,
    p_transfer_number VARCHAR,
    p_notes TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_available INT;
    v_transfer_id INT;
BEGIN
    IF p_source_warehouse_id = p_dest_warehouse_id THEN
        RAISE EXCEPTION 'Source and destination warehouses must be different';
    END IF;

    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'Transfer quantity must be greater than zero';
    END IF;

    -- Lock source inventory row to prevent race conditions
    SELECT quantity_available INTO v_available
    FROM inventory
    WHERE product_id = p_product_id AND warehouse_id = p_source_warehouse_id
    FOR UPDATE;

    IF v_available IS NULL OR v_available < p_quantity THEN
        RAISE EXCEPTION 'Insufficient available stock in source warehouse (available: %)', COALESCE(v_available, 0);
    END IF;

    -- Deduct from source
    UPDATE inventory
    SET quantity_on_hand = quantity_on_hand - p_quantity
    WHERE product_id = p_product_id AND warehouse_id = p_source_warehouse_id;

    -- Upsert into destination
    INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand, quantity_reserved, damaged_quantity)
    VALUES (p_product_id, p_dest_warehouse_id, p_quantity, 0, 0)
    ON CONFLICT (product_id, warehouse_id)
    DO UPDATE SET quantity_on_hand = inventory.quantity_on_hand + EXCLUDED.quantity_on_hand;

    -- Record completed transfer
    INSERT INTO warehouse_transfers (
        transfer_number, product_id, source_warehouse_id, destination_warehouse_id,
        quantity, status, notes, initiated_by, completed_at
    )
    VALUES (
        p_transfer_number, p_product_id, p_source_warehouse_id, p_dest_warehouse_id,
        p_quantity, 'COMPLETED', p_notes, p_user_id, NOW()
    )
    RETURNING id INTO v_transfer_id;

    -- Log both stock movements
    INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, reference_id, notes, performed_by)
    VALUES
        (p_product_id, p_source_warehouse_id, 'TRANSFER_OUT', p_quantity, 'WAREHOUSE_TRANSFER', v_transfer_id, p_notes, p_user_id),
        (p_product_id, p_dest_warehouse_id, 'TRANSFER_IN', p_quantity, 'WAREHOUSE_TRANSFER', v_transfer_id, p_notes, p_user_id);
END;
$$;

-- 5. Stored Procedure: Receive Purchase Order Atomically
CREATE OR REPLACE PROCEDURE sp_receive_purchase_order(
    p_po_id INT,
    p_user_id INT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_po RECORD;
    v_item RECORD;
BEGIN
    SELECT * INTO v_po FROM purchase_orders WHERE id = p_po_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Purchase order % not found', p_po_id;
    END IF;

    IF v_po.status NOT IN ('PENDING', 'APPROVED') THEN
        RAISE EXCEPTION 'Purchase order % cannot be received from status %', v_po.po_number, v_po.status;
    END IF;

    FOR v_item IN
        SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = p_po_id
    LOOP
        INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand, quantity_reserved, damaged_quantity)
        VALUES (v_item.product_id, v_po.warehouse_id, v_item.quantity, 0, 0)
        ON CONFLICT (product_id, warehouse_id)
        DO UPDATE SET quantity_on_hand = inventory.quantity_on_hand + EXCLUDED.quantity_on_hand;

        INSERT INTO stock_movements (
            product_id, warehouse_id, movement_type, quantity,
            reference_type, reference_id, notes, performed_by
        )
        VALUES (
            v_item.product_id, v_po.warehouse_id, 'IN', v_item.quantity,
            'PURCHASE_ORDER', p_po_id, 'Received PO ' || v_po.po_number, p_user_id
        );
    END LOOP;

    UPDATE purchase_orders
    SET status = 'RECEIVED',
        received_date = NOW(),
        approved_by = COALESCE(approved_by, p_user_id)
    WHERE id = p_po_id;
END;
$$;
