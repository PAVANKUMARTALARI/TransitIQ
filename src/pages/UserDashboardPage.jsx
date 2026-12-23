import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bus,
  Users,
  GitBranch,
  Gauge,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Map,
  BarChart3,
  FileBarChart2,
  Info,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { DataTable } from '../components/DataTable';
import { transitService } from '../services/api';

export function UserDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    transitService
      .getDashboardApi()
      .then((dash) => {
        if (!active) return;
        setDashboard(dash);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-sm text-slate-500">
        Loading TransitIQ User Dashboard...
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
        {error || 'Unable to load dashboard data.'}
      </div>
    );
  }

  const { kpis, route_performance, alerts } = dashboard;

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
    },
    {
      key: 'utilization_pct',
      label: 'Utilization',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums text-xs">{row.utilization_pct}%</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Badge tone={row.status === 'Disrupted' ? 'danger' : row.status === 'Congested' ? 'warning' : 'success'} dot>
          {row.status}
        </Badge>
      ),
    },
  ];

  const readOnlyLinks = [
    { to: '/forecasting', label: 'Demand Forecasting', desc: 'View ML demand predictions', icon: TrendingUp },
    { to: '/routes', label: 'Route Network', desc: 'Inspect corridors & stops', icon: GitBranch },
    { to: '/map', label: 'Transport Map', desc: 'Interactive OpenStreetMap view', icon: Map },
    { to: '/analytics', label: 'Performance Analytics', desc: 'Read-only KPI benchmarks', icon: BarChart3 },
    { to: '/reports', label: 'Reports & Evaluation', desc: 'Model metrics & CSV export', icon: FileBarChart2 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
        <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-navy">User Read-Only Workspace:</strong> You have read-only access
          to TransitIQ routes, demand forecasts, transport map, analytics, and evaluation reports.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <KpiCard label="Total Fleet" value={kpis.total_fleet} sublabel={`${kpis.in_service_buses} in service`} icon={Bus} accent="purple" />
        <KpiCard label="Recorded Demand (Synthetic)" value={kpis.total_recorded_demand.toLocaleString()} sublabel="60-day SQLite history" icon={Users} accent="cyan" />
        <KpiCard label="Active Routes" value={kpis.active_routes} sublabel={`${alerts.length} active alerts`} icon={GitBranch} accent="pink" />
        <KpiCard label="Avg. Route Utilization" value={`${kpis.fleet_utilization_pct}%`} sublabel="Read-only summary" icon={Gauge} accent="navy" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8 overflow-hidden">
          <CardHeader title="Route Status Overview" subtitle="Read-only corridor status from SQLite." />
          <DataTable columns={columns} data={route_performance} keyField="id" searchable compact />
        </Card>

        <div className="xl:col-span-4 space-y-5">
          <Card>
            <CardHeader title="Available Modules" subtitle="Permitted read-only views." />
            <div className="px-5 pb-5 space-y-2">
              {readOnlyLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-purple/30 hover:bg-lavender-soft/80 transition-all group"
                  >
                    <div className="h-8 w-8 rounded-lg bg-purple/10 text-purple flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-navy">{item.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.desc}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-purple" />
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Active Disruptions"
              action={<Badge tone="pink"><AlertTriangle className="h-3 w-3" />{alerts.length}</Badge>}
            />
            <div className="px-5 pb-5 space-y-2">
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500">No active disruptions.</p>
              ) : (
                alerts.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-lavender-soft/60 border border-slate-100 text-xs">
                    <p className="font-semibold text-navy">Route {a.route_number}</p>
                    <p className="text-slate-600 mt-0.5">{a.description}</p>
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
