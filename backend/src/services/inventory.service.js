import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listInventory(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'quantity_on_hand', 'quantity_available', 'quantity_reserved', 'updated_at'],
    'updated_at'
  );

  const filters = ['p.is_archived = FALSE'];
  const values = [];

  if (queryParams.warehouse_id) {
    values.push(Number(queryParams.warehouse_id));
    filters.push(`i.warehouse_id = $${values.length}`);
  }
  if (queryParams.product_id) {
    values.push(Number(queryParams.product_id));
    filters.push(`i.product_id = $${values.length}`);
  }
  if (queryParams.low_stock === 'true') {
    filters.push('i.quantity_available <= p.reorder_level');
  }
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    filters.push(`(p.name ILIKE $${values.length} OR p.sku ILIKE $${values.length} OR w.name ILIKE $${values.length})`);
  }

  const whereClause = `WHERE ${filters.join(' AND ')}`;

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN warehouses w ON w.id = i.warehouse_id
     ${whereClause}`,
    values
  );
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       i.*,
       p.sku,
       p.name AS product_name,
       p.unit_price,
       p.reorder_level,
       c.name AS category_name,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       (i.quantity_available <= p.reorder_level) AS is_low_stock
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN categories c ON c.id = p.category_id
     JOIN warehouses w ON w.id = i.warehouse_id
     ${whereClause}
     ORDER BY i.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getLowStockAlerts() {
  const { rows } = await query('SELECT * FROM v_low_stock_alerts ORDER BY deficit DESC');
  return rows;
}

export async function listStockMovements(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, ['created_at'], 'created_at');

  const filters = [];
  const values = [];

  if (queryParams.product_id) {
    values.push(Number(queryParams.product_id));
    filters.push(`sm.product_id = $${values.length}`);
  }
  if (queryParams.warehouse_id) {
    values.push(Number(queryParams.warehouse_id));
    filters.push(`sm.warehouse_id = $${values.length}`);
  }
  if (queryParams.movement_type) {
    values.push(queryParams.movement_type);
    filters.push(`sm.movement_type = $${values.length}`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM stock_movements sm ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       sm.*,
       p.sku,
       p.name AS product_name,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       u.full_name AS performed_by_name
     FROM stock_movements sm
     JOIN products p ON p.id = sm.product_id
     JOIN warehouses w ON w.id = sm.warehouse_id
     LEFT JOIN users u ON u.id = sm.performed_by
     ${whereClause}
     ORDER BY sm.created_at DESC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function stockIn({ product_id, warehouse_id, quantity, notes }, userId) {
  return withTransaction(async (client) => {
    const invRes = await client.query(
      `INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand, quantity_reserved, damaged_quantity)
       VALUES ($1, $2, $3, 0, 0)
       ON CONFLICT (product_id, warehouse_id)
       DO UPDATE SET quantity_on_hand = inventory.quantity_on_hand + EXCLUDED.quantity_on_hand
       RETURNING *`,
      [product_id, warehouse_id, quantity]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, notes, performed_by)
       VALUES ($1, $2, 'IN', $3, 'MANUAL', $4, $5)`,
      [product_id, warehouse_id, quantity, notes || 'Manual stock-in', userId]
    );

    return invRes.rows[0];
  });
}

export async function stockOut({ product_id, warehouse_id, quantity, notes }, userId) {
  return withTransaction(async (client) => {
    const lockRes = await client.query(
      `SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE`,
      [product_id, warehouse_id]
    );
    const inv = lockRes.rows[0];
    if (!inv || inv.quantity_available < quantity) {
      throw new AppError(
        `Insufficient available stock (available: ${inv ? inv.quantity_available : 0})`,
        400
      );
    }

    const updated = await client.query(
      `UPDATE inventory
       SET quantity_on_hand = quantity_on_hand - $1
       WHERE id = $2
       RETURNING *`,
      [quantity, inv.id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, notes, performed_by)
       VALUES ($1, $2, 'OUT', $3, 'MANUAL', $4, $5)`,
      [product_id, warehouse_id, quantity, notes || 'Manual stock-out', userId]
    );

    return updated.rows[0];
  });
}

export async function adjustStock({ product_id, warehouse_id, new_quantity, notes }, userId) {
  return withTransaction(async (client) => {
    const lockRes = await client.query(
      `SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE`,
      [product_id, warehouse_id]
    );
    const inv = lockRes.rows[0];

    if (!inv) {
      if (new_quantity === 0) {
        throw new AppError('Inventory record does not exist for this product and warehouse', 404);
      }
      const created = await client.query(
        `INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand) VALUES ($1, $2, $3) RETURNING *`,
        [product_id, warehouse_id, new_quantity]
      );
      await client.query(
        `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, notes, performed_by)
         VALUES ($1, $2, 'ADJUSTMENT', $3, 'MANUAL', $4, $5)`,
        [product_id, warehouse_id, new_quantity, notes || 'Initial stock adjustment', userId]
      );
      return created.rows[0];
    }

    if (new_quantity < inv.quantity_reserved) {
      throw new AppError(
        `New quantity (${new_quantity}) cannot be less than reserved quantity (${inv.quantity_reserved})`,
        400
      );
    }

    const diff = Math.abs(new_quantity - inv.quantity_on_hand);
    const updated = await client.query(
      `UPDATE inventory SET quantity_on_hand = $1 WHERE id = $2 RETURNING *`,
      [new_quantity, inv.id]
    );

    if (diff > 0) {
      await client.query(
        `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, notes, performed_by)
         VALUES ($1, $2, 'ADJUSTMENT', $3, 'MANUAL', $4, $5)`,
        [
          product_id,
          warehouse_id,
          diff,
          notes || `Adjusted from ${inv.quantity_on_hand} to ${new_quantity}`,
          userId,
        ]
      );
    }

    return updated.rows[0];
  });
}

export async function recordDamagedStock({ product_id, warehouse_id, quantity, notes }, userId) {
  return withTransaction(async (client) => {
    const lockRes = await client.query(
      `SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE`,
      [product_id, warehouse_id]
    );
    const inv = lockRes.rows[0];
    if (!inv || inv.quantity_available < quantity) {
      throw new AppError(
        `Insufficient available stock to mark damaged (available: ${inv ? inv.quantity_available : 0})`,
        400
      );
    }

    const updated = await client.query(
      `UPDATE inventory
       SET quantity_on_hand = quantity_on_hand - $1,
           damaged_quantity = damaged_quantity + $1
       WHERE id = $2
       RETURNING *`,
      [quantity, inv.id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, notes, performed_by)
       VALUES ($1, $2, 'DAMAGED', $3, 'MANUAL', $4, $5)`,
      [product_id, warehouse_id, quantity, notes || 'Damaged stock recorded', userId]
    );

    return updated.rows[0];
  });
}
