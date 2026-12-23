import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bus, Gauge, Info, Users } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { KpiCard } from '../components/KpiCard';
import { DataTable } from '../components/DataTable';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { ScenarioForm } from '../forms/ScenarioForm';
import { AllocationBarChart } from '../charts/AllocationBarChart';
import { transitService } from '../services/api';
import { useToast } from '../components/Toast';

const DEFAULT_PARAMS = {
  fleetSize: 32,
  busCapacity: 60,
  demandMultiplier: 1.15,
  disruptedRouteId: 'NONE',
  date: '2026-12-23',
  timeWindow: '06:00-09:00',
};

export function ScenarioSimulatorPage() {
  const routes = transitService.getRoutes();
  const { showToast } = useToast();

  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [liveSim, setLiveSim] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [fallbackSim] = useState(() =>
    transitService.runScenarioPreview({
      fleetDeltaPct: 10,
      demandMultiplier: 1.15,
      disruptedRouteId: 'NONE',
    })
  );

  const runSimulation = async (overrideParams = params) => {
    setLoading(true);
    setApiError('');
    try {
      const res = await transitService.simulateScenarioApi(overrideParams);
      setLiveSim(res);
      showToast(
        `Simulation (${res.status}): Served ${res.simulated.total_served_demand.toLocaleString()} of ${res.simulated.total_predicted_demand.toLocaleString()} passengers.`,
        'success'
      );
    } catch (err) {
      setLiveSim(null);
      const msg = err.message || 'Simulation API unreachable.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation(DEFAULT_PARAMS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReset = () => {
    setParams(DEFAULT_PARAMS);
    runSimulation(DEFAULT_PARAMS);
  };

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
      label: 'Sim. Demand',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.predicted_demand.toLocaleString()}</span>,
    },
    {
      key: 'baseline_buses',
      label: 'Baseline Buses',
      sortable: true,
      align: 'center',
    },
    {
      key: 'recommended_buses',
      label: 'Simulated Buses',
      sortable: true,
      align: 'center',
      render: (row) => (
        <span className="font-bold text-purple tabular-nums">{row.recommended_buses}</span>
      ),
    },
    {
      key: 'served_demand',
      label: 'Served',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.served_demand.toLocaleString()}</span>,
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
  ];

  const chartData = liveSim
    ? liveSim.route_allocations
    : fallbackSim.routeBreakdown.map((r) => ({
        route_number: r.route,
        baseline_buses: r.beforeLoad,
        recommended_buses: r.afterLoad,
      }));

  return (
    <div className="space-y-6">
      {!liveSim && !loading ? (
        <SampleDataNotice
          text={`Simulation API offline (${apiError || 'localhost:8000 unreachable'}). Showing sample fallback.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">Live Scenario Simulator Connected:</strong> Recalculates
            route demand using <code className="px-1 py-0.5 rounded bg-lavender text-navy">RandomForestRegressor</code>{' '}
            × demand multiplier and solves optimal bus allocation with{' '}
            <code className="px-1 py-0.5 rounded bg-lavender text-navy">OR-Tools CP-SAT</code>.
          </p>
        </div>
      )}

      {liveSim?.warnings?.length > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">Operational Constraint Warnings</p>
            {liveSim.warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-4">
          <ScenarioForm
            params={params}
            setParams={setParams}
            routes={routes}
            onRun={() => runSimulation(params)}
            onReset={handleReset}
            loading={loading}
          />
        </div>

        <div className="xl:col-span-8 space-y-5">
          {/* Simulated vs Baseline KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Allocated / Fleet"
              value={
                liveSim
                  ? `${liveSim.simulated.allocated_buses_total} / ${liveSim.simulated.fleet_size}`
                  : fallbackSim.after.fleet
              }
              sublabel={
                liveSim
                  ? `Baseline: ${liveSim.baseline.allocated_buses_total} / ${liveSim.baseline.fleet_size}`
                  : `Before: ${fallbackSim.before.fleet}`
              }
              icon={Bus}
              accent="purple"
            />
            <KpiCard
              label="Served / Predicted"
              value={
                liveSim
                  ? liveSim.simulated.total_served_demand.toLocaleString()
                  : fallbackSim.after.demand.toLocaleString()
              }
              sublabel={
                liveSim
                  ? `of ${liveSim.simulated.total_predicted_demand.toLocaleString()} pax`
                  : 'Sample demand'
              }
              icon={Users}
              accent="cyan"
            />
            <KpiCard
              label="Unmet Demand"
              value={
                liveSim ? liveSim.simulated.total_unmet_demand.toLocaleString() : 'N/A'
              }
              sublabel={
                liveSim
                  ? `Baseline unmet: ${liveSim.baseline.total_unmet_demand.toLocaleString()}`
                  : 'Run simulation'
              }
              icon={AlertTriangle}
              accent="pink"
            />
            <KpiCard
              label="Fleet / Cap. Util."
              value={
                liveSim
                  ? `${liveSim.simulated.fleet_utilization_pct}% / ${liveSim.simulated.capacity_utilization_pct}%`
                  : `${fallbackSim.after.utilizationPct}%`
              }
              sublabel={
                liveSim
                  ? `Cap: ${liveSim.simulated.bus_capacity} pax`
                  : `Before: ${fallbackSim.before.utilizationPct}%`
              }
              icon={Gauge}
              accent="navy"
            />
          </div>

          <Card>
            <CardHeader
              title="Baseline vs Simulated Bus Allocation"
              subtitle="Route-wise comparison of current fleet baseline vs simulated OR-Tools allocation."
              badge={
                <Badge tone={liveSim ? 'success' : 'purple'}>
                  {liveSim ? liveSim.status : 'Sample Fallback'}
                </Badge>
              }
            />
            <div className="px-4 sm:px-6 pb-5">
              <AllocationBarChart
                data={chartData}
                xKey="route_number"
                seriesA={{ key: 'baseline_buses', name: 'Baseline Buses', color: '#172554' }}
                seriesB={{ key: 'recommended_buses', name: 'Simulated Buses', color: '#EC64B5' }}
                height={300}
              />
            </div>
          </Card>

          {liveSim && (
            <Card className="overflow-hidden">
              <CardHeader
                title="Route-Wise Simulation Breakdown"
                subtitle={`Multiplier: ${liveSim.demand_multiplier}× • Window: ${liveSim.time_window}`}
              />
              <DataTable
                columns={columns}
                data={liveSim.route_allocations}
                keyField="route_id"
                compact
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
