from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.route import Route, RouteStop
from app.schemas.route import DisruptionOut, RouteDetailOut, RouteSummaryOut, StopOut


def _compute_route_status(active_disruptions: int, high_severity: bool) -> str:
    if active_disruptions > 0 and high_severity:
        return "Disrupted"
    if active_disruptions > 0:
        return "Congested"
    return "Active"


def list_routes(db: Session) -> list[RouteSummaryOut]:
    routes = (
        db.query(Route)
        .options(
            joinedload(Route.buses),
            joinedload(Route.route_stops),
            joinedload(Route.demands),
            joinedload(Route.disruptions),
        )
        .order_by(Route.id.asc())
        .all()
    )

    results: list[RouteSummaryOut] = []
    for r in routes:
        active_disruptions = [d for d in r.disruptions if d.is_active]
        high_sev = any(d.severity == "high" for d in active_disruptions)
        total_demand = sum(d.passenger_count for d in r.demands)
        results.append(
            RouteSummaryOut(
                id=r.id,
                route_number=r.route_number,
                source=r.source,
                destination=r.destination,
                corridor=f"{r.source} ↔ {r.destination}",
                distance_km=r.distance_km,
                travel_time_minutes=r.travel_time_minutes,
                allocated_buses=len(r.buses),
                stops_count=len(r.route_stops),
                total_recorded_demand=total_demand,
                active_disruptions_count=len(active_disruptions),
                status=_compute_route_status(len(active_disruptions), high_sev),
            )
        )
    return results


def get_route_detail(db: Session, route_id: int) -> RouteDetailOut:
    route = (
        db.query(Route)
        .options(
            joinedload(Route.buses),
            joinedload(Route.route_stops).joinedload(RouteStop.stop),
            joinedload(Route.demands),
            joinedload(Route.disruptions),
        )
        .filter(Route.id == route_id)
        .first()
    )
    if not route:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Route id {route_id} not found.",
        )

    ordered_rs = sorted(route.route_stops, key=lambda rs: rs.stop_order)
    stops = [
        StopOut(
            id=rs.stop.id,
            stop_name=rs.stop.stop_name,
            latitude=rs.stop.latitude,
            longitude=rs.stop.longitude,
            stop_order=rs.stop_order,
        )
        for rs in ordered_rs
    ]
    coordinates = [[s.latitude, s.longitude] for s in stops]
    disruptions = [DisruptionOut.model_validate(d) for d in route.disruptions]
    active_disruptions = [d for d in disruptions if d.is_active]
    high_sev = any(d.severity == "high" for d in active_disruptions)

    return RouteDetailOut(
        id=route.id,
        route_number=route.route_number,
        source=route.source,
        destination=route.destination,
        corridor=f"{route.source} ↔ {route.destination}",
        distance_km=route.distance_km,
        travel_time_minutes=route.travel_time_minutes,
        allocated_buses=len(route.buses),
        stops_count=len(stops),
        total_recorded_demand=sum(d.passenger_count for d in route.demands),
        active_disruptions_count=len(active_disruptions),
        status=_compute_route_status(len(active_disruptions), high_sev),
        stops=stops,
        coordinates=coordinates,
        disruptions=disruptions,
    )
