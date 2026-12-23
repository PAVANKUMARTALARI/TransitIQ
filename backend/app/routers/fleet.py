from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.fleet import BusCreate, BusOut, BusUpdate
from app.services import fleet_service
from app.services.auth_service import require_admin

router = APIRouter(prefix="/fleet", tags=["Fleet"])


@router.get("", response_model=List[BusOut])
def get_fleet(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    route_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    return fleet_service.list_buses(db, status_filter=status_filter, route_id=route_id)


@router.post("", response_model=BusOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_bus(payload: BusCreate, db: Session = Depends(get_db)):
    return fleet_service.create_bus(db, payload)


@router.put("/{bus_id}", response_model=BusOut, dependencies=[Depends(require_admin)])
def update_bus(bus_id: int, payload: BusUpdate, db: Session = Depends(get_db)):
    return fleet_service.update_bus(db, bus_id, payload)


@router.delete("/{bus_id}", status_code=status.HTTP_200_OK, dependencies=[Depends(require_admin)])
def delete_bus(bus_id: int, db: Session = Depends(get_db)):
    return fleet_service.delete_bus(db, bus_id)
