from datetime import date as DateType
from typing import List, Optional
from pydantic import BaseModel, Field


class OptimizeRequest(BaseModel):
    fleet_size: int = Field(default=32, ge=1, le=500, examples=[32])
    bus_capacity: int = Field(default=60, ge=15, le=150, examples=[60])
    date: DateType = Field(default=DateType(2026, 12, 23), examples=["2026-12-23"])
    time_window: str = Field(
        default="06:00-09:00",
        pattern="^(06:00-09:00|09:00-12:00|12:00-16:00|16:00-20:00)$",
        examples=["06:00-09:00"],
    )
    min_buses_per_route: int = Field(default=1, ge=0, le=50)
    max_buses_per_route: int = Field(default=30, ge=1, le=200)
    respect_disruptions: bool = True


class RouteAllocationOut(BaseModel):
    route_id: int
    route_number: str
    corridor: str
    predicted_demand: int
    baseline_buses: int
    recommended_buses: int
    delta_buses: int
    estimated_trips: int
    capacity_offered: int
    served_demand: int
    unmet_demand: int
    utilization_pct: float
    estimated_wait_min: float
    baseline_wait_min: float
    is_disrupted: bool


class BaselineComparisonOut(BaseModel):
    baseline_buses_total: int
    optimized_buses_total: int
    baseline_unmet_demand: int
    optimized_unmet_demand: int
    assumptions: str


class NetworkConnectivityOut(BaseModel):
    num_stops: int
    num_connections: int
    is_connected: bool
    connected_components: int
    isolated_stops: List[str]


class OptimizeResponse(BaseModel):
    status: str
    solver: str = "OR-Tools CP-SAT"
    date: str
    time_window: str
    fleet_size: int
    allocated_buses_total: int = 0
    bus_capacity: int
    total_predicted_demand: int = 0
    total_served_demand: int = 0
    total_unmet_demand: int = 0
    fleet_utilization_pct: float = 0.0
    capacity_utilization_pct: float = 0.0
    baseline_comparison: Optional[BaselineComparisonOut] = None
    network_connectivity: NetworkConnectivityOut
    warnings: List[str]
    allocations: List[RouteAllocationOut]
