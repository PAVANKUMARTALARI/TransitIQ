import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  Circle,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';

function FitBoundsHelper({ routes, selectedRouteId, fitTrigger }) {
  const map = useMap();

  useEffect(() => {
    const targetRoutes =
      selectedRouteId && selectedRouteId !== 'ALL'
        ? routes.filter((r) => r.id === selectedRouteId)
        : routes;

    const allCoords = targetRoutes.flatMap((r) => r.coordinates || []);
    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [map, routes, selectedRouteId, fitTrigger]);

  return null;
}

export function TransitNetworkMap({
  routes = [],
  selectedRouteId = 'ALL',
  showRoutes = true,
  showStops = true,
  showDemandLayer = true,
  showDisruptions = true,
  showFleetLayer = true,
  fitTrigger = 0,
  onSelectRoute,
  height = 560,
}) {
  const visibleRoutes =
    selectedRouteId === 'ALL' ? routes : routes.filter((r) => r.id === selectedRouteId);

  const demandColor = (demand) => {
    if (demand >= 2000) return '#EC64B5';
    if (demand >= 1300) return '#7554DC';
    return '#22B8CF';
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200" style={{ height }}>
      <MapContainer
        center={[12.9716, 77.61]}
        zoom={12}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBoundsHelper
          routes={routes}
          selectedRouteId={selectedRouteId}
          fitTrigger={fitTrigger}
        />

        {/* Route Polylines */}
        {showRoutes &&
          visibleRoutes.map((route) => {
            const strokeColor = showDemandLayer
              ? demandColor(route.predictedDemand)
              : route.color;

            return (
              <Polyline
                key={route.id}
                positions={route.coordinates}
                pathOptions={{
                  color: strokeColor,
                  weight: selectedRouteId === route.id ? 6 : 4.5,
                  opacity: route.disruption && showDisruptions ? 0.92 : 0.85,
                  dashArray: route.disruption && showDisruptions ? '8 6' : undefined,
                }}
                eventHandlers={{
                  click: () => {
                    if (onSelectRoute) onSelectRoute(route.id);
                  },
                }}
              >
                <Popup>
                  <div className="space-y-1.5 min-w-[210px]">
                    <div className="font-bold text-sm text-navy">
                      {route.id} • {route.corridor}
                    </div>
                    <div className="grid grid-cols-2 gap-1 pt-1 text-xs border-t border-slate-100">
                      <span className="text-slate-500">Predicted Demand:</span>
                      <span className="font-semibold text-right">
                        {route.predictedDemand.toLocaleString()}
                      </span>
                      {showFleetLayer && (
                        <>
                          <span className="text-slate-500">Optimized Buses:</span>
                          <span className="font-semibold text-purple text-right">
                            {route.recommendedBuses}
                          </span>
                        </>
                      )}
                      <span className="text-slate-500">Est. Unmet:</span>
                      <span className="font-semibold text-right">
                        {route.unmetDemand.toLocaleString()}
                      </span>
                      <span className="text-slate-500">Distance:</span>
                      <span className="font-medium text-right">{route.distanceKm} km</span>
                    </div>
                    {route.disruption && (
                      <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1 mt-1">
                        {route.disruption}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400 pt-1">
                      Synthetic network data (no live GPS tracking).
                    </p>
                  </div>
                </Popup>
              </Polyline>
            );
          })}

        {/* Disruption Zone Highlight Circles */}
        {showDisruptions &&
          visibleRoutes
            .filter((r) => Boolean(r.disruption))
            .map((route) => {
              const hotspot = route.stops[Math.min(1, route.stops.length - 1)];
              if (!hotspot) return null;
              return (
                <Circle
                  key={`disrupt-${route.id}`}
                  center={[hotspot.lat, hotspot.lng]}
                  radius={950}
                  pathOptions={{
                    color: '#E11D48',
                    fillColor: '#EC64B5',
                    fillOpacity: 0.16,
                    weight: 2,
                    dashArray: '5 5',
                  }}
                >
                  <Popup>
                    <div className="space-y-1 max-w-[220px]">
                      <p className="text-xs font-bold text-rose-700">
                        Active Disruption • {route.id}
                      </p>
                      <p className="text-xs text-navy">{route.disruption}</p>
                    </div>
                  </Popup>
                </Circle>
              );
            })}

        {/* Stop Markers */}
        {showStops &&
          visibleRoutes.flatMap((route) =>
            route.stops.map((stop) => (
              <CircleMarker
                key={`${route.id}-${stop.id}`}
                center={[stop.lat, stop.lng]}
                radius={7}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: showDemandLayer ? demandColor(route.predictedDemand) : route.color,
                  fillOpacity: 0.95,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
                  <span className="text-xs font-semibold">{stop.name}</span>
                </Tooltip>
                <Popup>
                  <div className="space-y-1 min-w-[175px]">
                    <p className="font-semibold text-xs text-navy">{stop.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Route {route.id} • Stop #{stop.order}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Synthetic stop coordinates (no live GPS).
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            ))
          )}
      </MapContainer>
    </div>
  );
}
