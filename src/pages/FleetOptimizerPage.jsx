import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bus, Users, Gauge, CheckCircle2, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { KpiCard } from '../components/KpiCard';
import { DataTable } from '../components/DataTable';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { OptimizerForm } from '../forms/OptimizerForm';
import { AllocationBarChart } from '../charts/AllocationBarChart';
import { transitService } from '../services/api';
import { useToast } from '../components/Toast';

export function FleetOptimizerPage({ defaults }) {
  const { showToast } = useToast();
  const [params, setParams] = useState({
    fleetSize: 32,
    busCapacity: defaults?.defaultBusCapacity || 60,
    date: '2026-12-23',
    timeWindow: '06:00-09:00',
    minPerRoute: 1,
    maxPerRoute: defaults?.maxBusesPerRoute || 28,
    respectDisruptions: true,
  });

  const [liveResult, setLiveResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [fallbackResult] = useState(() =>
    transitService.generateAllocationPreview({
      fleetSize: 32,
      busCapacity: defaults?.defaultBusCapacity || 60,
      minPerRoute: 1,
      maxPerRoute: defaults?.maxBusesPerRoute || 28,
      respectDisruptions: true,
    })
  );

  const runOptimization = async (overrideParams = params) => {
    setLoading(true);
    setApiError('');
    try {
      const res = await transitService.optimizeFleetApi(overrideParams);
      setLiveResult(res);
      showToast(
        `OR-Tools CP-SAT (${res.status}): Allocated ${res.allocated_buses_total} of ${res.fleet_size} buses.`,
        'success'
      );
    } catch (err) {
      setLiveResult(null);
      const msg = err.message || 'Optimization API unreachable.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runOptimization(params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns = [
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
      label: 'Predicted Demand',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums font-medium">{row.predicted_demand.toLocaleString()}</span>
      ),
    },
    {
      key: 'baseline_buses',
      label: 'Baseline',
      sortable: true,
      align: 'center',
      render: (row) => <span className="tabular-nums">{row.baseline_buses}</span>,
    },
    {
      key: 'recommended_buses',
      label: 'Recommended',
      sortable: true,
      align: 'center',
      render: (row) => (
        <span className="font-bold text-purple tabular-nums">{row.recommended_buses}</span>
      ),
    },
    {
      key: 'estimated_trips',
      label: 'Est. Trips',
      sortable: true,
      align: 'center',
      render: (row) => <span className="tabular-nums text-xs">{row.estimated_trips}</span>,
    },
    {
      key: 'capacity_offered',
      label: 'Capacity',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-xs">{row.capacity_offered.toLocaleString()}</span>
      ),
    },
    {
      key: 'unmet_demand',
      label: 'Unmet Demand',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Badge tone={row.unmet_demand > 0 ? 'danger' : 'success'}>
          {row.unmet_demand.toLocaleString()}
        </Badge>
      ),
    },
    {
      key: 'utilization_pct',
      label: 'Utilization',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums text-xs">{row.utilization_pct}%</span>,
    },
  ];

  const chartData = liveResult
    ? liveResult.allocations
    : fallbackResult.allocations.map((a) => ({
        route_number: a.routeId,
        baseline_buses: a.currentBuses,
        recommended_buses: a.recommendedPreview,
      }));

  return (
    <div className="space-y-6">
      {!liveResult && !loading ? (
        <SampleDataNotice
          text={`Optimization API offline (${apiError || 'localhost:8000 unreachable'}). Showing sample fallback.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">OR-Tools CP-SAT Optimizer Connected:</strong> Uses live
            demand predictions from <code className="px-1 py-0.5 rounded bg-lavender text-navy">RandomForestRegressor</code>{' '}
            and NetworkX route connectivity.{' '}
            {liveResult?.baseline_comparison?.assumptions}
          </p>
        </div>
      )}

      {liveResult?.warnings?.length > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">Constraint Warnings</p>
            {liveResult.warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Allocated / Available Fleet"
          value={
            liveResult
              ? `${liveResult.allocated_buses_total} / ${liveResult.fleet_size}`
              : fallbackResult.assignedTotal
          }
          sublabel={liveResult ? `Solver: ${liveResult.status}` : 'Sample fallback'}
          icon={Bus}
          accent="purple"
        />
        <KpiCard
          label="Total Predicted Demand"
          value={
            liveResult
              ? liveResult.total_predicted_demand.toLocaleString()
              : fallbackResult.totalDemand.toLocaleString()
          }
          sublabel={
            liveResult
              ? `Served: ${liveResult.total_served_demand.toLocaleString()}`
              : 'Sample total'
          }
          icon={Users}
          accent="cyan"
        />
        <KpiCard
          label="Estimated Unmet Demand"
          value={liveResult ? liveResult.total_unmet_demand.toLocaleString() : 'N/A'}
          sublabel={
            liveResult?.baseline_comparison
              ? `Baseline unmet: ${liveResult.baseline_comparison.baseline_unmet_demand.toLocaleString()}`
              : 'Run optimizer'
          }
          icon={AlertTriangle}
          accent="pink"
        />
        <KpiCard
          label="Fleet Utilization"
          value={liveResult ? `${liveResult.fleet_utilization_pct}%` : 'Sample'}
          sublabel={`Bus capacity: ${params.busCapacity} pax`}
          icon={Gauge}
          accent="navy"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-4">
          <OptimizerForm
            params={params}
            setParams={setParams}
            onOptimize={() => runOptimization(params)}
            loading={loading}
          />
        </div>

        <Card className="xl:col-span-8">
          <CardHeader
            title="Baseline vs Recommended Allocation"
            subtitle="Route-wise comparison of current SQLite fleet baseline vs OR-Tools CP-SAT allocation."
            badge={
              <Badge tone={liveResult ? 'success' : 'cyan'}>
                {liveResult ? liveResult.status : 'Sample Fallback'}
              </Badge>
            }
          />
          <div className="px-4 sm:px-6 pb-5">
            <AllocationBarChart
              data={chartData}
              xKey="route_number"
              seriesA={{ key: 'baseline_buses', name: 'Baseline Buses', color: '#172554' }}
              seriesB={{ key: 'recommended_buses', name: 'Recommended Buses', color: '#7554DC' }}
              height={320}
            />
          </div>
        </Card>
      </div>

      {liveResult && (
        <Card className="overflow-hidden">
          <CardHeader
            title="Route-Wise Optimization Breakdown"
            subtitle={`Date: ${liveResult.date} • Window: ${liveResult.time_window} • Network stops: ${liveResult.network_connectivity.num_stops}`}
            badge={<Badge tone="purple">OR-Tools CP-SAT</Badge>}
          />
          <DataTable
            columns={columns}
            data={liveResult.allocations}
            keyField="route_id"
            searchable
            searchPlaceholder="Filter routes..."
          />
        </Card>
      )}
    </div>
  );
}
