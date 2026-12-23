from datetime import date as DateType, timedelta
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import HTTPException, status
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import Pipeline
from sqlalchemy.orm import Session, joinedload

from app.models.demand import PassengerDemand
from app.models.route import Route
from app.schemas.forecast import (
    EvaluationPoint,
    ForecastEvaluationResponse,
    ForecastHistoryPoint,
    ForecastHistoryResponse,
    ForecastRequest,
    ForecastResponse,
    RouteEvaluationOut,
)

ARTIFACTS_DIR = Path(__file__).resolve().parent.parent.parent / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "demand_model.joblib"

TIME_WINDOW_ORDER = {
    "06:00-09:00": 0,
    "09:00-12:00": 1,
    "12:00-16:00": 2,
    "16:00-20:00": 3,
}

FEATURE_COLUMNS = [
    "route_id",
    "day_of_week",
    "month",
    "time_window_idx",
    "prev_window_demand",
    "prev_day_demand",
    "hist_route_window_mean",
]

MODEL_NAME = "RandomForestRegressor (scikit-learn)"


def _safe_mape(y_true: np.ndarray, y_pred: np.ndarray) -> Optional[float]:
    mask = y_true > 0
    if not np.any(mask):
        return None
    return round(float(np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100.0), 2)


def _load_demand_dataframe(db: Session) -> pd.DataFrame:
    rows = (
        db.query(PassengerDemand)
        .options(joinedload(PassengerDemand.route))
        .order_by(PassengerDemand.date.asc(), PassengerDemand.route_id.asc())
        .all()
    )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No passenger_demand records found in database. Run seed.py first.",
        )

    df = pd.DataFrame(
        [
            {
                "id": r.id,
                "route_id": r.route_id,
                "route_number": r.route.route_number if r.route else str(r.route_id),
                "date": pd.to_datetime(r.date),
                "time_window": r.time_window,
                "time_window_idx": TIME_WINDOW_ORDER.get(r.time_window, -1),
                "passenger_count": r.passenger_count,
            }
            for r in rows
        ]
    )
    df = df.sort_values(["route_id", "date", "time_window_idx"]).reset_index(drop=True)
    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month
    df["prev_window_demand"] = df.groupby("route_id")["passenger_count"].shift(1)
    df["prev_day_demand"] = df.groupby(["route_id", "time_window"])["passenger_count"].shift(1)
    return df


def train_and_save_model(db: Session) -> dict:
    df = _load_demand_dataframe(db)

    unique_dates = sorted(df["date"].unique())
    if len(unique_dates) < 5:
        raise ValueError("At least 5 distinct dates are required for chronological train/test split.")

    split_idx = max(1, int(len(unique_dates) * 0.8))
    cutoff_date = unique_dates[split_idx]

    train_df = df[df["date"] < cutoff_date].copy()
    test_df = df[df["date"] >= cutoff_date].copy()

    # Compute historical route+window mean strictly on training data to prevent leakage
    route_window_means = (
        train_df.groupby(["route_id", "time_window"])["passenger_count"]
        .mean()
        .to_dict()
    )
    global_mean = float(train_df["passenger_count"].mean())

    for subset in (train_df, test_df):
        subset["hist_route_window_mean"] = subset.apply(
            lambda row: route_window_means.get((row["route_id"], row["time_window"]), global_mean),
            axis=1,
        )

    X_train = train_df[FEATURE_COLUMNS]
    y_train = train_df["passenger_count"].to_numpy(dtype=float)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df["passenger_count"].to_numpy(dtype=float)

    pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=150,
                    max_depth=12,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    mae = round(float(mean_absolute_error(y_test, y_pred)), 2)
    rmse = round(float(root_mean_squared_error(y_test, y_pred)), 2)
    mape = _safe_mape(y_test, y_pred)

    test_df = test_df.copy()
    test_df["predicted_passengers"] = np.round(y_pred).astype(int)

    route_breakdown = []
    for r_id, group in test_df.groupby("route_id"):
        yt = group["passenger_count"].to_numpy(dtype=float)
        yp = group["predicted_passengers"].to_numpy(dtype=float)
        route_breakdown.append(
            {
                "route_id": int(r_id),
                "route_number": str(group["route_number"].iloc[0]),
                "mae": round(float(mean_absolute_error(yt, yp)), 2),
                "rmse": round(float(root_mean_squared_error(yt, yp)), 2),
                "mape": _safe_mape(yt, yp),
                "test_samples": int(len(group)),
            }
        )

    actual_vs_predicted = [
        {
            "date": row["date"].strftime("%Y-%m-%d"),
            "route_id": int(row["route_id"]),
            "route_number": str(row["route_number"]),
            "time_window": str(row["time_window"]),
            "actual_passengers": int(row["passenger_count"]),
            "predicted_passengers": int(row["predicted_passengers"]),
        }
        for _, row in test_df.sort_values(["date", "time_window_idx", "route_id"]).tail(32).iterrows()
    ]

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    artifact = {
        "pipeline": pipeline,
        "model_name": MODEL_NAME,
        "feature_columns": FEATURE_COLUMNS,
        "time_window_order": TIME_WINDOW_ORDER,
        "route_window_means": route_window_means,
        "global_mean": global_mean,
        "evaluation": {
            "model_name": MODEL_NAME,
            "dataset_note": "Trained & evaluated on synthetic historical passenger_demand records in SQLite (chronological 80/20 split).",
            "total_records": int(len(df)),
            "train_records": int(len(train_df)),
            "test_records": int(len(test_df)),
            "features": FEATURE_COLUMNS,
            "mae": mae,
            "rmse": rmse,
            "mape": mape,
            "actual_vs_predicted": actual_vs_predicted,
            "route_breakdown": route_breakdown,
        },
    }
    joblib.dump(artifact, MODEL_PATH)
    return artifact


def _get_or_train_artifact(db: Session) -> dict:
    if MODEL_PATH.exists():
        return joblib.load(MODEL_PATH)
    return train_and_save_model(db)


def predict_demand(db: Session, payload: ForecastRequest) -> ForecastResponse:
    route = db.query(Route).filter(Route.id == payload.route_id).first()
    if not route:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Route id {payload.route_id} not found.",
        )

    if payload.time_window not in TIME_WINDOW_ORDER:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid time_window '{payload.time_window}'. Valid options: {list(TIME_WINDOW_ORDER.keys())}",
        )

    artifact = _get_or_train_artifact(db)
    pipeline = artifact["pipeline"]
    route_window_means = artifact["route_window_means"]
    global_mean = artifact["global_mean"]

    # Gather historical records strictly before or on target date (no future leakage)
    prev_day = payload.date - timedelta(days=1)
    prev_day_rec = (
        db.query(PassengerDemand)
        .filter(
            PassengerDemand.route_id == payload.route_id,
            PassengerDemand.date == prev_day,
            PassengerDemand.time_window == payload.time_window,
        )
        .first()
    )

    # Previous time window on same date, or last known record before target date
    target_idx = TIME_WINDOW_ORDER[payload.time_window]
    same_day_records = (
        db.query(PassengerDemand)
        .filter(
            PassengerDemand.route_id == payload.route_id,
            PassengerDemand.date == payload.date,
        )
        .all()
    )
    prev_window_demand = np.nan
    for rec in same_day_records:
        if TIME_WINDOW_ORDER.get(rec.time_window, 99) == target_idx - 1:
            prev_window_demand = float(rec.passenger_count)
            break

    if np.isnan(prev_window_demand):
        latest_prior = (
            db.query(PassengerDemand)
            .filter(
                PassengerDemand.route_id == payload.route_id,
                PassengerDemand.date < payload.date,
            )
            .order_by(PassengerDemand.date.desc(), PassengerDemand.id.desc())
            .first()
        )
        if latest_prior:
            prev_window_demand = float(latest_prior.passenger_count)

    prev_day_demand = float(prev_day_rec.passenger_count) if prev_day_rec else np.nan
    hist_mean = route_window_means.get((payload.route_id, payload.time_window), global_mean)

    features_df = pd.DataFrame(
        [
            {
                "route_id": payload.route_id,
                "day_of_week": payload.date.weekday(),
                "month": payload.date.month,
                "time_window_idx": target_idx,
                "prev_window_demand": prev_window_demand,
                "prev_day_demand": prev_day_demand,
                "hist_route_window_mean": hist_mean,
            }
        ]
    )

    pred_value = max(0, int(round(float(pipeline.predict(features_df)[0]))))

    return ForecastResponse(
        route_id=payload.route_id,
        route_number=route.route_number,
        date=payload.date,
        time_window=payload.time_window,
        predicted_passengers=pred_value,
        model_name=artifact["model_name"],
        status="predicted",
        data_source_note="Prediction generated by RandomForestRegressor trained on synthetic historical SQLite demand data.",
    )


def get_evaluation_metrics(db: Session) -> ForecastEvaluationResponse:
    artifact = _get_or_train_artifact(db)
    ev = artifact["evaluation"]
    return ForecastEvaluationResponse(
        model_name=ev["model_name"],
        dataset_note=ev["dataset_note"],
        total_records=ev["total_records"],
        train_records=ev["train_records"],
        test_records=ev["test_records"],
        features=ev["features"],
        mae=ev["mae"],
        rmse=ev["rmse"],
        mape=ev["mape"],
        actual_vs_predicted=[EvaluationPoint(**p) for p in ev["actual_vs_predicted"]],
        route_breakdown=[RouteEvaluationOut(**r) for r in ev["route_breakdown"]],
    )


def get_forecast_history(
    db: Session,
    route_id: Optional[int] = None,
    limit: int = 100,
) -> ForecastHistoryResponse:
    query = db.query(PassengerDemand).options(joinedload(PassengerDemand.route))
    if route_id is not None:
        query = query.filter(PassengerDemand.route_id == route_id)
    rows = (
        query.order_by(PassengerDemand.date.desc(), PassengerDemand.time_window.asc())
        .limit(limit)
        .all()
    )
    records = [
        ForecastHistoryPoint(
            id=r.id,
            route_id=r.route_id,
            route_number=r.route.route_number if r.route else str(r.route_id),
            date=r.date,
            time_window=r.time_window,
            passenger_count=r.passenger_count,
            data_type="synthetic_historical",
        )
        for r in rows
    ]
    return ForecastHistoryResponse(
        data_type="synthetic_historical",
        total_records=len(records),
        records=records,
    )
