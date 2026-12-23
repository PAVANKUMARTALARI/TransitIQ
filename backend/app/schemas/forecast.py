from datetime import date as DateType
from typing import List, Optional
from pydantic import BaseModel, Field


class ForecastRequest(BaseModel):
    route_id: int = Field(..., gt=0, examples=[1])
    date: DateType = Field(..., examples=["2026-12-23"])
    time_window: str = Field(..., min_length=3, max_length=32, examples=["06:00-09:00"])


class ForecastResponse(BaseModel):
    route_id: int
    route_number: str
    date: DateType
    time_window: str
    predicted_passengers: int
    model_name: str
    status: str
    data_source_note: str


class EvaluationPoint(BaseModel):
    date: str
    route_id: int
    route_number: str
    time_window: str
    actual_passengers: int
    predicted_passengers: int


class RouteEvaluationOut(BaseModel):
    route_id: int
    route_number: str
    mae: float
    rmse: float
    mape: Optional[float]
    test_samples: int


class ForecastEvaluationResponse(BaseModel):
    model_name: str
    dataset_note: str
    total_records: int
    train_records: int
    test_records: int
    features: List[str]
    mae: float
    rmse: float
    mape: Optional[float]
    actual_vs_predicted: List[EvaluationPoint]
    route_breakdown: List[RouteEvaluationOut]


class ForecastHistoryPoint(BaseModel):
    id: int
    route_id: int
    route_number: str
    date: DateType
    time_window: str
    passenger_count: int
    data_type: str = "synthetic_historical"


class ForecastHistoryResponse(BaseModel):
    data_type: str = "synthetic_historical"
    total_records: int
    records: List[ForecastHistoryPoint]
