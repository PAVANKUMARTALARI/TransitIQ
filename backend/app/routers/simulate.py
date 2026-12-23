from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.bus import Bus
from app.models.route import Route
from app.optimization.fleet_optimizer import optimize_fleet_allocation
from app.schemas.simulate import ScenarioMetricsOut, SimulateRequest, SimulateResponse
from app.services.auth_service import require_admin

router = APIRouter(prefix="/simulate", tags=["Simulation"])


@router.post("", response_model=SimulateResponse, dependencies=[Depends(require_admin)])
def run_scenario_simulation(payload: SimulateRequest, db: Session = Depends(get_db)):
    if payload.disrupted_route_id is not None:
        route = db.query(Route).filter(Route.id == payload.disrupted_route_id).first()
        if not route:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Disrupted route id {payload.disrupted_route_id} not found.",
            )

    baseline_fleet = max(1, db.query(Bus).count())
    baseline_res = optimize_fleet_allocation(
        db=db,
        fleet_size=baseline_fleet,
        bus_capacity=60,
        target_date=payload.date,
        time_window=payload.time_window,
        min_buses_per_route=1,
        max_buses_per_route=30,
        respect_disruptions=True,
        demand_multiplier=1.0,
        forced_disrupted_route_id=None,
    )

    sim_res = optimize_fleet_allocation(
        db=db,
        fleet_size=payload.fleet_size,
        bus_capacity=payload.bus_capacity,
        target_date=payload.date,
        time_window=payload.time_window,
        min_buses_per_route=1,
        max_buses_per_route=max(30, payload.fleet_size),
        respect_disruptions=True,
        demand_multiplier=payload.demand_multiplier,
        forced_disrupted_route_id=payload.disrupted_route_id,
    )

    return SimulateResponse(
        status=sim_res["status"],
        date=sim_res["date"],
        time_window=sim_res["time_window"],
        demand_multiplier=payload.demand_multiplier,
        disrupted_route_id=payload.disrupted_route_id,
        baseline=ScenarioMetricsOut(
            fleet_size=baseline_res["fleet_size"],
            allocated_buses_total=baseline_res["allocated_buses_total"],
            bus_capacity=baseline_res["bus_capacity"],
            total_predicted_demand=baseline_res["total_predicted_demand"],
            total_served_demand=baseline_res["total_served_demand"],
            total_unmet_demand=baseline_res["total_unmet_demand"],
            fleet_utilization_pct=baseline_res["fleet_utilization_pct"],
            capacity_utilization_pct=baseline_res["capacity_utilization_pct"],
        ),
        simulated=ScenarioMetricsOut(
            fleet_size=sim_res["fleet_size"],
            allocated_buses_total=sim_res["allocated_buses_total"],
            bus_capacity=sim_res["bus_capacity"],
            total_predicted_demand=sim_res["total_predicted_demand"],
            total_served_demand=sim_res["total_served_demand"],
            total_unmet_demand=sim_res["total_unmet_demand"],
            fleet_utilization_pct=sim_res["fleet_utilization_pct"],
            capacity_utilization_pct=sim_res["capacity_utilization_pct"],
        ),
        warnings=sim_res["warnings"],
        route_allocations=sim_res["allocations"],
    )
