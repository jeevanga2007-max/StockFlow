-- ============================================================================
-- StockFlow: Reporting & Analytics Database Views
-- ============================================================================

-- 1. Low-Stock Alerts View
CREATE OR REPLACE VIEW v_low_stock_alerts AS
SELECT
    i.id AS inventory_id,
    p.id AS product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    w.id AS warehouse_id,
    w.name AS warehouse_name,
    w.code AS warehouse_code,
    i.quantity_on_hand,
    i.quantity_reserved,
    i.quantity_available,
    p.reorder_level,
    (p.reorder_level - i.quantity_available) AS deficit
FROM inventory i
JOIN products p ON p.id = i.product_id
JOIN categories c ON c.id = p.category_id
JOIN warehouses w ON w.id = i.warehouse_id
WHERE p.is_archived = FALSE
  AND i.quantity_available <= p.reorder_level;

-- 2. Warehouse Inventory Summary View
CREATE OR REPLACE VIEW v_warehouse_inventory_summary AS
SELECT
    w.id AS warehouse_id,
    w.name AS warehouse_name,
    w.code AS warehouse_code,
    w.location,
    w.capacity,
    COUNT(DISTINCT i.product_id) AS distinct_products,
    COALESCE(SUM(i.quantity_on_hand), 0) AS total_units_on_hand,
    COALESCE(SUM(i.quantity_reserved), 0) AS total_units_reserved,
    COALESCE(SUM(i.quantity_available), 0) AS total_units_available,
    COALESCE(SUM(i.quantity_on_hand * p.unit_price), 0)::NUMERIC(14, 2) AS total_inventory_value
FROM warehouses w
LEFT JOIN inventory i ON i.warehouse_id = w.id
LEFT JOIN products p ON p.id = i.product_id
GROUP BY w.id, w.name, w.code, w.location, w.capacity;

-- 3. Monthly Sales & Purchases Comparison View
CREATE OR REPLACE VIEW v_monthly_sales_purchases AS
WITH months AS (
    SELECT DATE_TRUNC('month', d)::DATE AS month_start
    FROM GENERATE_SERIES(
        DATE_TRUNC('month', NOW()) - INTERVAL '11 months',
        DATE_TRUNC('month', NOW()),
        INTERVAL '1 month'
    ) AS d
),
sales AS (
    SELECT
        DATE_TRUNC('month', order_date)::DATE AS month_start,
        COUNT(*) AS sales_order_count,
        COALESCE(SUM(total_amount), 0) AS total_sales
    FROM sales_orders
    WHERE status NOT IN ('CANCELLED')
    GROUP BY 1
),
purchases AS (
    SELECT
        DATE_TRUNC('month', created_at)::DATE AS month_start,
        COUNT(*) AS purchase_order_count,
        COALESCE(SUM(total_amount), 0) AS total_purchases
    FROM purchase_orders
    WHERE status NOT IN ('CANCELLED')
    GROUP BY 1
)
SELECT
    TO_CHAR(m.month_start, 'YYYY-MM') AS month_key,
    TO_CHAR(m.month_start, 'Mon YYYY') AS month_label,
    COALESCE(s.sales_order_count, 0) AS sales_order_count,
    COALESCE(s.total_sales, 0)::NUMERIC(14, 2) AS total_sales,
    COALESCE(p.purchase_order_count, 0) AS purchase_order_count,
    COALESCE(p.total_purchases, 0)::NUMERIC(14, 2) AS total_purchases
FROM months m
LEFT JOIN sales s ON s.month_start = m.month_start
LEFT JOIN purchases p ON p.month_start = m.month_start
ORDER BY m.month_start;

-- 4. Supplier Performance View
CREATE OR REPLACE VIEW v_supplier_performance AS
SELECT
    s.id AS supplier_id,
    s.name AS supplier_name,
    s.contact_person,
    s.email,
    COUNT(po.id) AS total_orders,
    COUNT(po.id) FILTER (WHERE po.status = 'RECEIVED') AS received_orders,
    COUNT(po.id) FILTER (WHERE po.status IN ('PENDING', 'APPROVED')) AS pending_orders,
    COALESCE(SUM(po.total_amount) FILTER (WHERE po.status <> 'CANCELLED'), 0)::NUMERIC(14, 2) AS total_spend
FROM suppliers s
LEFT JOIN purchase_orders po ON po.supplier_id = s.id
GROUP BY s.id, s.name, s.contact_person, s.email;

-- 5. Top-Selling Products View
CREATE OR REPLACE VIEW v_top_selling_products AS
SELECT
    p.id AS product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    COALESCE(SUM(soi.quantity), 0) AS total_units_sold,
    COALESCE(SUM(soi.line_total), 0)::NUMERIC(14, 2) AS total_revenue
FROM products p
JOIN categories c ON c.id = p.category_id
LEFT JOIN sales_order_items soi ON soi.product_id = p.id
LEFT JOIN sales_orders so ON so.id = soi.sales_order_id AND so.status IN ('CONFIRMED', 'DISPATCHED', 'DELIVERED')
GROUP BY p.id, p.sku, p.name, c.name
ORDER BY total_units_sold DESC, total_revenue DESC;
