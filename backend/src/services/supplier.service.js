import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listSuppliers(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'name', 'email', 'created_at'],
    'name'
  );

  const values = [];
  let whereClause = '';
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    whereClause = `WHERE s.name ILIKE $1 OR s.contact_person ILIKE $1 OR s.email ILIKE $1`;
  }

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM suppliers s ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT s.*,
       COUNT(DISTINCT sp.product_id)::int AS product_count,
       COUNT(DISTINCT po.id)::int AS purchase_order_count
     FROM suppliers s
     LEFT JOIN supplier_products sp ON sp.supplier_id = s.id
     LEFT JOIN purchase_orders po ON po.supplier_id = s.id
     ${whereClause}
     GROUP BY s.id
     ORDER BY s.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getSupplierById(id) {
  const { rows } = await query('SELECT * FROM suppliers WHERE id = $1', [id]);
  if (!rows[0]) throw new AppError('Supplier not found', 404);

  const productsRes = await query(
    `SELECT sp.*, p.sku, p.name AS product_name, p.unit_price
     FROM supplier_products sp
     JOIN products p ON p.id = sp.product_id
     WHERE sp.supplier_id = $1
     ORDER BY p.name`,
    [id]
  );

  const historyRes = await query(
    `SELECT po.id, po.po_number, po.status, po.total_amount, po.created_at, po.received_date, w.name AS warehouse_name
     FROM purchase_orders po
     JOIN warehouses w ON w.id = po.warehouse_id
     WHERE po.supplier_id = $1
     ORDER BY po.created_at DESC
     LIMIT 20`,
    [id]
  );

  return {
    ...rows[0],
    products: productsRes.rows,
    purchase_history: historyRes.rows,
  };
}

export async function createSupplier(payload) {
  const { rows } = await query(
    `INSERT INTO suppliers (name, contact_person, email, phone, address, is_active)
     VALUES ($1, $2, LOWER($3), $4, $5, $6) RETURNING *`,
    [
      payload.name,
      payload.contact_person || null,
      payload.email,
      payload.phone || null,
      payload.address || null,
      payload.is_active ?? true,
    ]
  );
  return rows[0];
}

export async function updateSupplier(id, payload) {
  const allowed = ['name', 'contact_person', 'email', 'phone', 'address', 'is_active'];
  const fields = [];
  const values = [];

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      values.push(key === 'email' ? payload[key].toLowerCase() : payload[key]);
      fields.push(`${key} = $${values.length}`);
    }
  }
  if (!fields.length) throw new AppError('No fields provided to update', 400);

  values.push(id);
  const { rows } = await query(
    `UPDATE suppliers SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new AppError('Supplier not found', 404);
  return rows[0];
}

export async function deleteSupplier(id) {
  const { rowCount } = await query('DELETE FROM suppliers WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Supplier not found', 404);
}

export async function linkSupplierProduct(supplierId, { product_id, supply_price, lead_time_days, is_preferred }) {
  const { rows } = await query(
    `INSERT INTO supplier_products (supplier_id, product_id, supply_price, lead_time_days, is_preferred)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (supplier_id, product_id)
     DO UPDATE SET supply_price = EXCLUDED.supply_price,
                   lead_time_days = EXCLUDED.lead_time_days,
                   is_preferred = EXCLUDED.is_preferred
     RETURNING *`,
    [supplierId, product_id, supply_price, lead_time_days ?? 3, is_preferred ?? false]
  );
  return rows[0];
}

export async function unlinkSupplierProduct(supplierId, productId) {
  const { rowCount } = await query(
    'DELETE FROM supplier_products WHERE supplier_id = $1 AND product_id = $2',
    [supplierId, productId]
  );
  if (rowCount === 0) throw new AppError('Supplier product link not found', 404);
}
