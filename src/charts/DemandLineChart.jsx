import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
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
            <span className="font-semibold text-navy tabular-nums">
              {Number(entry.value).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DemandLineChart({
  data,
  xKey = 'time',
  primaryKey = 'historical',
  primaryName = 'Historical (Sample)',
  secondaryKey = 'forecast',
  secondaryName = 'Forecast (Sample)',
  tertiaryKey,
  tertiaryName,
  height = 290,
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="tiqPurpleFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7554DC" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#7554DC" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="tiqCyanFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22B8CF" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#22B8CF" stopOpacity={0.01} />
            </linearGradient>
          </defs>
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
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
          />
          <Area
            type="monotone"
            dataKey={primaryKey}
            name={primaryName}
            stroke="#7554DC"
            strokeWidth={2.4}
            fill="url(#tiqPurpleFill)"
            dot={false}
            activeDot={{ r: 5, fill: '#7554DC', stroke: '#fff', strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey={secondaryKey}
            name={secondaryName}
            stroke="#22B8CF"
            strokeWidth={2.4}
            strokeDasharray="5 4"
            fill="url(#tiqCyanFill)"
            dot={false}
            activeDot={{ r: 5, fill: '#22B8CF', stroke: '#fff', strokeWidth: 2 }}
          />
          {tertiaryKey && (
            <Area
              type="monotone"
              dataKey={tertiaryKey}
              name={tertiaryName}
              stroke="#EC64B5"
              strokeWidth={1.8}
              fill="none"
              dot={false}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
