import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

const ACCENT_MAP = {
  purple: {
    bg: 'bg-purple/10',
    icon: 'text-purple',
    bar: 'bg-purple',
  },
  cyan: {
    bg: 'bg-cyan/12',
    icon: 'text-cyan-dark',
    bar: 'bg-cyan',
  },
  pink: {
    bg: 'bg-pink/12',
    icon: 'text-pink-dark',
    bar: 'bg-pink',
  },
  navy: {
    bg: 'bg-navy/10',
    icon: 'text-navy',
    bar: 'bg-navy',
  },
};

export function KpiCard({
  label,
  value,
  sublabel,
  trend,
  trendType = 'neutral',
  icon: Icon,
  accent = 'purple',
  badge,
}) {
  const palette = ACCENT_MAP[accent] || ACCENT_MAP.purple;

  const TrendIcon =
    trendType === 'positive' ? ArrowUpRight : trendType === 'negative' ? ArrowDownRight : Minus;
  const trendColor =
    trendType === 'positive'
      ? 'text-emerald-600 bg-emerald-50'
      : trendType === 'negative'
      ? 'text-rose-600 bg-rose-50'
      : 'text-slate-600 bg-slate-100';

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 overflow-hidden">
      <div className={`absolute top-0 left-0 right-0 h-1 ${palette.bar} opacity-80`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-navy mt-2 tabular-nums tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div className={`h-11 w-11 rounded-xl ${palette.bg} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}>
            <Icon className={`h-5 w-5 ${palette.icon}`} />
          </div>
        )}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 flex-wrap">
        {trend ? (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${trendColor}`}>
            <TrendIcon className="h-3.5 w-3.5" />
            {trend}
          </span>
        ) : (
          <span />
        )}
        {badge || (sublabel ? <span className="text-xs text-slate-500">{sublabel}</span> : null)}
      </div>
    </div>
  );
}
