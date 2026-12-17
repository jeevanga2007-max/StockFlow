/**
 * Parses standard pagination and sorting query parameters safely.
 */
export function parsePagination(query, allowedSortColumns = ['created_at'], defaultSort = 'created_at') {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;

  const sortBy = allowedSortColumns.includes(query.sortBy) ? query.sortBy : defaultSort;
  const sortOrder = String(query.sortOrder || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  return { page, limit, offset, sortBy, sortOrder };
}

export function formatPaginatedResponse({ rows, total, page, limit }) {
  return {
    data: rows,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
