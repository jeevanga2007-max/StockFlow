import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listPurchaseOrders(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'po_number', 'status', 'total_amount', 'created_at'],
    'created_at'
  );

  const filters = [];
  const values = [];

  if (queryParams.status) {
    values.push(queryParams.status);
    filters.push(`po.status = $${values.length}`);
  }
  if (queryParams.supplier_id) {
    values.push(Number(queryParams.supplier_id));
    filters.push(`po.supplier_id = $${values.length}`);
  }
  if (queryParams.warehouse_id) {
    values.push(Number(queryParams.warehouse_id));
    filters.push(`po.warehouse_id = $${values.length}`);
  }
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    filters.push(`(po.po_number ILIKE $${values.length} OR s.name ILIKE $${values.length})`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     ${whereClause}`,
    values
  );
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       po.*,
       s.name AS supplier_name,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       u.full_name AS created_by_name,
       COUNT(poi.id)::int AS item_count
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     JOIN warehouses w ON w.id = po.warehouse_id
     LEFT JOIN users u ON u.id = po.created_by
     LEFT JOIN purchase_order_items poi ON poi.purchase_order_id = po.id
     ${whereClause}
     GROUP BY po.id, s.name, w.name, w.code, u.full_name
     ORDER BY po.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getPurchaseOrderById(id) {
  const { rows } = await query(
    `SELECT
       po.*,
       s.name AS supplier_name,
       s.email AS supplier_email,
       w.name AS warehouse_name,
       w.code AS warehouse_code,
       u1.full_name AS created_by_name,
       u2.full_name AS approved_by_name
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     JOIN warehouses w ON w.id = po.warehouse_id
     LEFT JOIN users u1 ON u1.id = po.created_by
     LEFT JOIN users u2 ON u2.id = po.approved_by
     WHERE po.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Purchase order not found', 404);

  const itemsRes = await query(
    `SELECT poi.*, p.sku, p.name AS product_name
     FROM purchase_order_items poi
     JOIN products p ON p.id = poi.product_id
     WHERE poi.purchase_order_id = $1
     ORDER BY poi.id`,
    [id]
  );

  return { ...rows[0], items: itemsRes.rows };
}

export async function createPurchaseOrder(payload, userId) {
  return withTransaction(async (client) => {
    const year = new Date().getFullYear();
    const seqRes = await client.query(`SELECT nextval('purchase_orders_id_seq') AS next_id`);
    const nextId = Number(seqRes.rows[0].next_id);
    const poNumber = `PO-${year}-${String(nextId).padStart(4, '0')}`;

    const totalAmount = payload.items.reduce(
      (sum, item) => sum + Number(item.quantity) * Number(item.unit_cost),
      0
    );

    const poRes = await client.query(
      `INSERT INTO purchase_orders (id, po_number, supplier_id, warehouse_id, status, total_amount, expected_date, notes, created_by)
       VALUES ($1, $2, $3, $4, 'PENDING', $5, $6, $7, $8)
       RETURNING *`,
      [
        nextId,
        poNumber,
        payload.supplier_id,
        payload.warehouse_id,
        totalAmount.toFixed(2),
        payload.expected_date || null,
        payload.notes || null,
        userId,
      ]
    );

    for (const item of payload.items) {
      await client.query(
        `INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, unit_cost)
         VALUES ($1, $2, $3, $4)`,
        [nextId, item.product_id, item.quantity, item.unit_cost]
      );
    }

    return poRes.rows[0].id;
  }).then((id) => getPurchaseOrderById(id));
}

export async function approvePurchaseOrder(id, userId) {
  const { rows } = await query(
    `UPDATE purchase_orders
     SET status = 'APPROVED', approved_by = $1
     WHERE id = $2 AND status IN ('DRAFT', 'PENDING')
     RETURNING *`,
    [userId, id]
  );
  if (!rows[0]) {
    throw new AppError('Purchase order not found or cannot be approved from current status', 400);
  }
  return rows[0];
}

export async function receivePurchaseOrder(id, userId) {
  return withTransaction(async (client) => {
    try {
      await client.query('CALL sp_receive_purchase_order($1, $2)', [Number(id), userId]);
    } catch (err) {
      throw new AppError(err.message, 400);
    }
    const { rows } = await client.query('SELECT * FROM purchase_orders WHERE id = $1', [id]);
    return rows[0];
  });
}

export async function cancelPurchaseOrder(id) {
  const { rows } = await query(
    `UPDATE purchase_orders
     SET status = 'CANCELLED'
     WHERE id = $1 AND status IN ('DRAFT', 'PENDING', 'APPROVED')
     RETURNING *`,
    [id]
  );
  if (!rows[0]) {
    throw new AppError('Purchase order not found or cannot be cancelled from current status', 400);
  }
  return rows[0];
}
