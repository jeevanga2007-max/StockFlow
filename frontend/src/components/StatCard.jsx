import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

const TREND_STYLES = {
  up: {
    pill: 'bg-emerald-50 text-emerald-700',
    icon: TrendingUp,
  },
  down: {
    pill: 'bg-rose-50 text-rose-700',
    icon: TrendingDown,
  },
  neutral: {
    pill: 'bg-slate-100 text-slate-600',
    icon: Minus,
  },
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendDirection = 'neutral',
  subtitle,
  className = '',
}) {
  const trendConfig = TREND_STYLES[trendDirection] || TREND_STYLES.neutral;
  const TrendIcon = trendConfig.icon;

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(trend || subtitle) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium tabular-nums ${trendConfig.pill}`}
            >
              <TrendIcon className="h-3 w-3" aria-hidden="true" />
              {trend}
            </span>
          )}
          {subtitle && <span className="truncate text-slate-500">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
