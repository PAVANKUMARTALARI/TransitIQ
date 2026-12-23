from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class StopOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    stop_name: str
    latitude: float
    longitude: float
    stop_order: Optional[int] = None


class DisruptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    route_id: int
    description: str
    severity: str
    is_active: bool


class RouteSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    route_number: str
    source: str
    destination: str
    corridor: str
    distance_km: float
    travel_time_minutes: int
    allocated_buses: int
    stops_count: int
    total_recorded_demand: int
    active_disruptions_count: int
    status: str


class RouteDetailOut(RouteSummaryOut):
    stops: List[StopOut]
    coordinates: List[List[float]]
    disruptions: List[DisruptionOut]
