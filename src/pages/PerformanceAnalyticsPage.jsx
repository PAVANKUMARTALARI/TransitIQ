import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Gauge, AlertTriangle, Users, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { KpiCard } from '../components/KpiCard';
import { DataTable } from '../components/DataTable';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { AllocationBarChart } from '../charts/AllocationBarChart';
import { OvercrowdingBarChart } from '../charts/OvercrowdingBarChart';
import { transitService } from '../services/api';

export function PerformanceAnalyticsPage() {
  const [liveOpt, setLiveOpt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    transitService
      .getLatestOrDefaultOptimizationApi()
      .then((res) => {
        if (!active) return;
        setLiveOpt(res);
        setBackendError('');
      })
      .catch((err) => {
        if (!active) return;
        setLiveOpt(null);
        setBackendError(err.message || 'Backend API unreachable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const fallbackComparison = transitService.getPerformanceComparison();
  const fallbackOvercrowding = transitService.getOvercrowdingByRoute();

  const waitStats = useMemo(() => {
    if (!liveOpt?.allocations?.length) return { avgBase: 9.8, avgOpt: 7.4 };
    const n = liveOpt.allocations.length;
    const avgBase =
      liveOpt.allocations.reduce((s, a) => s + a.baseline_wait_min, 0) / n;
    const avgOpt =
      liveOpt.allocations.reduce((s, a) => s + a.estimated_wait_min, 0) / n;
    return {
      avgBase: Number(avgBase.toFixed(1)),
      avgOpt: Number(avgOpt.toFixed(1)),
    };
  }, [liveOpt]);

  const routeLoadChartData = useMemo(() => {
    if (!liveOpt?.allocations?.length) return fallbackOvercrowding;
    return liveOpt.allocations.map((a) => ({
      route: a.route_number,
      loadPct: a.utilization_pct,
    }));
  }, [liveOpt, fallbackOvercrowding]);

  const routeColumns = [
    {
      key: 'route_number',
      label: 'Route',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-navy text-xs">{row.route_number}</p>
          <p className="text-[11px] text-slate-500">{row.corridor}</p>
        </div>
      ),
    },
    {
      key: 'predicted_demand',
      label: 'Predicted',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.predicted_demand.toLocaleString()}</span>,
    },
    {
      key: 'served_demand',
      label: 'Served',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums font-medium">{row.served_demand.toLocaleString()}</span>,
    },
    {
      key: 'unmet_demand',
      label: 'Unmet',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Badge tone={row.unmet_demand > 0 ? 'danger' : 'success'}>
          {row.unmet_demand.toLocaleString()}
        </Badge>
      ),
    },
    {
      key: 'baseline_buses',
      label: 'Base Buses',
      sortable: true,
      align: 'center',
    },
    {
      key: 'recommended_buses',
      label: 'Opt. Buses',
      sortable: true,
      align: 'center',
      render: (row) => <span className="font-bold text-purple tabular-nums">{row.recommended_buses}</span>,
    },
    {
      key: 'estimated_wait_min',
      label: 'Est. Wait (Base → Opt)',
      align: 'right',
      render: (row) => (
        <span className="text-xs tabular-nums text-slate-600">
          {row.baseline_wait_min} → <strong className="text-navy">{row.estimated_wait_min} min</strong>
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {!liveOpt && !loading ? (
        <SampleDataNotice
          text={`Backend optimization API offline (${backendError || 'localhost:8000 unreachable'}). Showing sample fallback.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">Backend-Connected Analytics:</strong> Metrics reflect{' '}
            <code className="px-1 py-0.5 rounded bg-lavender text-navy">OR-Tools CP-SAT</code>{' '}
            optimization over <code className="px-1 py-0.5 rounded bg-lavender text-navy">RandomForestRegressor</code>{' '}
            predictions (synthetic data).{' '}
            {liveOpt?.baseline_comparison?.assumptions}
          </p>
        </div>
      )}

      {/* Top KPIs — Physical Fleet Utilization vs Passenger Capacity Utilization */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Avg. Est. Wait Time"
          value={`${waitStats.avgOpt} min`}
          sublabel={`Baseline avg: ${waitStats.avgBase} min (headway/2)`}
          icon={Clock}
          accent="cyan"
        />
        <KpiCard
          label="Physical Fleet Utilization"
          value={liveOpt ? `${liveOpt.fleet_utilization_pct}%` : '72.5%'}
          sublabel={
            liveOpt
              ? `${liveOpt.allocated_buses_total} / ${liveOpt.fleet_size} buses deployed`
              : 'Sample fallback'
          }
          icon={Gauge}
          accent="purple"
        />
        <KpiCard
          label="Passenger Capacity Util."
          value={liveOpt ? `${liveOpt.capacity_utilization_pct}%` : '84.2%'}
          sublabel={
            liveOpt
              ? `Served ${liveOpt.total_served_demand.toLocaleString()} / ${liveOpt.total_predicted_demand.toLocaleString()}`
              : 'Sample fallback'
          }
          icon={Users}
          accent="navy"
        />
        <KpiCard
          label="Estimated Unmet Demand"
          value={liveOpt ? liveOpt.total_unmet_demand.toLocaleString() : 'N/A'}
          sublabel={
            liveOpt?.baseline_comparison
              ? `Baseline unmet: ${liveOpt.baseline_comparison.baseline_unmet_demand.toLocaleString()}`
              : 'Sample fallback'
          }
          icon={AlertTriangle}
          accent="pink"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Baseline vs Optimized Bus Allocation"
            subtitle="Current SQLite baseline buses vs OR-Tools CP-SAT recommended buses."
            badge={<Badge tone={liveOpt ? 'success' : 'purple'}>{liveOpt ? liveOpt.status : 'Sample Fallback'}</Badge>}
          />
          <div className="px-4 sm:px-6 pb-5">
            {liveOpt ? (
              <AllocationBarChart
                data={liveOpt.allocations}
                xKey="route_number"
                seriesA={{ key: 'baseline_buses', name: 'Baseline Buses', color: '#172554' }}
                seriesB={{ key: 'recommended_buses', name: 'Optimized Buses', color: '#7554DC' }}
                height={280}
              />
            ) : (
              <AllocationBarChart
                data={fallbackComparison}
                xKey="shortLabel"
                seriesA={{ key: 'baseline', name: 'Baseline (Sample)', color: '#172554' }}
                seriesB={{ key: 'optimizedPreview', name: 'Optimized (Sample)', color: '#7554DC' }}
                height={280}
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Passenger Capacity Utilization by Route"
            subtitle="Served demand / offered capacity (%) relative to 85% comfort threshold."
            badge={<Badge tone="pink">Threshold 85%</Badge>}
          />
          <div className="px-4 sm:px-6 pb-5">
            <OvercrowdingBarChart data={routeLoadChartData} threshold={85} height={280} />
          </div>
        </Card>
      </div>

      {liveOpt && (
        <Card className="overflow-hidden">
          <CardHeader
            title="Route-Wise Performance Comparison"
            subtitle={`Date: ${liveOpt.date} • Window: ${liveOpt.time_window} • Bus capacity: ${liveOpt.bus_capacity} pax`}
            badge={<Badge tone="cyan">Live Backend Results</Badge>}
          />
          <DataTable
            columns={routeColumns}
            data={liveOpt.allocations}
            keyField="route_id"
            searchable
            searchPlaceholder="Filter routes..."
            compact
          />
        </Card>
      )}
    </div>
  );
}
