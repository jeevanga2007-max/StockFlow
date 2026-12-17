import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

// Dashboard overview stats (all fetched live from PostgreSQL)
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const countsRes = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM products WHERE is_archived = FALSE) AS total_products,
        (SELECT COUNT(*)::int FROM warehouses WHERE is_active = TRUE) AS total_warehouses,
        (SELECT COUNT(*)::int FROM suppliers WHERE is_active = TRUE) AS total_suppliers,
        (SELECT COUNT(*)::int FROM purchase_orders WHERE status IN ('PENDING', 'APPROVED')) AS pending_purchase_orders,
        (SELECT COUNT(*)::int FROM sales_orders WHERE status IN ('PENDING', 'CONFIRMED')) AS pending_sales_orders
    `);

    const valueRes = await query(`
      SELECT COALESCE(SUM(i.quantity_on_hand * p.unit_price), 0)::NUMERIC(14, 2) AS total_inventory_value
      FROM inventory i
      JOIN products p ON p.id = i.product_id
    `);

    const lowStockRes = await query(`
      SELECT
        p.id AS product_id, p.sku, p.name AS product_name,
        w.name AS warehouse_name, i.quantity_available, p.reorder_level
      FROM inventory i
      JOIN products p ON p.id = i.product_id
      JOIN warehouses w ON w.id = i.warehouse_id
      WHERE p.is_archived = FALSE AND i.quantity_available <= p.reorder_level
      ORDER BY i.quantity_available ASC
    `);

    const warehouseRes = await query(`
      SELECT
        w.id, w.name AS warehouse_name, w.code,
        COALESCE(SUM(i.quantity_on_hand), 0)::int AS total_units,
        COALESCE(SUM(i.quantity_on_hand * p.unit_price), 0)::NUMERIC(14, 2) AS total_value
      FROM warehouses w
      LEFT JOIN inventory i ON i.warehouse_id = w.id
      LEFT JOIN products p ON p.id = i.product_id
      GROUP BY w.id, w.name, w.code
      ORDER BY total_value DESC
    `);

    const movementsRes = await query(`
      SELECT
        sm.id, sm.movement_type, sm.quantity, sm.notes, sm.created_at,
        p.sku, p.name AS product_name, w.name AS warehouse_name
      FROM stock_movements sm
      JOIN products p ON p.id = sm.product_id
      JOIN warehouses w ON w.id = sm.warehouse_id
      ORDER BY sm.created_at DESC
      LIMIT 8
    `);

    res.json({
      success: true,
      data: {
        stats: {
          ...countsRes.rows[0],
          total_inventory_value: valueRes.rows[0].total_inventory_value,
          low_stock_count: lowStockRes.rows.length,
        },
        low_stock_products: lowStockRes.rows,
        warehouse_distribution: warehouseRes.rows,
        recent_movements: movementsRes.rows,
      },
    });
  })
);

// Simple analytics & summary reports using JOIN, GROUP BY, COUNT, SUM
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const salesByStatus = await query(`
      SELECT status, COUNT(*)::int AS order_count, COALESCE(SUM(total_amount), 0)::NUMERIC(14, 2) AS total_amount
      FROM sales_orders
      GROUP BY status
      ORDER BY order_count DESC
    `);

    const purchasesByStatus = await query(`
      SELECT status, COUNT(*)::int AS order_count, COALESCE(SUM(total_amount), 0)::NUMERIC(14, 2) AS total_amount
      FROM purchase_orders
      GROUP BY status
      ORDER BY order_count DESC
    `);

    const inventoryByCategory = await query(`
      SELECT
        c.name AS category_name,
        COUNT(DISTINCT p.id)::int AS product_count,
        COALESCE(SUM(i.quantity_on_hand), 0)::int AS total_units,
        COALESCE(SUM(i.quantity_on_hand * p.unit_price), 0)::NUMERIC(14, 2) AS total_value
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_archived = FALSE
      LEFT JOIN inventory i ON i.product_id = p.id
      GROUP BY c.id, c.name
      ORDER BY total_value DESC
    `);

    const topProducts = await query(`
      SELECT
        p.sku, p.name AS product_name,
        COALESCE(SUM(soi.quantity), 0)::int AS units_sold,
        COALESCE(SUM(soi.line_total), 0)::NUMERIC(14, 2) AS revenue
      FROM products p
      LEFT JOIN sales_order_items soi ON soi.product_id = p.id
      GROUP BY p.id, p.sku, p.name
      ORDER BY units_sold DESC, revenue DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        sales_by_status: salesByStatus.rows,
        purchases_by_status: purchasesByStatus.rows,
        inventory_by_category: inventoryByCategory.rows,
        top_products: topProducts.rows,
      },
    });
  })
);

export default router;
