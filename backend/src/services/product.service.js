import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listProducts(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'sku', 'name', 'unit_price', 'reorder_level', 'created_at'],
    'created_at'
  );

  const filters = [];
  const values = [];

  if (queryParams.includeArchived !== 'true') {
    filters.push('p.is_archived = FALSE');
  }
  if (queryParams.category_id) {
    values.push(Number(queryParams.category_id));
    filters.push(`p.category_id = $${values.length}`);
  }
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    filters.push(`(p.name ILIKE $${values.length} OR p.sku ILIKE $${values.length} OR c.name ILIKE $${values.length})`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    values
  );
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT
       p.*,
       c.name AS category_name,
       COALESCE(SUM(i.quantity_on_hand), 0)::int AS total_on_hand,
       COALESCE(SUM(i.quantity_available), 0)::int AS total_available
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     ${whereClause}
     GROUP BY p.id, c.name
     ORDER BY p.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getProductById(id) {
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Product not found', 404);

  const stockRes = await query(
    `SELECT i.*, w.name AS warehouse_name, w.code AS warehouse_code
     FROM inventory i
     JOIN warehouses w ON w.id = i.warehouse_id
     WHERE i.product_id = $1`,
    [id]
  );

  return { ...rows[0], inventory_by_warehouse: stockRes.rows };
}

export async function createProduct(payload) {
  const { rows } = await query(
    `INSERT INTO products (sku, name, description, category_id, unit_price, reorder_level, image_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      payload.sku,
      payload.name,
      payload.description || null,
      payload.category_id,
      payload.unit_price,
      payload.reorder_level ?? 10,
      payload.image_url || null,
    ]
  );
  return rows[0];
}

export async function updateProduct(id, payload) {
  const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
  if (!existing.rows[0]) throw new AppError('Product not found', 404);

  const allowed = ['sku', 'name', 'description', 'category_id', 'unit_price', 'reorder_level', 'image_url', 'is_archived'];
  const fields = [];
  const values = [];

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      values.push(payload[key] === '' ? null : payload[key]);
      fields.push(`${key} = $${values.length}`);
    }
  }
  if (fields.length === 0) throw new AppError('No fields provided to update', 400);

  values.push(id);
  const { rows } = await query(
    `UPDATE products SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  return rows[0];
}

export async function deleteOrArchiveProduct(id) {
  // Archive if referenced in inventory or orders; otherwise delete cleanly
  const refRes = await query(
    `SELECT
       EXISTS(SELECT 1 FROM inventory WHERE product_id = $1) OR
       EXISTS(SELECT 1 FROM purchase_order_items WHERE product_id = $1) OR
       EXISTS(SELECT 1 FROM sales_order_items WHERE product_id = $1) AS has_refs`,
    [id]
  );
  if (refRes.rows[0].has_refs) {
    const { rows } = await query(
      'UPDATE products SET is_archived = TRUE WHERE id = $1 RETURNING *',
      [id]
    );
    if (!rows[0]) throw new AppError('Product not found', 404);
    return { action: 'archived', product: rows[0] };
  }

  const { rowCount } = await query('DELETE FROM products WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Product not found', 404);
  return { action: 'deleted' };
}
