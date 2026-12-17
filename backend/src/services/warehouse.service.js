import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listWarehouses(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'name', 'code', 'capacity', 'created_at'],
    'name'
  );

  const values = [];
  let whereClause = '';
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    whereClause = `WHERE w.name ILIKE $1 OR w.code ILIKE $1 OR w.location ILIKE $1`;
  }

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM warehouses w ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       w.*,
       u.full_name AS manager_name,
       COALESCE(SUM(i.quantity_on_hand), 0)::int AS total_units,
       COALESCE(SUM(i.quantity_on_hand * p.unit_price), 0)::NUMERIC(14, 2) AS inventory_value
     FROM warehouses w
     LEFT JOIN users u ON u.id = w.manager_id
     LEFT JOIN inventory i ON i.warehouse_id = w.id
     LEFT JOIN products p ON p.id = i.product_id
     ${whereClause}
     GROUP BY w.id, u.full_name
     ORDER BY w.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getWarehouseById(id) {
  const { rows } = await query(
    `SELECT w.*, u.full_name AS manager_name
     FROM warehouses w
     LEFT JOIN users u ON u.id = w.manager_id
     WHERE w.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Warehouse not found', 404);

  const inventoryRes = await query(
    `SELECT i.*, p.sku, p.name AS product_name, p.unit_price, p.reorder_level, c.name AS category_name
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE i.warehouse_id = $1
     ORDER BY p.name`,
    [id]
  );

  return { ...rows[0], inventory: inventoryRes.rows };
}

export async function createWarehouse(payload) {
  const { rows } = await query(
    `INSERT INTO warehouses (name, code, location, capacity, manager_id, is_active)
     VALUES ($1, UPPER($2), $3, $4, $5, $6) RETURNING *`,
    [
      payload.name,
      payload.code,
      payload.location,
      payload.capacity,
      payload.manager_id || null,
      payload.is_active ?? true,
    ]
  );
  return rows[0];
}

export async function updateWarehouse(id, payload) {
  const allowed = ['name', 'code', 'location', 'capacity', 'manager_id', 'is_active'];
  const fields = [];
  const values = [];

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      values.push(key === 'code' ? payload[key].toUpperCase() : payload[key]);
      fields.push(`${key} = $${values.length}`);
    }
  }
  if (!fields.length) throw new AppError('No fields provided to update', 400);

  values.push(id);
  const { rows } = await query(
    `UPDATE warehouses SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new AppError('Warehouse not found', 404);
  return rows[0];
}

export async function deleteWarehouse(id) {
  const { rowCount } = await query('DELETE FROM warehouses WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Warehouse not found', 404);
}
