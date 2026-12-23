from datetime import date as DateType
import pandas as pd
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.demand import PassengerDemand
from app.models.route import Route
from app.schemas.demand import DemandCreate, DemandListResponse, DemandOut, DemandWindowAggregate


def list_demand(
    db: Session,
    route_id: int | None = None,
    date_filter: DateType | None = None,
    time_window: str | None = None,
) -> DemandListResponse:
    query = db.query(PassengerDemand).options(joinedload(PassengerDemand.route))
    if route_id is not None:
        query = query.filter(PassengerDemand.route_id == route_id)
    if date_filter is not None:
        query = query.filter(PassengerDemand.date == date_filter)
    if time_window:
        query = query.filter(PassengerDemand.time_window == time_window)

    rows = query.order_by(PassengerDemand.date.desc(), PassengerDemand.time_window.asc()).all()

    records = [
        DemandOut(
            id=r.id,
            route_id=r.route_id,
            route_number=r.route.route_number if r.route else None,
            date=r.date,
            time_window=r.time_window,
            passenger_count=r.passenger_count,
        )
        for r in rows
    ]

    if not records:
        return DemandListResponse(
            total_records=0,
            total_passengers=0,
            records=[],
            by_time_window=[],
        )

    df = pd.DataFrame(
        [
            {"time_window": r.time_window, "passenger_count": r.passenger_count}
            for r in records
        ]
    )
    grouped = (
        df.groupby("time_window", as_index=False)["passenger_count"]
        .agg(total_passengers="sum", avg_passengers="mean")
        .sort_values("time_window")
    )

    by_time_window = [
        DemandWindowAggregate(
            time_window=row["time_window"],
            total_passengers=int(row["total_passengers"]),
            avg_passengers=round(float(row["avg_passengers"]), 1),
        )
        for _, row in grouped.iterrows()
    ]

    return DemandListResponse(
        total_records=len(records),
        total_passengers=int(df["passenger_count"].sum()),
        records=records,
        by_time_window=by_time_window,
    )


def create_demand(db: Session, payload: DemandCreate) -> DemandOut:
    route = db.query(Route).filter(Route.id == payload.route_id).first()
    if not route:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Route id {payload.route_id} not found.",
        )

    record = PassengerDemand(
        route_id=payload.route_id,
        date=payload.date,
        time_window=payload.time_window.strip(),
        passenger_count=payload.passenger_count,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return DemandOut(
        id=record.id,
        route_id=record.route_id,
        route_number=route.route_number,
        date=record.date,
        time_window=record.time_window,
        passenger_count=record.passenger_count,
    )
