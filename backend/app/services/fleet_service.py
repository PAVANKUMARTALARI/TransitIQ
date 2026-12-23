from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.bus import Bus
from app.models.route import Route
from app.schemas.fleet import BusCreate, BusOut, BusUpdate


def _to_bus_out(bus: Bus) -> BusOut:
    route = bus.assigned_route
    return BusOut(
        id=bus.id,
        bus_number=bus.bus_number,
        capacity=bus.capacity,
        status=bus.status,
        assigned_route_id=bus.assigned_route_id,
        assigned_route_number=route.route_number if route else None,
        assigned_route_name=f"{route.source} ↔ {route.destination}" if route else None,
    )


def list_buses(db: Session, status_filter: str | None = None, route_id: int | None = None) -> list[BusOut]:
    query = db.query(Bus).options(joinedload(Bus.assigned_route))
    if status_filter:
        query = query.filter(Bus.status == status_filter)
    if route_id is not None:
        query = query.filter(Bus.assigned_route_id == route_id)
    buses = query.order_by(Bus.id.asc()).all()
    return [_to_bus_out(b) for b in buses]


def create_bus(db: Session, payload: BusCreate) -> BusOut:
    cleaned_number = payload.bus_number.strip().upper()
    existing = db.query(Bus).filter(Bus.bus_number == cleaned_number).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Bus number '{cleaned_number}' already exists.",
        )

    if payload.assigned_route_id is not None:
        route = db.query(Route).filter(Route.id == payload.assigned_route_id).first()
        if not route:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Assigned route id {payload.assigned_route_id} not found.",
            )

    bus = Bus(
        bus_number=cleaned_number,
        capacity=payload.capacity,
        status=payload.status,
        assigned_route_id=payload.assigned_route_id,
    )
    db.add(bus)
    db.commit()
    db.refresh(bus)
    return _to_bus_out(bus)


def update_bus(db: Session, bus_id: int, payload: BusUpdate) -> BusOut:
    bus = db.query(Bus).options(joinedload(Bus.assigned_route)).filter(Bus.id == bus_id).first()
    if not bus:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bus id {bus_id} not found.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    if "bus_number" in update_data and update_data["bus_number"] is not None:
        cleaned_number = update_data["bus_number"].strip().upper()
        duplicate = (
            db.query(Bus)
            .filter(Bus.bus_number == cleaned_number, Bus.id != bus_id)
            .first()
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Bus number '{cleaned_number}' already exists.",
            )
        update_data["bus_number"] = cleaned_number

    if "assigned_route_id" in update_data and update_data["assigned_route_id"] is not None:
        route = db.query(Route).filter(Route.id == update_data["assigned_route_id"]).first()
        if not route:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Assigned route id {update_data['assigned_route_id']} not found.",
            )

    for key, value in update_data.items():
        setattr(bus, key, value)

    db.commit()
    db.refresh(bus)
    return _to_bus_out(bus)


def delete_bus(db: Session, bus_id: int) -> dict:
    bus = db.query(Bus).filter(Bus.id == bus_id).first()
    if not bus:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bus id {bus_id} not found.",
        )
    bus_number = bus.bus_number
    db.delete(bus)
    db.commit()
    return {"deleted": True, "id": bus_id, "bus_number": bus_number}
