const COLORS = {
  PENDING: 'bg-amber-100 text-amber-800',
  DRAFT: 'bg-slate-100 text-slate-700',
  APPROVED: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-indigo-100 text-indigo-800',
  DISPATCHED: 'bg-sky-100 text-sky-800',
  IN_TRANSIT: 'bg-purple-100 text-purple-800',
  RECEIVED: 'bg-emerald-100 text-emerald-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-800',
  RETURNED: 'bg-orange-100 text-orange-800',
  DELAYED: 'bg-rose-100 text-rose-800',
  IN: 'bg-emerald-100 text-emerald-800',
  TRANSFER_IN: 'bg-emerald-100 text-emerald-800',
  RETURN: 'bg-emerald-100 text-emerald-800',
  OUT: 'bg-rose-100 text-rose-800',
  TRANSFER_OUT: 'bg-amber-100 text-amber-800',
  DAMAGED: 'bg-rose-100 text-rose-800',
  ADJUSTMENT: 'bg-blue-100 text-blue-800',
};

export default function StatusBadge({ value }) {
  const style = COLORS[value] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {value}
    </span>
  );
}
