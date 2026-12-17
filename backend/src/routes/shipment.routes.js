import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(authenticate);

const VALID_STATUSES = ['PENDING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'DELAYED'];

// List all shipments with sales order and customer details
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT
         sh.*,
         so.so_number,
         so.status AS order_status,
         c.name AS customer_name
       FROM shipments sh
       JOIN sales_orders so ON so.id = sh.sales_order_id
       JOIN customers c ON c.id = so.customer_id
       ORDER BY sh.created_at DESC`
    );
    res.json({ success: true, data: rows });
  })
);

// Get one shipment and its tracking history
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT sh.*, so.so_number, c.name AS customer_name
       FROM shipments sh
       JOIN sales_orders so ON so.id = sh.sales_order_id
       JOIN customers c ON c.id = so.customer_id
       WHERE sh.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) throw new AppError('Shipment not found', 404);

    const historyRes = await query(
      'SELECT * FROM shipment_tracking_history WHERE shipment_id = $1 ORDER BY recorded_at DESC',
      [req.params.id]
    );
    res.json({ success: true, data: { ...rows[0], history: historyRes.rows } });
  })
);

// Create a new shipment for a sales order
router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  asyncHandler(async (req, res) => {
    const salesOrderId = Number(req.body.sales_order_id);
    const carrier = req.body.carrier || 'StockFlow Express';
    const estimatedDate = req.body.estimated_delivery_date || null;
    const notes = req.body.notes || null;

    if (!salesOrderId) {
      throw new AppError('sales_order_id is required', 400);
    }

    const trackingNumber = `TRK-SF-${Date.now()}`;
    const { rows } = await query(
      `INSERT INTO shipments (sales_order_id, tracking_number, carrier, status, estimated_delivery_date, notes)
       VALUES ($1, $2, $3, 'PENDING', $4, $5)
       RETURNING *`,
      [salesOrderId, trackingNumber, carrier, estimatedDate, notes]
    );

    res.status(201).json({ success: true, data: rows[0] });
  })
);

// Update shipment status (PENDING -> DISPATCHED -> IN_TRANSIT -> DELIVERED / DELAYED)
router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${VALID_STATUSES.join(', ')}`, 400);
    }

    const { rows } = await query(
      `UPDATE shipments
       SET status = $1,
           notes = COALESCE($2, notes),
           dispatch_date = CASE WHEN $1 = 'DISPATCHED' AND dispatch_date IS NULL THEN NOW() ELSE dispatch_date END,
           actual_delivery_date = CASE WHEN $1 = 'DELIVERED' THEN NOW() ELSE actual_delivery_date END
       WHERE id = $3
       RETURNING *`,
      [status, notes || null, req.params.id]
    );

    if (!rows[0]) throw new AppError('Shipment not found', 404);
    res.json({ success: true, data: rows[0] });
  })
);

export default router;
