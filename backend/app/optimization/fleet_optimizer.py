"""
TransitIQ — OR-Tools CP-SAT Dynamic Fleet Allocation Optimizer
"""

from datetime import date as DateType
from ortools.sat.python import cp_model
from sqlalchemy.orm import Session, joinedload

from app.models.route import Route
from app.network.route_graph import analyze_network_connectivity, build_route_graph
from app.optimization.constraints import apply_fleet_constraints
from app.optimization.objective import apply_fleet_objective
from app.schemas.forecast import ForecastRequest
from app.services.forecast_service import predict_demand

TIME_WINDOW_MINUTES = {
    "06:00-09:00": 180,
    "09:00-12:00": 180,
    "12:00-16:00": 240,
    "16:00-20:00": 240,
}

TURNAROUND_BUFFER_MIN = 10
DISRUPTION_PENALTY_MIN = 10


def _estimate_wait_minutes(operating_minutes: int, total_trips: int) -> float:
    if total_trips <= 0:
        return float(operating_minutes)
    headway = operating_minutes / total_trips
    return round(headway / 2.0, 1)


def optimize_fleet_allocation(
    db: Session,
    fleet_size: int,
    bus_capacity: int,
    target_date: DateType,
    time_window: str,
    min_buses_per_route: int = 1,
    max_buses_per_route: int = 30,
    respect_disruptions: bool = True,
    demand_multiplier: float = 1.0,
    forced_disrupted_route_id: int | None = None,
) -> dict:
    operating_minutes = TIME_WINDOW_MINUTES.get(time_window, 180)

    routes = (
        db.query(Route)
        .options(joinedload(Route.buses), joinedload(Route.disruptions))
        .order_by(Route.id.asc())
        .all()
    )

    graph = build_route_graph(db)
    network_stats = analyze_network_connectivity(graph)

    model = cp_model.CpModel()
    route_vars: list[dict] = []

    for r in routes:
        forecast = predict_demand(
            db,
            ForecastRequest(route_id=r.id, date=target_date, time_window=time_window),
        )
        predicted_demand = max(0, int(round(forecast.predicted_passengers * demand_multiplier)))

        active_disruptions = [d for d in r.disruptions if d.is_active]
        is_disrupted = (
            (bool(active_disruptions) and respect_disruptions)
            or (forced_disrupted_route_id is not None and r.id == forced_disrupted_route_id)
        )
        effective_trip_time = (
            r.travel_time_minutes
            + TURNAROUND_BUFFER_MIN
            + (DISRUPTION_PENALTY_MIN if is_disrupted else 0)
        )
        trips_per_bus = max(1, operating_minutes // effective_trip_time)
        capacity_per_bus = trips_per_bus * bus_capacity

        buses_var = model.NewIntVar(0, max(max_buses_per_route, fleet_size), f"buses_{r.id}")
        served_var = model.NewIntVar(0, predicted_demand, f"served_{r.id}")
        unmet_var = model.NewIntVar(0, predicted_demand, f"unmet_{r.id}")
        overcrowd_var = model.NewIntVar(0, predicted_demand, f"overcrowd_{r.id}")

        route_vars.append(
            {
                "route": r,
                "demand": predicted_demand,
                "trips_per_bus": trips_per_bus,
                "capacity_per_bus": capacity_per_bus,
                "is_disrupted": is_disrupted,
                "baseline_buses": len(r.buses),
                "buses": buses_var,
                "served": served_var,
                "unmet": unmet_var,
                "overcrowd_excess": overcrowd_var,
            }
        )

    warnings = apply_fleet_constraints(
        model=model,
        route_vars=route_vars,
        fleet_size=fleet_size,
        min_buses_per_route=min_buses_per_route,
        max_buses_per_route=max_buses_per_route,
    )
    apply_fleet_objective(model, route_vars)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 5.0
    status_code = solver.Solve(model)
    status_name = solver.StatusName(status_code)

    if status_code not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": status_name,
            "warnings": warnings + ["Solver could not find a feasible allocation."],
            "fleet_size": fleet_size,
            "bus_capacity": bus_capacity,
            "date": str(target_date),
            "time_window": time_window,
            "network_connectivity": network_stats,
            "allocations": [],
        }

    allocations = []
    total_demand = 0
    total_served = 0
    total_unmet = 0
    total_recommended_buses = 0
    total_baseline_buses = 0
    total_baseline_unmet = 0
    total_capacity_offered = 0

    for rv in route_vars:
        r = rv["route"]
        rec_buses = int(solver.Value(rv["buses"]))
        served = int(solver.Value(rv["served"]))
        unmet = int(solver.Value(rv["unmet"]))
        est_trips = rec_buses * rv["trips_per_bus"]
        cap_offered = rec_buses * rv["capacity_per_bus"]
        util_pct = round(min(100.0, (served / cap_offered) * 100.0), 1) if cap_offered > 0 else 0.0

        base_buses = rv["baseline_buses"]
        base_trips = base_buses * rv["trips_per_bus"]
        base_cap = base_buses * rv["capacity_per_bus"]
        base_unmet = max(0, rv["demand"] - base_cap)

        total_demand += rv["demand"]
        total_served += served
        total_unmet += unmet
        total_recommended_buses += rec_buses
        total_baseline_buses += base_buses
        total_baseline_unmet += base_unmet
        total_capacity_offered += cap_offered

        allocations.append(
            {
                "route_id": r.id,
                "route_number": r.route_number,
                "corridor": f"{r.source} ↔ {r.destination}",
                "predicted_demand": rv["demand"],
                "baseline_buses": base_buses,
                "recommended_buses": rec_buses,
                "delta_buses": rec_buses - base_buses,
                "estimated_trips": est_trips,
                "capacity_offered": cap_offered,
                "served_demand": served,
                "unmet_demand": unmet,
                "utilization_pct": util_pct,
                "estimated_wait_min": _estimate_wait_minutes(operating_minutes, est_trips),
                "baseline_wait_min": _estimate_wait_minutes(operating_minutes, base_trips),
                "is_disrupted": rv["is_disrupted"],
            }
        )

    fleet_utilization_pct = (
        round((total_recommended_buses / fleet_size) * 100.0, 1)
        if fleet_size > 0
        else 0.0
    )
    capacity_utilization_pct = (
        round((total_served / total_capacity_offered) * 100.0, 1)
        if total_capacity_offered > 0
        else 0.0
    )

    return {
        "status": status_name,
        "solver": "OR-Tools CP-SAT",
        "date": str(target_date),
        "time_window": time_window,
        "fleet_size": fleet_size,
        "allocated_buses_total": total_recommended_buses,
        "bus_capacity": bus_capacity,
        "total_predicted_demand": total_demand,
        "total_served_demand": total_served,
        "total_unmet_demand": total_unmet,
        "fleet_utilization_pct": fleet_utilization_pct,
        "capacity_utilization_pct": capacity_utilization_pct,
        "baseline_comparison": {
            "baseline_buses_total": total_baseline_buses,
            "optimized_buses_total": total_recommended_buses,
            "baseline_unmet_demand": total_baseline_unmet,
            "optimized_unmet_demand": total_unmet,
            "assumptions": (
                f"Operating window = {operating_minutes} min; turnaround buffer = {TURNAROUND_BUFFER_MIN} min/trip; "
                f"disrupted corridor penalty = +{DISRUPTION_PENALTY_MIN} min; "
                "avg wait time = headway / 2 assuming uniform passenger arrivals."
            ),
        },
        "network_connectivity": network_stats,
        "warnings": warnings,
        "allocations": allocations,
    }
