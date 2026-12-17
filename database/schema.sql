-- ============================================================================
-- StockFlow: Smart Inventory & Supply Chain Management System
-- Phase 2: Normalized PostgreSQL Schema (3NF)
-- ============================================================================

-- Drop in reverse dependency order for clean re-runs in development
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS shipment_tracking_history CASCADE;
DROP TABLE IF EXISTS shipments CASCADE;
DROP TABLE IF EXISTS sales_order_items CASCADE;
DROP TABLE IF EXISTS sales_orders CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS purchase_order_items CASCADE;
DROP TABLE IF EXISTS purchase_orders CASCADE;
DROP TABLE IF EXISTS warehouse_transfers CASCADE;
DROP TABLE IF EXISTS stock_movements CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS warehouses CASCADE;
DROP TABLE IF EXISTS supplier_products CASCADE;
DROP TABLE IF EXISTS suppliers CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users (RBAC)
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(32) NOT NULL CHECK (role IN ('ADMIN', 'WAREHOUSE_MANAGER', 'SALES_PURCHASE_MANAGER')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories
CREATE TABLE categories (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    description     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Products
CREATE TABLE products (
    id              SERIAL PRIMARY KEY,
    sku             VARCHAR(64) NOT NULL UNIQUE,
    name            VARCHAR(160) NOT NULL,
    description     TEXT,
    category_id     INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    unit_price      NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    reorder_level   INT NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
    image_url       TEXT,
    is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Suppliers
CREATE TABLE suppliers (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(160) NOT NULL,
    contact_person  VARCHAR(120),
    email           VARCHAR(160) NOT NULL UNIQUE,
    phone           VARCHAR(40),
    address         TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Supplier-Product Mapping (M:N)
CREATE TABLE supplier_products (
    id              SERIAL PRIMARY KEY,
    supplier_id     INT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    product_id      INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    supply_price    NUMERIC(12, 2) NOT NULL CHECK (supply_price >= 0),
    lead_time_days  INT NOT NULL DEFAULT 3 CHECK (lead_time_days >= 0),
    is_preferred    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_supplier_product UNIQUE (supplier_id, product_id)
);

-- 6. Warehouses
CREATE TABLE warehouses (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(140) NOT NULL UNIQUE,
    code            VARCHAR(32) NOT NULL UNIQUE,
    location        VARCHAR(200) NOT NULL,
    capacity        INT NOT NULL CHECK (capacity > 0),
    manager_id      INT REFERENCES users(id) ON DELETE SET NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Inventory (Real-time stock per product & warehouse)
CREATE TABLE inventory (
    id                  SERIAL PRIMARY KEY,
    product_id          INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    warehouse_id        INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    quantity_on_hand    INT NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
    quantity_reserved   INT NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
    quantity_available  INT GENERATED ALWAYS AS (quantity_on_hand - quantity_reserved) STORED,
    damaged_quantity    INT NOT NULL DEFAULT 0 CHECK (damaged_quantity >= 0),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_reserved_le_on_hand CHECK (quantity_reserved <= quantity_on_hand),
    CONSTRAINT uq_inventory_product_warehouse UNIQUE (product_id, warehouse_id)
);

-- 8. Stock Movements (Immutable Ledger)
CREATE TABLE stock_movements (
    id              SERIAL PRIMARY KEY,
    product_id      INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    warehouse_id    INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    movement_type   VARCHAR(24) NOT NULL CHECK (
                        movement_type IN ('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT', 'DAMAGED', 'RETURN')
                    ),
    quantity        INT NOT NULL CHECK (quantity > 0),
    reference_type  VARCHAR(40),
    reference_id    INT,
    notes           TEXT,
    performed_by    INT REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Warehouse Transfers
CREATE TABLE warehouse_transfers (
    id                          SERIAL PRIMARY KEY,
    transfer_number             VARCHAR(40) NOT NULL UNIQUE,
    product_id                  INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    source_warehouse_id         INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    destination_warehouse_id    INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    quantity                    INT NOT NULL CHECK (quantity > 0),
    status                      VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (
                                    status IN ('PENDING', 'COMPLETED', 'CANCELLED')
                                ),
    notes                       TEXT,
    initiated_by                INT REFERENCES users(id) ON DELETE SET NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at                TIMESTAMPTZ,
    CONSTRAINT chk_distinct_warehouses CHECK (source_warehouse_id <> destination_warehouse_id)
);

-- 10. Purchase Orders
CREATE TABLE purchase_orders (
    id              SERIAL PRIMARY KEY,
    po_number       VARCHAR(40) NOT NULL UNIQUE,
    supplier_id     INT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    warehouse_id    INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    status          VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (
                        status IN ('DRAFT', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED')
                    ),
    total_amount    NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    expected_date   DATE,
    received_date   TIMESTAMPTZ,
    notes           TEXT,
    created_by      INT REFERENCES users(id) ON DELETE SET NULL,
    approved_by     INT REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Purchase Order Items
CREATE TABLE purchase_order_items (
    id                  SERIAL PRIMARY KEY,
    purchase_order_id   INT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id          INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity            INT NOT NULL CHECK (quantity > 0),
    unit_cost           NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
    line_total          NUMERIC(14, 2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
    CONSTRAINT uq_po_product UNIQUE (purchase_order_id, product_id)
);

-- 12. Customers
CREATE TABLE customers (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(160) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    phone           VARCHAR(40),
    address         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Sales Orders
CREATE TABLE sales_orders (
    id              SERIAL PRIMARY KEY,
    so_number       VARCHAR(40) NOT NULL UNIQUE,
    customer_id     INT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    warehouse_id    INT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    status          VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (
                        status IN ('PENDING', 'CONFIRMED', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'RETURNED')
                    ),
    total_amount    NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    order_date      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes           TEXT,
    created_by      INT REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Sales Order Items
CREATE TABLE sales_order_items (
    id              SERIAL PRIMARY KEY,
    sales_order_id  INT NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
    product_id      INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity        INT NOT NULL CHECK (quantity > 0),
    unit_price      NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    line_total      NUMERIC(14, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    CONSTRAINT uq_so_product UNIQUE (sales_order_id, product_id)
);

-- 15. Shipments
CREATE TABLE shipments (
    id                      SERIAL PRIMARY KEY,
    sales_order_id          INT NOT NULL UNIQUE REFERENCES sales_orders(id) ON DELETE RESTRICT,
    tracking_number         VARCHAR(64) NOT NULL UNIQUE,
    carrier                 VARCHAR(80) NOT NULL DEFAULT 'StockFlow Express',
    status                  VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (
                                status IN ('PENDING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'DELAYED')
                            ),
    dispatch_date           TIMESTAMPTZ,
    estimated_delivery_date DATE,
    actual_delivery_date    TIMESTAMPTZ,
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Shipment Tracking History
CREATE TABLE shipment_tracking_history (
    id              SERIAL PRIMARY KEY,
    shipment_id     INT NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    status          VARCHAR(24) NOT NULL,
    location        VARCHAR(160),
    remarks         TEXT,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Audit Logs
CREATE TABLE audit_logs (
    id              SERIAL PRIMARY KEY,
    table_name      VARCHAR(64) NOT NULL,
    record_id       INT NOT NULL,
    action          VARCHAR(16) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data        JSONB,
    new_data        JSONB,
    changed_by      INT REFERENCES users(id) ON DELETE SET NULL,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Performance Indexes for Frequently Searched & Joined Columns
-- ============================================================================
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_inventory_warehouse ON inventory(warehouse_id);
CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_stock_movements_product_warehouse ON stock_movements(product_id, warehouse_id);
CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at DESC);
CREATE INDEX idx_po_status ON purchase_orders(status);
CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_so_status ON sales_orders(status);
CREATE INDEX idx_so_customer ON sales_orders(customer_id);
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
