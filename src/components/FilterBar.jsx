import React from 'react';
import { Search } from 'lucide-react';

export function FilterBar({ children, className = '' }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[var(--shadow-card)] flex flex-wrap items-end gap-4 ${className}`}
    >
      {children}
    </div>
  );
}

export function FilterSelect({ label, value, onChange, options, className = '' }) {
  return (
    <label className={`flex flex-col gap-1.5 min-w-[160px] ${className}`}>
      {label && <span className="text-xs font-medium text-slate-600">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40 cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterSearch({ label, value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <label className={`flex flex-col gap-1.5 min-w-[200px] flex-1 ${className}`}>
      {label && <span className="text-xs font-medium text-slate-600">{label}</span>}
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
        />
      </div>
    </label>
  );
}
