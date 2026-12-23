import React from 'react';
import { Sliders, Play, Loader2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card, CardHeader } from '../components/Card';

export function OptimizerForm({ params, setParams, onOptimize, loading = false }) {
  return (
    <Card>
      <CardHeader
        title="Optimization Parameters"
        subtitle="Configure fleet, date, time window, and corridor constraints."
        action={<Sliders className="h-4 w-4 text-purple" />}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onOptimize();
        }}
        className="px-6 pb-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Available Fleet Size</span>
            <input
              type="number"
              min={1}
              max={500}
              value={params.fleetSize}
              onChange={(e) => setParams({ ...params, fleetSize: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Bus Capacity (Pax)</span>
            <input
              type="number"
              min={15}
              max={150}
              value={params.busCapacity}
              onChange={(e) => setParams({ ...params, busCapacity: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Target Date</span>
            <input
              type="date"
              value={params.date}
              onChange={(e) => setParams({ ...params, date: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Time Window</span>
            <select
              value={params.timeWindow}
              onChange={(e) => setParams({ ...params, timeWindow: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            >
              <option value="06:00-09:00">06:00–09:00 (Morning Peak)</option>
              <option value="09:00-12:00">09:00–12:00 (Late Morning)</option>
              <option value="12:00-16:00">12:00–16:00 (Midday)</option>
              <option value="16:00-20:00">16:00–20:00 (Evening Peak)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Min Buses / Route</span>
            <input
              type="number"
              min={0}
              max={50}
              value={params.minPerRoute}
              onChange={(e) => setParams({ ...params, minPerRoute: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Max Buses / Route</span>
            <input
              type="number"
              min={1}
              max={200}
              value={params.maxPerRoute}
              onChange={(e) => setParams({ ...params, maxPerRoute: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            />
          </label>
        </div>

        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-lavender-soft border border-slate-200/80 cursor-pointer">
          <input
            type="checkbox"
            checked={params.respectDisruptions}
            onChange={(e) => setParams({ ...params, respectDisruptions: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-purple rounded"
          />
          <div>
            <span className="text-xs font-semibold text-navy block">
              Account for Active Disruptions
            </span>
            <span className="text-[11px] text-slate-500">
              Applies travel-time penalty & higher service priority to disrupted corridors.
            </span>
          </div>
        </label>

        <Button type="submit" variant="primary" className="w-full py-2.5" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {loading ? 'Optimizing...' : 'Optimize Allocation'}
        </Button>
      </form>
    </Card>
  );
}
