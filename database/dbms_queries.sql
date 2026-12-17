-- ============================================================================
-- StockFlow: DBMS Concepts Demonstration Queries
-- Showcases JOINs, Subqueries, Aggregates, GROUP BY + HAVING, Views, & Procedures
-- ============================================================================

-- 1. Multi-table JOIN: Full Inventory Valuation by Product, Category & Warehouse
SELECT
    w.code AS warehouse_code,
    w.name AS warehouse_name,
    c.name AS category,
    p.sku,
    p.name AS product_name,
    i.quantity_on_hand,
    i.quantity_reserved,
    i.quantity_available,
    p.unit_price,
    (i.quantity_on_hand * p.unit_price) AS stock_value
FROM inventory i
JOIN products p ON p.id = i.product_id
JOIN categories c ON c.id = p.category_id
JOIN warehouses w ON w.id = i.warehouse_id
ORDER BY stock_value DESC;

-- 2. GROUP BY + HAVING: Categories with total inventory value > $5,000
SELECT
    c.name AS category_name,
    COUNT(DISTINCT p.id) AS active_products,
    SUM(i.quantity_on_hand) AS total_units,
    SUM(i.quantity_on_hand * p.unit_price)::NUMERIC(14, 2) AS category_value
FROM categories c
JOIN products p ON p.category_id = c.id
JOIN inventory i ON i.product_id = p.id
WHERE p.is_archived = FALSE
GROUP BY c.id, c.name
HAVING SUM(i.quantity_on_hand * p.unit_price) > 5000
ORDER BY category_value DESC;

-- 3. Correlated Subquery: Products priced above their own category average
SELECT
    p.sku,
    p.name,
    c.name AS category_name,
    p.unit_price
FROM products p
JOIN categories c ON c.id = p.category_id
WHERE p.unit_price > (
    SELECT AVG(p2.unit_price)
    FROM products p2
    WHERE p2.category_id = p.category_id
)
ORDER BY p.unit_price DESC;

-- 4. Nested Subquery (IN / NOT IN): Products with zero sales orders yet
SELECT id, sku, name, unit_price
FROM products
WHERE id NOT IN (
    SELECT DISTINCT product_id
    FROM sales_order_items
);

-- 5. Window Function + Aggregate: Top-selling products ranked by revenue
SELECT
    product_id,
    sku,
    product_name,
    total_units_sold,
    total_revenue,
    RANK() OVER (ORDER BY total_revenue DESC) AS revenue_rank
FROM v_top_selling_products;

-- 6. Low-stock alerts from View
SELECT * FROM v_low_stock_alerts ORDER BY deficit DESC;

-- 7. Warehouse summary from View
SELECT * FROM v_warehouse_inventory_summary ORDER BY total_inventory_value DESC;
