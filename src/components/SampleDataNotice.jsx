import React from 'react';
import { Info } from 'lucide-react';

export function SampleDataNotice({ text, className = '' }) {
  return (
    <div
      className={`flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-purple/20 text-xs text-navy/80 shadow-[var(--shadow-card)] ${className}`}
    >
      <Info className="h-4 w-4 text-purple shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <span className="font-semibold text-purple-dark">Sample Data Mode:</span>{' '}
        {text ||
          'All metrics, charts, and map overlays shown here are illustrative placeholders for frontend preview until backend ML and transit APIs are connected.'}
      </p>
    </div>
  );
}
