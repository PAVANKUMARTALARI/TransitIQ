from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.forecast import (
    ForecastEvaluationResponse,
    ForecastHistoryResponse,
    ForecastRequest,
    ForecastResponse,
)
from app.services import forecast_service

router = APIRouter(prefix="/forecast", tags=["Forecasting"])


@router.post("", response_model=ForecastResponse)
def predict_passenger_demand(payload: ForecastRequest, db: Session = Depends(get_db)):
    return forecast_service.predict_demand(db, payload)


@router.get("/evaluation", response_model=ForecastEvaluationResponse)
def read_forecast_evaluation(db: Session = Depends(get_db)):
    return forecast_service.get_evaluation_metrics(db)


@router.get("/history", response_model=ForecastHistoryResponse)
def read_forecast_history(
    route_id: Optional[int] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    return forecast_service.get_forecast_history(db, route_id=route_id, limit=limit)
