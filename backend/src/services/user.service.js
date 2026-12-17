import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination.js';

export async function listUsers(queryParams) {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    queryParams,
    ['id', 'full_name', 'email', 'role', 'created_at'],
    'created_at'
  );

  const filters = [];
  const values = [];

  if (queryParams.search) {
    values.push(`%${queryParams.search.trim()}%`);
    filters.push(`(full_name ILIKE $${values.length} OR email ILIKE $${values.length})`);
  }
  if (queryParams.role) {
    values.push(queryParams.role);
    filters.push(`role = $${values.length}`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM users ${whereClause}`, values);
  const total = countRes.rows[0].total;

  values.push(limit, offset);
  const dataRes = await query(
    `SELECT id, full_name, email, role, is_active, created_at, updated_at
     FROM users
     ${whereClause}
     ORDER BY ${sortBy} ${sortOrder}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  return formatPaginatedResponse({ rows: dataRes.rows, total, page, limit });
}

export async function createUser({ full_name, email, password, role, is_active = true }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, password_hash, role, is_active)
     VALUES ($1, LOWER($2), $3, $4, $5)
     RETURNING id, full_name, email, role, is_active, created_at`,
    [full_name, email, passwordHash, role, is_active]
  );
  return rows[0];
}

export async function updateUser(id, payload, currentUserId) {
  const existing = await query('SELECT id, role FROM users WHERE id = $1', [id]);
  if (!existing.rows[0]) {
    throw new AppError('User not found', 404);
  }
  if (Number(id) === currentUserId && payload.is_active === false) {
    throw new AppError('You cannot deactivate your own account', 400);
  }

  const fields = [];
  const values = [];

  if (payload.full_name !== undefined) {
    values.push(payload.full_name);
    fields.push(`full_name = $${values.length}`);
  }
  if (payload.role !== undefined) {
    values.push(payload.role);
    fields.push(`role = $${values.length}`);
  }
  if (payload.is_active !== undefined) {
    values.push(payload.is_active);
    fields.push(`is_active = $${values.length}`);
  }
  if (payload.password !== undefined) {
    const passwordHash = await bcrypt.hash(payload.password, 10);
    values.push(passwordHash);
    fields.push(`password_hash = $${values.length}`);
  }

  if (fields.length === 0) {
    throw new AppError('No fields provided to update', 400);
  }

  values.push(id);
  const { rows } = await query(
    `UPDATE users SET ${fields.join(', ')}
     WHERE id = $${values.length}
     RETURNING id, full_name, email, role, is_active, created_at, updated_at`,
    values
  );
  return rows[0];
}

export async function deleteUser(id, currentUserId) {
  if (Number(id) === currentUserId) {
    throw new AppError('You cannot delete your own account', 400);
  }
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id]);
  if (rowCount === 0) {
    throw new AppError('User not found', 404);
  }
}
