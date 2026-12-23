import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3.5 py-2.5 text-xs">
      <p className="font-semibold text-navy mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-semibold text-navy tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AllocationBarChart({
  data,
  xKey = 'id',
  seriesA = { key: 'allocatedBuses', name: 'Current Buses', color: '#7554DC' },
  seriesB = { key: 'recommendedBuses', name: 'Recommended (Sample)', color: '#22B8CF' },
  height = 290,
  unitSuffix = '',
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E9F5" vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#E2E8F0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}${unitSuffix}`}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(117, 84, 220, 0.06)' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
          <Bar
            dataKey={seriesA.key}
            name={seriesA.name}
            fill={seriesA.color}
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
          {seriesB && (
            <Bar
              dataKey={seriesB.key}
              name={seriesB.name}
              fill={seriesB.color}
              radius={[6, 6, 0, 0]}
              maxBarSize={26}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
