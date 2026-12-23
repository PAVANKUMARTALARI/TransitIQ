from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class BusBase(BaseModel):
    bus_number: str = Field(..., min_length=2, max_length=32, examples=["BUS-101"])
    capacity: int = Field(..., ge=15, le=150, examples=[60])
    status: str = Field(
        default="Available",
        pattern="^(In Service|Available|Maintenance|Out of Service)$",
        examples=["In Service"],
    )
    assigned_route_id: Optional[int] = Field(default=None, examples=[1])


class BusCreate(BusBase):
    pass


class BusUpdate(BaseModel):
    bus_number: Optional[str] = Field(default=None, min_length=2, max_length=32)
    capacity: Optional[int] = Field(default=None, ge=15, le=150)
    status: Optional[str] = Field(
        default=None,
        pattern="^(In Service|Available|Maintenance|Out of Service)$",
    )
    assigned_route_id: Optional[int] = None


class BusOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bus_number: str
    capacity: int
    status: str
    assigned_route_id: Optional[int] = None
    assigned_route_number: Optional[str] = None
    assigned_route_name: Optional[str] = None
