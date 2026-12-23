import React from 'react';

export function Card({ children, className = '', hover = false }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-[var(--shadow-card)] ${
        hover ? 'transition-all duration-200 hover:shadow-[var(--shadow-card-hover)] hover:border-purple/25' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, badge, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-6 pt-5 pb-4 ${className}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-base font-semibold text-navy truncate">{title}</h3>
          {badge}
        </div>
        {subtitle && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}
