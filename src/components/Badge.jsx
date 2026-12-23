import React from 'react';

const TONES = {
  purple: 'bg-purple/10 text-purple-dark border-purple/20',
  cyan: 'bg-cyan/12 text-cyan-dark border-cyan/25',
  pink: 'bg-pink/12 text-pink-dark border-pink/25',
  navy: 'bg-navy/10 text-navy border-navy/15',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function Badge({ children, tone = 'neutral', dot = false, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85" />}
      {children}
    </span>
  );
}
