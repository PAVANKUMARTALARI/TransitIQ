import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '../components/Button';

export function ForecastFilterForm({
  routes,
  routeId,
  setRouteId,
  date,
  setDate,
  timeWindow,
  setTimeWindow,
  onPredict,
  loading = false,
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onPredict();
      }}
      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[var(--shadow-card)] grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-600">Route Selector</span>
        <select
          value={routeId}
          onChange={(e) => setRouteId(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
        >
          {routes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} • {r.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-600">Forecast Date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
          required
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-600">Time Window</span>
        <select
          value={timeWindow}
          onChange={(e) => setTimeWindow(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
        >
          <option value="06:00-09:00">Morning Peak (06:00–09:00)</option>
          <option value="09:00-12:00">Late Morning (09:00–12:00)</option>
          <option value="12:00-16:00">Midday (12:00–16:00)</option>
          <option value="16:00-20:00">Evening Peak (16:00–20:00)</option>
        </select>
      </label>

      <Button type="submit" variant="primary" className="w-full py-2.5" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {loading ? 'Predicting...' : 'Predict Demand'}
      </Button>
    </form>
  );
}
