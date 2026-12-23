from datetime import date as DateType
from typing import List, Optional
from pydantic import BaseModel, Field

from app.schemas.optimize import RouteAllocationOut


class SimulateRequest(BaseModel):
    fleet_size: int = Field(default=32, ge=1, le=500)
    bus_capacity: int = Field(default=60, ge=15, le=150)
    demand_multiplier: float = Field(default=1.0, ge=0.5, le=2.5)
    disrupted_route_id: Optional[int] = Field(default=None, gt=0)
    date: DateType = Field(default=DateType(2026, 12, 23))
    time_window: str = Field(
        default="06:00-09:00",
        pattern="^(06:00-09:00|09:00-12:00|12:00-16:00|16:00-20:00)$",
    )


class ScenarioMetricsOut(BaseModel):
    fleet_size: int
    allocated_buses_total: int
    bus_capacity: int
    total_predicted_demand: int
    total_served_demand: int
    total_unmet_demand: int
    fleet_utilization_pct: float
    capacity_utilization_pct: float


class SimulateResponse(BaseModel):
    status: str
    solver: str = "OR-Tools CP-SAT"
    date: str
    time_window: str
    demand_multiplier: float
    disrupted_route_id: Optional[int] = None
    baseline: ScenarioMetricsOut
    simulated: ScenarioMetricsOut
    warnings: List[str]
    route_allocations: List[RouteAllocationOut]
