import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bus,
  Users,
  GitBranch,
  Gauge,
  AlertTriangle,
  ArrowRight,
  Cpu,
  TrendingUp,
  FlaskConical,
  Map,
  Info,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { DataTable } from '../components/DataTable';
import { DemandLineChart } from '../charts/DemandLineChart';
import { AllocationBarChart } from '../charts/AllocationBarChart';
import { transitService } from '../services/api';

export function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [evalData, setEvalData] = useState(null);
  const [optData, setOptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      transitService.getDashboardApi(),
      transitService.getForecastEvaluationApi().catch(() => null),
      transitService.getLatestOrDefaultOptimizationApi().catch(() => null),
    ])
      .then(([dash, ev, opt]) => {
        if (!active) return;
        setDashboard(dash);
        setEvalData(ev);
        setOptData(opt);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load dashboard from backend.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const demandChartData = useMemo(() => {
    if (!evalData?.actual_vs_predicted?.length) return [];
    return evalData.actual_vs_predicted.slice(-12).map((pt) => ({
      label: `${pt.route_number} ${pt.date.slice(5)}`,
      actual_passengers: pt.actual_passengers,
      predicted_passengers: pt.predicted_passengers,
    }));
  }, [evalData]);

  const statusTone = (status) => {
    if (status === 'Congested') return 'warning';
    if (status === 'Disrupted') return 'danger';
    return 'success';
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
      key: 'allocated_buses',
      label: 'Buses',
      sortable: true,
      align: 'center',
      render: (row) => <span className="font-medium tabular-nums">{row.allocated_buses}</span>,
    },
    {
      key: 'recorded_demand',
      label: 'Recorded Demand (Synthetic)',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums font-medium">{row.recorded_demand.toLocaleString()}</span>
      ),
    },
    {
      key: 'utilization_pct',
      label: 'Utilization',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2 min-w-[90px]">
          <div className="flex-1 h-2 bg-lavender rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, row.utilization_pct)}%`,
                backgroundColor:
                  row.utilization_pct >= 90
                    ? '#EC64B5'
                    : row.utilization_pct >= 80
                    ? '#7554DC'
                    : '#22B8CF',
              }}
            />
          </div>
          <span className="text-xs font-medium tabular-nums w-10 text-right">
            {row.utilization_pct}%
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Badge tone={statusTone(row.status)} dot>
          {row.status}
        </Badge>
      ),
    },
  ];

  const quickActions = [
    {
      to: '/forecasting',
      label: 'Run Demand Forecast',
      desc: 'RandomForestRegressor predictions',
      icon: TrendingUp,
      accent: 'text-purple bg-purple/10',
    },
    {
      to: '/optimizer',
      label: 'Optimize Fleet Allocation',
      desc: 'OR-Tools CP-SAT solver',
      icon: Cpu,
      accent: 'text-cyan-dark bg-cyan/12',
    },
    {
      to: '/simulator',
      label: 'Simulate Disruption',
      desc: 'Test demand spikes & fleet changes',
      icon: FlaskConical,
      accent: 'text-pink-dark bg-pink/12',
    },
    {
      to: '/map',
      label: 'Open Network Map',
      desc: 'Inspect routes, stops & overlays',
      icon: Map,
      accent: 'text-navy bg-navy/10',
    },
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-500">
        Loading TransitIQ dashboard from SQLite database...
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
        {error || 'Unable to load dashboard data from backend.'}
      </div>
    );
  }

  const { kpis, route_performance, alerts } = dashboard;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
        <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-navy">SQLite Database Connected:</strong> Fleet, routes,
          disruptions, and synthetic historical demand are loaded live from{' '}
          <code className="px-1 py-0.5 rounded bg-lavender text-navy">GET /api/dashboard</code>.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <KpiCard
          label="Total Fleet (SQLite)"
          value={kpis.total_fleet}
          sublabel={`${kpis.in_service_buses} in service`}
          icon={Bus}
          accent="purple"
        />
        <KpiCard
          label="Recorded Demand (Synthetic)"
          value={kpis.total_recorded_demand.toLocaleString()}
          sublabel="Across 60-day SQLite history"
          icon={Users}
          accent="cyan"
        />
        <KpiCard
          label="Active Routes"
          value={kpis.active_routes}
          sublabel={`${alerts.length} active alerts`}
          icon={GitBranch}
          accent="pink"
        />
        <KpiCard
          label="Avg. Route Utilization"
          value={`${kpis.fleet_utilization_pct}%`}
          sublabel="From recorded demand"
          icon={Gauge}
          accent="navy"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Actual vs Predicted Demand (Test Split)"
            subtitle="Chronological test-split actuals (synthetic historical) vs RandomForest predictions."
            badge={<Badge tone="success">Live ML Eval</Badge>}
            action={
              <Link
                to="/forecasting"
                className="text-xs font-medium text-purple hover:text-purple-dark inline-flex items-center gap-1"
              >
                Forecasting <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="px-4 sm:px-6 pb-5">
            {demandChartData.length > 0 ? (
              <DemandLineChart
                data={demandChartData}
                xKey="label"
                primaryKey="actual_passengers"
                primaryName="Actual (Synthetic Historical)"
                secondaryKey="predicted_passengers"
                secondaryName="Predicted (RandomForest)"
              />
            ) : (
              <div className="h-[260px] flex items-center justify-center text-xs text-slate-400">
                No forecast evaluation data available.
              </div>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Route-Wise Fleet Allocation"
            subtitle="Baseline SQLite buses vs OR-Tools CP-SAT recommended buses."
            badge={<Badge tone="purple">{optData ? optData.status : 'CP-SAT'}</Badge>}
            action={
              <Link
                to="/optimizer"
                className="text-xs font-medium text-purple hover:text-purple-dark inline-flex items-center gap-1"
              >
                Optimizer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="px-4 sm:px-6 pb-5">
            {optData?.allocations?.length ? (
              <AllocationBarChart
                data={optData.allocations}
                xKey="route_number"
                seriesA={{ key: 'baseline_buses', name: 'Baseline', color: '#172554' }}
                seriesB={{ key: 'recommended_buses', name: 'Optimized', color: '#7554DC' }}
              />
            ) : (
              <div className="h-[260px] flex items-center justify-center text-xs text-slate-400">
                Run optimizer to view allocation chart.
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Route Table + Alerts & Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8 overflow-hidden">
          <CardHeader
            title="Route Performance Overview"
            subtitle="Live corridor metrics from SQLite."
            action={
              <Link
                to="/routes"
                className="text-xs font-medium text-purple hover:text-purple-dark inline-flex items-center gap-1"
              >
                View Network <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <DataTable
            columns={columns}
            data={route_performance}
            keyField="id"
            searchable
            searchPlaceholder="Filter route number or corridor..."
            compact
          />
        </Card>

        <div className="xl:col-span-4 space-y-5">
          <Card>
            <CardHeader
              title="Quick Actions"
              subtitle="Jump directly to modeling & operations workflows."
            />
            <div className="px-5 pb-5 space-y-2.5">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-purple/30 hover:bg-lavender-soft/80 transition-all duration-150 group"
                  >
                    <div className={`h-9 w-9 rounded-xl ${item.accent} flex items-center justify-center shrink-0`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-navy group-hover:text-purple transition-colors">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{item.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-purple transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Active Disruptions"
              subtitle="Live disruption records from SQLite."
              action={
                <Badge tone="pink">
                  <AlertTriangle className="h-3 w-3" />
                  {alerts.length} active
                </Badge>
              }
            />
            <div className="px-5 pb-5 space-y-2.5">
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500">No active disruptions.</p>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3 rounded-xl bg-lavender-soft/60 border border-slate-100"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-navy">
                        Route {alert.route_number}
                      </p>
                      <Badge tone={alert.severity === 'high' ? 'danger' : 'warning'}>
                        {alert.severity}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
