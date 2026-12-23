import numpy as np
from sqlalchemy.orm import Session, joinedload

from app.models.bus import Bus
from app.models.route import Disruption, Route
from app.schemas.dashboard import (
    DashboardAlertOut,
    DashboardKpisOut,
    DashboardResponseOut,
    DashboardRoutePerformanceOut,
)


def get_dashboard_summary(db: Session) -> DashboardResponseOut:
    buses = db.query(Bus).all()
    routes = (
        db.query(Route)
        .options(
            joinedload(Route.buses),
            joinedload(Route.demands),
            joinedload(Route.disruptions),
        )
        .order_by(Route.id.asc())
        .all()
    )
    disruptions = (
        db.query(Disruption)
        .options(joinedload(Disruption.route))
        .filter(Disruption.is_active.is_(True))
        .order_by(Disruption.id.asc())
        .all()
    )

    total_fleet = len(buses)
    in_service_buses = sum(1 for b in buses if b.status == "In Service")
    total_recorded_demand = sum(d.passenger_count for r in routes for d in r.demands)

    route_performance: list[DashboardRoutePerformanceOut] = []
    route_utils: list[float] = []

    for r in routes:
        allocated = len(r.buses)
        route_demand = sum(d.passenger_count for d in r.demands)
        # Illustrative capacity-based utilization metric from recorded sample demand
        total_capacity = sum(b.capacity for b in r.buses) or 60
        avg_window_demand = (route_demand / max(1, len(r.demands))) if r.demands else 0.0
        util_pct = round(min(100.0, (avg_window_demand / (total_capacity * 6.0)) * 100.0), 1)
        route_utils.append(util_pct)

        active_disruptions = [d for d in r.disruptions if d.is_active]
        if any(d.severity == "high" for d in active_disruptions):
            route_status = "Disrupted"
        elif active_disruptions:
            route_status = "Congested"
        else:
            route_status = "Active"

        route_performance.append(
            DashboardRoutePerformanceOut(
                id=r.id,
                route_number=r.route_number,
                corridor=f"{r.source} ↔ {r.destination}",
                allocated_buses=allocated,
                recorded_demand=route_demand,
                utilization_pct=util_pct,
                status=route_status,
            )
        )

    fleet_utilization_pct = round(float(np.mean(route_utils)), 1) if route_utils else 0.0

    alerts = [
        DashboardAlertOut(
            id=d.id,
            route_id=d.route_id,
            route_number=d.route.route_number if d.route else str(d.route_id),
            severity=d.severity,
            description=d.description,
            is_active=d.is_active,
        )
        for d in disruptions
    ]

    return DashboardResponseOut(
        is_sample_dataset=True,
        kpis=DashboardKpisOut(
            total_fleet=total_fleet,
            in_service_buses=in_service_buses,
            total_recorded_demand=total_recorded_demand,
            active_routes=len(routes),
            fleet_utilization_pct=fleet_utilization_pct,
        ),
        route_performance=route_performance,
        alerts=alerts,
    )
