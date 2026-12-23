import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';

export function OvercrowdingBarChart({ data, threshold = 85, height = 270 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 14, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E9F5" vertical={false} />
          <XAxis
            dataKey="route"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#E2E8F0' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 110]}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            formatter={(val) => [`${val}%`, 'Sample Peak Load']}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E2E8F0',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(23, 37, 84, 0.1)',
            }}
          />
          <ReferenceLine
            y={threshold}
            stroke="#EC64B5"
            strokeDasharray="4 4"
            strokeWidth={1.8}
            label={{
              value: `Threshold ${threshold}%`,
              position: 'insideTopRight',
              fill: '#D4479C',
              fontSize: 11,
              fontWeight: 600,
            }}
          />
          <Bar dataKey="loadPct" radius={[7, 7, 0, 0]} maxBarSize={36}>
            {data.map((entry) => {
              const color =
                entry.loadPct > threshold
                  ? '#EC64B5'
                  : entry.loadPct >= threshold - 5
                  ? '#7554DC'
                  : '#22B8CF';
              return <Cell key={entry.route} fill={color} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
