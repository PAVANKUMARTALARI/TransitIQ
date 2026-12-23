import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.optimization import OptimizationResult
from app.optimization.fleet_optimizer import optimize_fleet_allocation
from app.schemas.optimize import OptimizeRequest, OptimizeResponse
from app.services.auth_service import require_admin

router = APIRouter(prefix="/optimize", tags=["Optimization"])


@router.post("", response_model=OptimizeResponse, dependencies=[Depends(require_admin)])
def run_fleet_optimization(payload: OptimizeRequest, db: Session = Depends(get_db)):
    if payload.min_buses_per_route > payload.max_buses_per_route:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="min_buses_per_route cannot exceed max_buses_per_route.",
        )

    result = optimize_fleet_allocation(
        db=db,
        fleet_size=payload.fleet_size,
        bus_capacity=payload.bus_capacity,
        target_date=payload.date,
        time_window=payload.time_window,
        min_buses_per_route=payload.min_buses_per_route,
        max_buses_per_route=payload.max_buses_per_route,
        respect_disruptions=payload.respect_disruptions,
    )

    record = OptimizationResult(
        status=result["status"],
        target_date=result["date"],
        time_window=result["time_window"],
        fleet_size=result["fleet_size"],
        bus_capacity=result["bus_capacity"],
        result_json=json.dumps(result),
    )
    db.add(record)
    db.commit()
    return result


@router.get("/results", response_model=OptimizeResponse)
def get_latest_optimization_result(db: Session = Depends(get_db)):
    latest = (
        db.query(OptimizationResult)
        .order_by(OptimizationResult.id.desc())
        .first()
    )
    if latest is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No optimization run has been executed yet. Call POST /api/optimize first.",
        )
    return json.loads(latest.result_json)
