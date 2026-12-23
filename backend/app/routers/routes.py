from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.route import RouteDetailOut, RouteSummaryOut
from app.services import route_service

router = APIRouter(prefix="/routes", tags=["Routes"])


@router.get("", response_model=List[RouteSummaryOut])
def get_routes(db: Session = Depends(get_db)):
    return route_service.list_routes(db)


@router.get("/{route_id}", response_model=RouteDetailOut)
def get_route_by_id(route_id: int, db: Session = Depends(get_db)):
    return route_service.get_route_detail(db, route_id)
