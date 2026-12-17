import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listCategories(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'name', 'created_at'],
    'name'
  );

  const values = [];
  let whereClause = '';
  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    whereClause = `WHERE c.name ILIKE $1 OR c.description ILIKE $1`;
  }

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM categories c ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT c.*, COUNT(p.id)::int AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_archived = FALSE
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function getCategoryById(id) {
  const { rows } = await query('SELECT * FROM categories WHERE id = $1', [id]);
  if (!rows[0]) throw new AppError('Category not found', 404);
  return rows[0];
}

export async function createCategory({ name, description }) {
  const { rows } = await query(
    'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *',
    [name, description || null]
  );
  return rows[0];
}

export async function updateCategory(id, { name, description }) {
  const { rows } = await query(
    `UPDATE categories
     SET name = COALESCE($1, name),
         description = COALESCE($2, description)
     WHERE id = $3
     RETURNING *`,
    [name, description, id]
  );
  if (!rows[0]) throw new AppError('Category not found', 404);
  return rows[0];
}

export async function deleteCategory(id) {
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Category not found', 404);
}
