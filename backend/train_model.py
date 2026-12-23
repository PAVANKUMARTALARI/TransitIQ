"""
Standalone script to train and evaluate the TransitIQ RandomForestRegressor
demand forecasting model on SQLite passenger_demand records and persist it
with Joblib to backend/artifacts/demand_model.joblib.
"""

from app.database import SessionLocal, init_db
from app.services.forecast_service import MODEL_PATH, train_and_save_model


if __name__ == "__main__":
    init_db()
    with SessionLocal() as db:
        artifact = train_and_save_model(db)
        ev = artifact["evaluation"]
        print("Model trained & saved to:", MODEL_PATH)
        print(
            f"Records -> total: {ev['total_records']}, "
            f"train: {ev['train_records']}, test: {ev['test_records']}"
        )
        print(f"Metrics -> MAE: {ev['mae']}, RMSE: {ev['rmse']}, MAPE: {ev['mape']}%")
