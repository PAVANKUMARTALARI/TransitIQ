import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Ruler, AlertTriangle, ArrowRight, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { FilterBar, FilterSearch, FilterSelect } from '../components/FilterBar';
import { transitService } from '../services/api';

export function RouteNetworkPage() {
  const [routes, setRoutes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    transitService
      .getRoutesApi()
      .then((data) => {
        if (!active) return;
        setRoutes(data);
        if (data.length > 0) setSelectedId(data[0].id);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load routes from backend.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    transitService
      .getRouteDetailApi(selectedId)
      .then((detail) => {
        if (active) setSelectedDetail(detail);
      })
      .catch(() => {
        if (active) setSelectedDetail(null);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      const q = search.trim().toLowerCase();
      const matchText =
        !q ||
        r.route_number.toLowerCase().includes(q) ||
        r.corridor.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
      return matchText && matchStatus;
    });
  }, [routes, search, statusFilter]);

  const statusTone = (s) => (s === 'Disrupted' ? 'danger' : s === 'Congested' ? 'warning' : 'success');

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
        <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-navy">SQLite Route Network Connected:</strong> Routes, ordered
          stops, allocated buses, and disruptions are loaded from{' '}
          <code className="px-1 py-0.5 rounded bg-lavender text-navy">GET /api/routes</code> and{' '}
          <code className="px-1 py-0.5 rounded bg-lavender text-navy">GET /api/routes/{'{id}'}</code>.
        </p>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <FilterBar>
        <FilterSearch
          label="Search Corridors"
          value={search}
          onChange={setSearch}
          placeholder="Search route number or corridor..."
        />
        <FilterSelect
          label="Network Status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'ALL', label: 'All Statuses' },
            { value: 'Active', label: 'Active' },
            { value: 'Congested', label: 'Congested' },
            { value: 'Disrupted', label: 'Disrupted' },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className="xl:col-span-5 overflow-hidden">
          <CardHeader
            title="Transit Routes"
            subtitle={loading ? 'Loading...' : `${filteredRoutes.length} corridors in SQLite`}
          />
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {filteredRoutes.map((route) => {
              const active = route.id === selectedId;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => setSelectedId(route.id)}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                    active ? 'bg-lavender-soft border-l-4 border-l-purple' : 'hover:bg-lavender-soft/50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy truncate">
                        {route.route_number} • {route.corridor}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {route.allocated_buses} buses • {route.stops_count} stops
                      </p>
                    </div>
                    <Badge tone={statusTone(route.status)} dot>
                      {route.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Ruler className="h-3.5 w-3.5 text-slate-400" />
                      {route.distance_km} km
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {route.travel_time_minutes} min
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {selectedDetail && (
          <div className="xl:col-span-7 space-y-5">
            <Card>
              <CardHeader
                title={`${selectedDetail.route_number} — ${selectedDetail.corridor}`}
                subtitle={`Recorded synthetic demand: ${selectedDetail.total_recorded_demand.toLocaleString()} pax`}
                badge={
                  <Badge tone={statusTone(selectedDetail.status)} dot>
                    {selectedDetail.status}
                  </Badge>
                }
                action={
                  <Link
                    to="/map"
                    className="inline-flex items-center gap-1 text-xs font-medium text-purple hover:text-purple-dark"
                  >
                    Inspect on Map <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />

              <div className="px-6 pb-6 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-lavender-soft p-3.5">
                    <p className="text-[11px] text-slate-500">Distance</p>
                    <p className="text-lg font-bold text-navy mt-0.5 tabular-nums">
                      {selectedDetail.distance_km} km
                    </p>
                  </div>
                  <div className="rounded-xl bg-lavender-soft p-3.5">
                    <p className="text-[11px] text-slate-500">Travel Time</p>
                    <p className="text-lg font-bold text-navy mt-0.5 tabular-nums">
                      {selectedDetail.travel_time_minutes} min
                    </p>
                  </div>
                  <div className="rounded-xl bg-lavender-soft p-3.5">
                    <p className="text-[11px] text-slate-500">Stops</p>
                    <p className="text-lg font-bold text-navy mt-0.5 tabular-nums">
                      {selectedDetail.stops_count}
                    </p>
                  </div>
                  <div className="rounded-xl bg-lavender-soft p-3.5">
                    <p className="text-[11px] text-slate-500">Allocated Buses</p>
                    <p className="text-lg font-bold text-purple mt-0.5 tabular-nums">
                      {selectedDetail.allocated_buses}
                    </p>
                  </div>
                </div>

                {selectedDetail.disruptions?.some((d) => d.is_active) ? (
                  selectedDetail.disruptions
                    .filter((d) => d.is_active)
                    .map((d) => (
                      <div
                        key={d.id}
                        className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200"
                      >
                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-rose-800">
                            Active Disruption ({d.severity})
                          </p>
                          <p className="text-xs text-rose-700 mt-0.5">{d.description}</p>
                        </div>
                      </div>
                    ))
                ) : (
                  <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    No active disruptions recorded on this corridor.
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-navy mb-3 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-cyan-dark" />
                    Ordered Corridor Stops (SQLite)
                  </p>
                  <div className="relative pl-6 space-y-2.5 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {selectedDetail.stops.map((stop) => (
                      <div
                        key={stop.id}
                        className="relative flex items-center justify-between gap-3 bg-lavender-soft/60 rounded-xl px-4 py-2.5 border border-slate-100"
                      >
                        <span className="absolute -left-[22px] h-3.5 w-3.5 rounded-full border-2 border-white shadow-sm bg-purple" />
                        <div>
                          <p className="text-xs font-semibold text-navy">
                            {stop.stop_order}. {stop.stop_name}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
