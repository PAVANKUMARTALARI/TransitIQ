import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export function CostTrendChart({ data, height = 270 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E9F5" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#E2E8F0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}k`}
          />
          <Tooltip
            formatter={(val, name) => [`$${val}k`, name]}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E2E8F0',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(23, 37, 84, 0.1)',
            }}
          />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
          <Line
            type="monotone"
            dataKey="baselineCostK"
            name="Baseline Estimate (Sample)"
            stroke="#EC64B5"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#EC64B5' }}
          />
          <Line
            type="monotone"
            dataKey="optimizedCostK"
            name="Optimized Target (Sample)"
            stroke="#22B8CF"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#22B8CF' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
