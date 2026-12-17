import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listSalesOrders(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'so_number', 'status', 'total_amount', 'order_date'],
    'order_date'
  );

  const filters = [];
  const values = [];

  if (queryParams.status) {
    values.push(queryParams.status);
    filters.push(`so.status = $${values.length}`);
  }
  if (queryParams.customer_id) {
    values.push(Number(queryParams.customer_id));
    filters.push(`so.customer_id = $${values.length}`);
  }
  if (queryParams.warehouse_id) {
    values.push(Number(queryParams.warehouse_id));
    filters.push(`so.warehouse_id = $${values.length}`);
  }
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    filters.push(`(so.so_number ILIKE $${values.length} OR c.name ILIKE $${values.length})`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM sales_orders so
     JOIN customers c ON c.id = so.customer_id
     ${whereClause}`,
    values
  );
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       so.*,
       c.name AS customer_name,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       u.full_name AS created_by_name,
       COUNT(soi.id)::int AS item_count
     FROM sales_orders so
     JOIN customers c ON c.id = so.customer_id
     JOIN warehouses w ON w.id = so.warehouse_id
     LEFT JOIN users u ON u.id = so.created_by
     LEFT JOIN sales_order_items soi ON soi.sales_order_id = so.id
     ${whereClause}
     GROUP BY so.id, c.name, w.name, w.code, u.full_name
     ORDER BY so.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getSalesOrderById(id) {
  const { rows } = await query(
    `SELECT
       so.*,
       c.name AS customer_name,
       c.email AS customer_email,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       u.full_name AS created_by_name
     FROM sales_orders so
     JOIN customers c ON c.id = so.customer_id
     JOIN warehouses w ON w.id = so.warehouse_id
     LEFT JOIN users u ON u.id = so.created_by
     WHERE so.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Sales order not found', 404);

  const itemsRes = await query(
    `SELECT soi.*, p.sku, p.name AS product_name
     FROM sales_order_items soi
     JOIN products p ON p.id = soi.product_id
     WHERE soi.sales_order_id = $1
     ORDER BY soi.id`,
    [id]
  );

  const shipmentRes = await query('SELECT * FROM shipments WHERE sales_order_id = $1', [id]);

  return {
    ...rows[0],
    items: itemsRes.rows,
    shipment: shipmentRes.rows[0] || null,
  };
}

export async function createSalesOrder(payload, userId) {
  return withTransaction(async (client) => {
    const year = new Date().getFullYear();
    const seqRes = await client.query(`SELECT nextval('sales_orders_id_seq') AS next_id`);
    const nextId = Number(seqRes.rows[0].next_id);
    const soNumber = `SO-${year}-${String(nextId).padStart(4, '0')}`;

    const resolvedItems = [];
    let totalAmount = 0;

    for (const item of payload.items) {
      let unitPrice = item.unit_price;
      if (unitPrice === undefined) {
        const prodRes = await client.query('SELECT unit_price FROM products WHERE id = $1', [item.product_id]);
        if (!prodRes.rows[0]) throw new AppError(`Product ${item.product_id} not found`, 404);
        unitPrice = Number(prodRes.rows[0].unit_price);
      }
      totalAmount += Number(item.quantity) * Number(unitPrice);
      resolvedItems.push({ ...item, unit_price: unitPrice });
    }

    await client.query(
      `INSERT INTO sales_orders (id, so_number, customer_id, warehouse_id, status, total_amount, notes, created_by)
       VALUES ($1, $2, $3, $4, 'PENDING', $5, $6, $7)`,
      [nextId, soNumber, payload.customer_id, payload.warehouse_id, totalAmount.toFixed(2), payload.notes || null, userId]
    );

    for (const item of resolvedItems) {
      await client.query(
        `INSERT INTO sales_order_items (sales_order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [nextId, item.product_id, item.quantity, item.unit_price]
      );
    }

    return nextId;
  }).then((id) => getSalesOrderById(id));
}

export async function confirmSalesOrder(id) {
  return withTransaction(async (client) => {
    const soRes = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [id]);
    const so = soRes.rows[0];
    if (!so) throw new AppError('Sales order not found', 404);
    if (so.status !== 'PENDING') {
      throw new AppError(`Sales order ${so.so_number} cannot be confirmed from status ${so.status}`, 400);
    }

    const itemsRes = await client.query('SELECT * FROM sales_order_items WHERE sales_order_id = $1', [id]);

    for (const item of itemsRes.rows) {
      const invRes = await client.query(
        'SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE',
        [item.product_id, so.warehouse_id]
      );
      const inv = invRes.rows[0];
      if (!inv || inv.quantity_available < item.quantity) {
        throw new AppError(
          `Insufficient available stock for product ${item.product_id} (available: ${inv ? inv.quantity_available : 0}, requested: ${item.quantity})`,
          400
        );
      }

      await client.query(
        'UPDATE inventory SET quantity_reserved = quantity_reserved + $1 WHERE id = $2',
        [item.quantity, inv.id]
      );
    }

    const updated = await client.query(
      `UPDATE sales_orders SET status = 'CONFIRMED' WHERE id = $1 RETURNING *`,
      [id]
    );
    return updated.rows[0];
  });
}

export async function dispatchSalesOrder(id, userId) {
  return withTransaction(async (client) => {
    const soRes = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [id]);
    const so = soRes.rows[0];
    if (!so) throw new AppError('Sales order not found', 404);
    if (so.status !== 'CONFIRMED') {
      throw new AppError(`Sales order ${so.so_number} must be CONFIRMED before dispatch`, 400);
    }

    const itemsRes = await client.query('SELECT * FROM sales_order_items WHERE sales_order_id = $1', [id]);

    for (const item of itemsRes.rows) {
      const invRes = await client.query(
        'SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE',
        [item.product_id, so.warehouse_id]
      );
      const inv = invRes.rows[0];
      if (!inv || inv.quantity_on_hand < item.quantity || inv.quantity_reserved < item.quantity) {
        throw new AppError(`Reserved inventory mismatch for product ${item.product_id}`, 400);
      }

      await client.query(
        `UPDATE inventory
         SET quantity_on_hand = quantity_on_hand - $1,
             quantity_reserved = quantity_reserved - $1
         WHERE id = $2`,
        [item.quantity, inv.id]
      );

      await client.query(
        `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, reference_id, notes, performed_by)
         VALUES ($1, $2, 'OUT', $3, 'SALES_ORDER', $4, $5, $6)`,
        [item.product_id, so.warehouse_id, item.quantity, so.id, `Dispatched ${so.so_number}`, userId]
      );
    }

    const updated = await client.query(
      `UPDATE sales_orders SET status = 'DISPATCHED' WHERE id = $1 RETURNING *`,
      [id]
    );
    return updated.rows[0];
  });
}

export async function cancelSalesOrder(id) {
  return withTransaction(async (client) => {
    const soRes = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [id]);
    const so = soRes.rows[0];
    if (!so) throw new AppError('Sales order not found', 404);

    if (!['PENDING', 'CONFIRMED'].includes(so.status)) {
      throw new AppError(`Sales order ${so.so_number} cannot be cancelled from status ${so.status}`, 400);
    }

    if (so.status === 'CONFIRMED') {
      const itemsRes = await client.query('SELECT * FROM sales_order_items WHERE sales_order_id = $1', [id]);
      for (const item of itemsRes.rows) {
        await client.query(
          `UPDATE inventory
           SET quantity_reserved = GREATEST(0, quantity_reserved - $1)
           WHERE product_id = $2 AND warehouse_id = $3`,
          [item.quantity, item.product_id, so.warehouse_id]
        );
      }
    }

    const updated = await client.query(
      `UPDATE sales_orders SET status = 'CANCELLED' WHERE id = $1 RETURNING *`,
      [id]
    );
    return updated.rows[0];
  });
}

export async function returnSalesOrder(id, userId) {
  return withTransaction(async (client) => {
    const soRes = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [id]);
    const so = soRes.rows[0];
    if (!so) throw new AppError('Sales order not found', 404);

    if (!['DISPATCHED', 'DELIVERED'].includes(so.status)) {
      throw new AppError(`Only DISPATCHED or DELIVERED orders can be returned`, 400);
    }

    const itemsRes = await client.query('SELECT * FROM sales_order_items WHERE sales_order_id = $1', [id]);
    for (const item of itemsRes.rows) {
      await client.query(
        `INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand)
         VALUES ($1, $2, $3)
         ON CONFLICT (product_id, warehouse_id)
         DO UPDATE SET quantity_on_hand = inventory.quantity_on_hand + EXCLUDED.quantity_on_hand`,
        [item.product_id, so.warehouse_id, item.quantity]
      );

      await client.query(
        `INSERT INTO stock_movements (product_id, warehouse_id, movement_type, quantity, reference_type, reference_id, notes, performed_by)
         VALUES ($1, $2, 'RETURN', $3, 'SALES_ORDER', $4, $5, $6)`,
        [item.product_id, so.warehouse_id, item.quantity, so.id, `Returned ${so.so_number}`, userId]
      );
    }

    const updated = await client.query(
      `UPDATE sales_orders SET status = 'RETURNED' WHERE id = $1 RETURNING *`,
      [id]
    );
    return updated.rows[0];
  });
}
