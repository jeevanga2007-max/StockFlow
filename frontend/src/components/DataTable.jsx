import { Inbox } from 'lucide-react';

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export default function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  onRowClick,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  isLoading = false,
  className = '',
}) {
  const resolveRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    return row?.[rowKey] ?? index;
  };

  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200/90 text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={`px-4 py-3 text-xs font-medium tracking-wider text-slate-500 uppercase whitespace-nowrap ${
                    ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left
                  }`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/75 bg-white">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3.5">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={Math.max(columns.length, 1)} className="px-6 py-12 text-center">
                  <div className="mx-auto flex max-w-xs flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <Inbox className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-900">{emptyTitle}</p>
                    <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={resolveRowKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors ${
                    onRowClick
                      ? 'cursor-pointer hover:bg-slate-50/90'
                      : 'hover:bg-slate-50/60'
                  }`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-4 py-3.5 text-slate-700 whitespace-nowrap ${
                        ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left
                      }`}
                    >
                      {column.render ? column.render(row, index) : row?.[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
