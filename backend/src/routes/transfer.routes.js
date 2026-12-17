import { Router } from 'express';
import { query, withTransaction } from '../config/db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(authenticate);

// List all warehouse transfers with product and warehouse names
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT
         wt.*,
         p.sku,
         p.name AS product_name,
         sw.name AS source_warehouse_name,
         dw.name AS destination_warehouse_name,
         u.full_name AS initiated_by_name
       FROM warehouse_transfers wt
       JOIN products p ON p.id = wt.product_id
       JOIN warehouses sw ON sw.id = wt.source_warehouse_id
       JOIN warehouses dw ON dw.id = wt.destination_warehouse_id
       LEFT JOIN users u ON u.id = wt.initiated_by
       ORDER BY wt.created_at DESC`
    );
    res.json({ success: true, data: rows });
  })
);

// Transfer stock from one warehouse to another inside a transaction
router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  asyncHandler(async (req, res) => {
    const productId = Number(req.body.product_id);
    const sourceId = Number(req.body.source_warehouse_id);
    const destId = Number(req.body.destination_warehouse_id);
    const quantity = Number(req.body.quantity);
    const notes = req.body.notes || 'Warehouse stock transfer';

    if (!productId || !sourceId || !destId || !quantity || quantity <= 0) {
      throw new AppError('Valid product, source, destination, and positive quantity are required', 400);
    }
    if (sourceId === destId) {
      throw new AppError('Source and destination warehouses must be different', 400);
    }

    const transfer = await withTransaction(async (client) => {
      // 1. Check available stock in the source warehouse
      const srcRes = await client.query(
        'SELECT id, quantity_available FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE',
        [productId, sourceId]
      );
      const srcInv = srcRes.rows[0];
      if (!srcInv || srcInv.quantity_available < quantity) {
        throw new AppError(
          `Not enough stock in source warehouse (available: ${srcInv ? srcInv.quantity_available : 0})`,
          400
        );
      }

      // 2. Deduct stock from source warehouse
      await client.query(
        'UPDATE inventory SET quantity_on_hand = quantity_on_hand - $1 WHERE id = $2',
        [quantity, srcInv.id]
      );

      // 3. Add stock to destination warehouse (create row if it does not exist)
      await client.query(
        `INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand)
         VALUES ($1, $2, $3)
         ON CONFLICT (product_id, warehouse_id)
         DO UPDATE SET quantity_on_hand = inventory.quantity_on_hand + EXCLUDED.quantity_on_hand`,
        [productId, destId, quantity]
      );

      // 4. Create the transfer record
      const transferNumber = `TRF-${Date.now()}`;
      const trfRes = await client.query(
        `INSERT INTO warehouse_transfers
           (transfer_number, product_id, source_warehouse_id, destination_warehouse_id, quantity, status, notes, initiated_by, completed_at)
         VALUES ($1, $2, $3, $4, $5, 'COMPLETED', $6, $7, NOW())
         RETURNING *`,
        [transferNumber, productId, sourceId, destId, quantity, notes, req.user.id]
      );
      const created = trfRes.rows[0];

      // 5. Log both TRANSFER_OUT and TRANSFER_IN in stock_movements
      await client.query(
        `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, reference_id, notes, performed_by)
         VALUES
           ($1, $2, 'TRANSFER_OUT', $3, 'WAREHOUSE_TRANSFER', $4, $5, $6),
           ($1, $7, 'TRANSFER_IN', $3, 'WAREHOUSE_TRANSFER', $4, $5, $6)`,
        [productId, sourceId, quantity, created.id, notes, req.user.id, destId]
      );

      return created;
    });

    res.status(201).json({ success: true, data: transfer });
  })
);

export default router;
