from typing import List, Optional
from pydantic import BaseModel


class DashboardKpisOut(BaseModel):
    total_fleet: int
    in_service_buses: int
    total_recorded_demand: int
    active_routes: int
    fleet_utilization_pct: float


class DashboardRoutePerformanceOut(BaseModel):
    id: int
    route_number: str
    corridor: str
    allocated_buses: int
    recorded_demand: int
    utilization_pct: float
    status: str


class DashboardAlertOut(BaseModel):
    id: int
    route_id: int
    route_number: str
    severity: str
    description: str
    is_active: bool


class DashboardResponseOut(BaseModel):
    is_sample_dataset: bool = True
    kpis: DashboardKpisOut
    route_performance: List[DashboardRoutePerformanceOut]
    alerts: List[DashboardAlertOut]
