from datetime import date as DateType
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class DemandCreate(BaseModel):
    route_id: int = Field(..., gt=0)
    date: DateType
    time_window: str = Field(..., min_length=3, max_length=32, examples=["08:00-09:00"])
    passenger_count: int = Field(..., ge=0, le=200000)


class DemandOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    route_id: int
    route_number: Optional[str] = None
    date: DateType
    time_window: str
    passenger_count: int


class DemandWindowAggregate(BaseModel):
    time_window: str
    total_passengers: int
    avg_passengers: float


class DemandListResponse(BaseModel):
    total_records: int
    total_passengers: int
    records: List[DemandOut]
    by_time_window: List[DemandWindowAggregate]
