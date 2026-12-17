import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listCustomers(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'name', 'email', 'created_at'],
    'name'
  );

  const values = [];
  let whereClause = '';
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    whereClause = `WHERE c.name ILIKE $1 OR c.email ILIKE $1 OR c.phone ILIKE $1`;
  }

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM customers c ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT c.*, COUNT(so.id)::int AS order_count
     FROM customers c
     LEFT JOIN sales_orders so ON so.customer_id = c.id
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getCustomerById(id) {
  const { rows } = await query('SELECT * FROM customers WHERE id = $1', [id]);
  if (!rows[0]) throw new AppError('Customer not found', 404);
  return rows[0];
}

export async function createCustomer(payload) {
  const { rows } = await query(
    `INSERT INTO customers (name, email, phone, address)
     VALUES ($1, LOWER($2), $3, $4) RETURNING *`,
    [payload.name, payload.email, payload.phone || null, payload.address || null]
  );
  return rows[0];
}

export async function updateCustomer(id, payload) {
  const allowed = ['name', 'email', 'phone', 'address'];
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
    `UPDATE customers SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) throw new AppError('Customer not found', 404);
  return rows[0];
}

export async function deleteCustomer(id) {
  const { rowCount } = await query('DELETE FROM customers WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Customer not found', 404);
}
