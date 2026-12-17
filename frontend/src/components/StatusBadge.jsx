const VARIANT_STYLES = {
  success: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    dot: 'bg-emerald-500',
  },
  warning: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200/80',
    dot: 'bg-amber-500',
  },
  danger: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80',
    dot: 'bg-rose-500',
  },
  info: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    dot: 'bg-indigo-500',
  },
  neutral: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200/80',
    dot: 'bg-slate-400',
  },
};

const STATUS_VARIANT_MAP = {
  in_stock: 'success',
  active: 'success',
  approved: 'success',
  delivered: 'success',
  completed: 'success',
  low_stock: 'warning',
  pending: 'warning',
  processing: 'info',
  in_transit: 'info',
  shipped: 'info',
  out_of_stock: 'danger',
  delayed: 'danger',
  cancelled: 'danger',
  critical: 'danger',
  inactive: 'neutral',
  draft: 'neutral',
};

function formatStatusLabel(status) {
  return String(status)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function StatusBadge({ status, variant, label, className = '' }) {
  const normalizedKey = status ? String(status).toLowerCase().replace(/[\s-]+/g, '_') : '';
  const resolvedVariant = variant || STATUS_VARIANT_MAP[normalizedKey] || 'neutral';
  const styles = VARIANT_STYLES[resolvedVariant] || VARIANT_STYLES.neutral;
  const displayLabel = label || (status ? formatStatusLabel(status) : 'Unknown');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {displayLabel}
    </span>
  );
}
