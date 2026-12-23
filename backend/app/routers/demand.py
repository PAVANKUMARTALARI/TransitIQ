from datetime import date as DateType
from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.demand import DemandCreate, DemandListResponse, DemandOut
from app.services import demand_service
from app.services.auth_service import require_admin

router = APIRouter(prefix="/demand", tags=["Demand"])


@router.get("", response_model=DemandListResponse)
def get_demand(
    route_id: Optional[int] = Query(default=None),
    date_filter: Optional[DateType] = Query(default=None, alias="date"),
    time_window: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    return demand_service.list_demand(
        db,
        route_id=route_id,
        date_filter=date_filter,
        time_window=time_window,
    )


@router.post("", response_model=DemandOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_demand(payload: DemandCreate, db: Session = Depends(get_db)):
    return demand_service.create_demand(db, payload)
