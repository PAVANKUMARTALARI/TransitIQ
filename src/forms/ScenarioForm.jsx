import React from 'react';
import { Loader2, Play, RotateCcw } from 'lucide-react';
import { Button } from '../components/Button';
import { Card, CardHeader } from '../components/Card';

export function ScenarioForm({ params, setParams, routes, onRun, onReset, loading = false }) {
  return (
    <Card>
      <CardHeader
        title="Scenario Controls"
        subtitle="Adjust fleet size, bus capacity, demand multiplier, and disruptions."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onRun();
        }}
        className="px-6 pb-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-700">Available Fleet Size</span>
            <input
              type="number"
              min={1}
              max={500}
              value={params.fleetSize}
              onChange={(e) => setParams({ ...params, fleetSize: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-700">Bus Capacity (Pax)</span>
            <input
              type="number"
              min={15}
              max={150}
              value={params.busCapacity}
              onChange={(e) => setParams({ ...params, busCapacity: Number(e.target.value) })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-700">Target Date</span>
            <input
              type="date"
              value={params.date}
              onChange={(e) => setParams({ ...params, date: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-700">Time Window</span>
            <select
              value={params.timeWindow}
              onChange={(e) => setParams({ ...params, timeWindow: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
            >
              <option value="06:00-09:00">06:00–09:00</option>
              <option value="09:00-12:00">09:00–12:00</option>
              <option value="12:00-16:00">12:00–16:00</option>
              <option value="16:00-20:00">16:00–20:00</option>
            </select>
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-700">Demand Multiplier</label>
            <span className="text-xs font-bold text-cyan-dark tabular-nums">
              {params.demandMultiplier.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={params.demandMultiplier}
            onChange={(e) => setParams({ ...params, demandMultiplier: Number(e.target.value) })}
            className="w-full accent-cyan cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>0.50× (Low)</span>
            <span>1.00× (Base)</span>
            <span>2.00× (Surge)</span>
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-700">Simulated Route Disruption</span>
          <select
            value={params.disruptedRouteId}
            onChange={(e) => setParams({ ...params, disruptedRouteId: e.target.value })}
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
          >
            <option value="NONE">None — Active DB Disruptions Only</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} • {r.name} (Simulate Disruption)
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2.5 pt-2">
          <Button type="submit" variant="primary" className="flex-1 py-2.5" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {loading ? 'Simulating...' : 'Run Simulation'}
          </Button>
          <Button type="button" variant="secondary" onClick={onReset} title="Reset scenario" disabled={loading}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
}
