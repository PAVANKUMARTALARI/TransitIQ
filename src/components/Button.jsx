import React from 'react';

const VARIANTS = {
  primary:
    'bg-purple text-white hover:bg-purple-dark shadow-sm hover:shadow focus-visible:ring-purple/40 border border-transparent',
  secondary:
    'bg-white text-navy hover:bg-lavender border border-slate-200 hover:border-purple/30 focus-visible:ring-purple/30',
  cyan:
    'bg-cyan text-white hover:bg-cyan-dark shadow-sm focus-visible:ring-cyan/40 border border-transparent',
  ghost:
    'bg-transparent text-navy/75 hover:text-navy hover:bg-lavender border border-transparent focus-visible:ring-purple/30',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 shadow-sm focus-visible:ring-rose-500/40 border border-transparent',
  dangerOutline:
    'bg-white text-rose-600 hover:bg-rose-50 border border-rose-200 focus-visible:ring-rose-400/40',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  icon: 'p-2 rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
