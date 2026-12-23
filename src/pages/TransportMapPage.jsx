import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  GitBranch,
  Info,
  Layers,
  MapPin,
  Maximize2,
} from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { TransitNetworkMap } from '../maps/TransitNetworkMap';
import { transitService } from '../services/api';

const ROUTE_COLORS = [
  '#7554DC',
  '#22B8CF',
  '#EC64B5',
  '#172554',
  '#9378E8',
  '#1597AC',
  '#D4479C',
  '#5F3FC4',
];

export function TransportMapPage() {
  const [selectedRouteId, setSelectedRouteId] = useState('ALL');
  const [showRoutes, setShowRoutes] = useState(true);
  const [showStops, setShowStops] = useState(true);
  const [showDemandLayer, setShowDemandLayer] = useState(true);
  const [showDisruptions, setShowDisruptions] = useState(true);
  const [showFleetLayer, setShowFleetLayer] = useState(true);
  const [fitTrigger, setFitTrigger] = useState(0);

  const [liveRoutes, setLiveRoutes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      transitService.getRoutesWithDetailsApi(),
      transitService.getLatestOrDefaultOptimizationApi(),
    ])
      .then(([routeDetails, optRes]) => {
        if (!active) return;
        const allocMap = new Map(
          (optRes?.allocations || []).map((a) => [a.route_id, a])
        );
        const merged = routeDetails.map((r, idx) => {
          const alloc = allocMap.get(r.id);
          const activeDisruption = (r.disruptions || []).find((d) => d.is_active);
          return {
            id: r.route_number,
            numericId: r.id,
            corridor: r.corridor,
            color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
            distanceKm: r.distance_km,
            travelTimeMin: r.travel_time_minutes,
            status: r.status,
            disruption: activeDisruption ? activeDisruption.description : null,
            predictedDemand: alloc ? alloc.predicted_demand : r.total_recorded_demand,
            recommendedBuses: alloc ? alloc.recommended_buses : r.allocated_buses,
            unmetDemand: alloc ? alloc.unmet_demand : 0,
            coordinates: r.coordinates || [],
            stops: (r.stops || []).map((s) => ({
              id: s.id,
              name: s.stop_name,
              lat: s.latitude,
              lng: s.longitude,
              order: s.stop_order,
            })),
          };
        });
        setLiveRoutes(merged);
        setBackendError('');
      })
      .catch((err) => {
        if (!active) return;
        setLiveRoutes(null);
        setBackendError(err.message || 'Backend API unreachable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const fallbackRoutes = useMemo(
    () =>
      transitService.getRoutes().map((r) => ({
        id: r.id,
        corridor: r.corridor,
        color: r.color,
        distanceKm: r.distanceKm,
        travelTimeMin: r.travelTimeMin,
        status: r.status,
        disruption: r.disruption,
        predictedDemand: r.sampleDemandDaily,
        recommendedBuses: r.recommendedBuses,
        unmetDemand: 0,
        coordinates: r.coordinates,
        stops: r.stops.map((s, i) => ({
          id: s.id,
          name: s.name,
          lat: s.lat,
          lng: s.lng,
          order: i + 1,
        })),
      })),
    []
  );

  const routes = liveRoutes || fallbackRoutes;
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  return (
    <div className="space-y-5">
      {!liveRoutes && !loading ? (
        <SampleDataNotice
          text={`Backend map APIs offline (${backendError || 'localhost:8000 unreachable'}). Showing sample fallback. No live GPS tracking.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">Backend-Connected Network Map:</strong> Routes, stops, and
            disruptions are loaded from SQLite, paired with{' '}
            <code className="px-1 py-0.5 rounded bg-lavender text-navy">RandomForestRegressor</code>{' '}
            demand & <code className="px-1 py-0.5 rounded bg-lavender text-navy">OR-Tools CP-SAT</code>{' '}
            bus allocations. Uses synthetic data — <strong>no live GPS tracking</strong>.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Map Layer Controls & Route Details */}
        <div className="xl:col-span-4 space-y-5">
          <Card>
            <CardHeader
              title="Map Layers"
              subtitle="Toggle corridors, stops, demand, disruptions, and fleet."
              action={<Layers className="h-4 w-4 text-purple" />}
            />
            <div className="px-5 pb-5 space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Route Focus</span>
                <select
                  value={selectedRouteId}
                  onChange={(e) => setSelectedRouteId(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/50 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
                >
                  <option value="ALL">All Routes ({routes.length} Corridors)</option>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} • {r.corridor}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2">
                {[
                  { label: 'Routes', icon: GitBranch, color: 'text-purple', state: showRoutes, set: setShowRoutes },
                  { label: 'Stop Markers', icon: MapPin, color: 'text-navy', state: showStops, set: setShowStops },
                  { label: 'Demand Intensity', icon: Layers, color: 'text-cyan-dark', state: showDemandLayer, set: setShowDemandLayer },
                  { label: 'Active Disruptions', icon: AlertTriangle, color: 'text-pink-dark', state: showDisruptions, set: setShowDisruptions },
                  { label: 'Fleet Allocation', icon: Bus, color: 'text-purple', state: showFleetLayer, set: setShowFleetLayer },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <label
                      key={item.label}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-lavender-soft/70 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-navy">
                        <Icon className={`h-3.5 w-3.5 ${item.color}`} />
                        {item.label}
                      </span>
                      <input
                        type="checkbox"
                        checked={item.state}
                        onChange={(e) => item.set(e.target.checked)}
                        className="h-4 w-4 accent-purple"
                      />
                    </label>
                  );
                })}
              </div>

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setFitTrigger((v) => v + 1)}
              >
                <Maximize2 className="h-4 w-4" />
                Fit Network Bounds
              </Button>
            </div>
          </Card>

          {/* Route Details Panel */}
          {selectedRoute && (
            <Card>
              <CardHeader
                title={`Route Details • ${selectedRoute.id}`}
                subtitle={selectedRoute.corridor}
                badge={
                  <Badge tone={selectedRoute.disruption ? 'danger' : 'success'}>
                    {selectedRoute.status}
                  </Badge>
                }
              />
              <div className="px-5 pb-5 space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-lavender-soft">
                    <p className="text-[10px] text-slate-500">Pred. Demand</p>
                    <p className="font-bold text-navy tabular-nums mt-0.5">
                      {selectedRoute.predictedDemand.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-lavender-soft">
                    <p className="text-[10px] text-slate-500">Allocated Buses</p>
                    <p className="font-bold text-purple tabular-nums mt-0.5">
                      {selectedRoute.recommendedBuses}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-lavender-soft">
                    <p className="text-[10px] text-slate-500">Est. Unmet</p>
                    <p className="font-bold text-pink-dark tabular-nums mt-0.5">
                      {selectedRoute.unmetDemand.toLocaleString()}
                    </p>
                  </div>
                </div>

                {selectedRoute.disruption && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
                    {selectedRoute.disruption}
                  </div>
                )}

                <div>
                  <p className="font-semibold text-navy mb-1.5">
                    Stops ({selectedRoute.stops.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoute.stops.map((s) => (
                      <span
                        key={s.id}
                        className="px-2 py-0.5 rounded-lg bg-lavender text-navy text-[11px]"
                      >
                        {s.order}. {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Map Canvas */}
        <Card className="xl:col-span-8 p-3">
          <div className="flex items-center justify-between px-2 pb-2.5 flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-navy">
                OpenStreetMap Corridor & Stop View
              </h3>
              <p className="text-[11px] text-slate-500">
                Click any route polyline or stop marker to inspect demand & optimized allocation.
              </p>
            </div>
            <Badge tone={liveRoutes ? 'success' : 'purple'} dot>
              {loading ? 'Loading...' : liveRoutes ? 'Synthetic Backend Data' : 'Sample Fallback'}
            </Badge>
          </div>
          <TransitNetworkMap
            routes={routes}
            selectedRouteId={selectedRouteId}
            showRoutes={showRoutes}
            showStops={showStops}
            showDemandLayer={showDemandLayer}
            showDisruptions={showDisruptions}
            showFleetLayer={showFleetLayer}
            fitTrigger={fitTrigger}
            onSelectRoute={setSelectedRouteId}
            height={600}
          />
        </Card>
      </div>
    </div>
  );
}
