"""
TransitIQ — Idempotent Database Seed Script
------------------------------------------------------------
Inserts clearly labelled illustrative sample data:
  - 8 routes
  - 16 buses
  - Stops and route_stops
  - Historical passenger demand across multiple dates & time windows
  - Illustrative disruptions

Safe to run multiple times without duplicating records.
"""

from datetime import date, timedelta
import numpy as np
from sqlalchemy.orm import Session

from app.database import SessionLocal, init_db
from app.models import Bus, Disruption, PassengerDemand, Route, RouteStop, Stop

SAMPLE_ROUTES = [
    {"route_number": "R-101", "source": "Downtown", "destination": "North Terminal", "distance_km": 18.4, "travel_time_minutes": 42},
    {"route_number": "R-102", "source": "Central Hub", "destination": "East Tech Park", "distance_km": 22.1, "travel_time_minutes": 54},
    {"route_number": "R-103", "source": "Science Campus", "destination": "South Commons", "distance_km": 13.6, "travel_time_minutes": 35},
    {"route_number": "R-104", "source": "East Tech Park", "destination": "Aero Terminal", "distance_km": 31.5, "travel_time_minutes": 62},
    {"route_number": "R-105", "source": "Westgate", "destination": "South Commons", "distance_km": 19.2, "travel_time_minutes": 48},
    {"route_number": "R-106", "source": "Westgate", "destination": "Eastbridge", "distance_km": 15.8, "travel_time_minutes": 39},
    {"route_number": "R-107", "source": "Old Market", "destination": "Arts Quarter", "distance_km": 9.4, "travel_time_minutes": 26},
    {"route_number": "R-108", "source": "North Terminal", "destination": "Aero Corridor", "distance_km": 17.9, "travel_time_minutes": 44},
]

SAMPLE_BUSES = [
    {"bus_number": "BUS-101", "capacity": 60, "status": "In Service", "route_number": "R-101"},
    {"bus_number": "BUS-102", "capacity": 60, "status": "In Service", "route_number": "R-101"},
    {"bus_number": "BUS-103", "capacity": 75, "status": "In Service", "route_number": "R-102"},
    {"bus_number": "BUS-104", "capacity": 75, "status": "In Service", "route_number": "R-102"},
    {"bus_number": "BUS-105", "capacity": 55, "status": "Available", "route_number": None},
    {"bus_number": "BUS-106", "capacity": 55, "status": "In Service", "route_number": "R-103"},
    {"bus_number": "BUS-107", "capacity": 50, "status": "Maintenance", "route_number": "R-106"},
    {"bus_number": "BUS-108", "capacity": 60, "status": "In Service", "route_number": "R-104"},
    {"bus_number": "BUS-109", "capacity": 60, "status": "In Service", "route_number": "R-104"},
    {"bus_number": "BUS-110", "capacity": 50, "status": "In Service", "route_number": "R-105"},
    {"bus_number": "BUS-111", "capacity": 55, "status": "Available", "route_number": None},
    {"bus_number": "BUS-112", "capacity": 75, "status": "In Service", "route_number": "R-102"},
    {"bus_number": "BUS-113", "capacity": 45, "status": "In Service", "route_number": "R-107"},
    {"bus_number": "BUS-114", "capacity": 60, "status": "In Service", "route_number": "R-106"},
    {"bus_number": "BUS-115", "capacity": 60, "status": "Out of Service", "route_number": "R-108"},
    {"bus_number": "BUS-116", "capacity": 60, "status": "In Service", "route_number": "R-108"},
]

SAMPLE_STOPS = [
    {"stop_name": "Central Hub", "latitude": 12.9716, "longitude": 77.5946},
    {"stop_name": "Civic Plaza", "latitude": 12.9822, "longitude": 77.5988},
    {"stop_name": "North Terminal", "latitude": 13.0352, "longitude": 77.5971},
    {"stop_name": "Eastbridge", "latitude": 12.9689, "longitude": 77.6382},
    {"stop_name": "East Tech Park", "latitude": 12.9812, "longitude": 77.7072},
    {"stop_name": "Library Square", "latitude": 12.9572, "longitude": 77.5882},
    {"stop_name": "Science Campus", "latitude": 12.9412, "longitude": 77.5818},
    {"stop_name": "South Commons", "latitude": 12.9315, "longitude": 77.5924},
    {"stop_name": "Northbridge Mall", "latitude": 13.0282, "longitude": 77.6695},
    {"stop_name": "Aero Terminal", "latitude": 13.0714, "longitude": 77.6418},
    {"stop_name": "Westgate Depot", "latitude": 12.9718, "longitude": 77.5412},
    {"stop_name": "Harbor Crossing", "latitude": 12.9742, "longitude": 77.5624},
    {"stop_name": "Old Market", "latitude": 12.9642, "longitude": 77.5718},
    {"stop_name": "Arts Quarter", "latitude": 12.9554, "longitude": 77.6062},
]

ROUTE_STOP_MAPPING = {
    "R-101": ["Central Hub", "Civic Plaza", "North Terminal"],
    "R-102": ["Central Hub", "Eastbridge", "East Tech Park"],
    "R-103": ["Central Hub", "Library Square", "Science Campus", "South Commons"],
    "R-104": ["East Tech Park", "Northbridge Mall", "Aero Terminal"],
    "R-105": ["Westgate Depot", "South Commons"],
    "R-106": ["Westgate Depot", "Harbor Crossing", "Central Hub", "Eastbridge"],
    "R-107": ["Old Market", "Library Square", "Arts Quarter"],
    "R-108": ["North Terminal", "Northbridge Mall"],
}

SAMPLE_DISRUPTIONS = [
    {
        "route_number": "R-102",
        "description": "Sample roadwork lane reduction near Eastbridge (+9 min est.)",
        "severity": "medium",
        "is_active": True,
    },
    {
        "route_number": "R-106",
        "description": "Sample signal maintenance at Harbor Crossing (short detour active)",
        "severity": "high",
        "is_active": True,
    },
]

# Clearly labelled synthetic historical dates: 60 days ending 2026-12-22
DEMAND_END_DATE = date(2026, 12, 22)
DEMAND_DATES = [DEMAND_END_DATE - timedelta(days=offset) for offset in range(59, -1, -1)]

TIME_WINDOWS = [
    ("06:00-09:00", 1.25),
    ("09:00-12:00", 0.90),
    ("12:00-16:00", 0.85),
    ("16:00-20:00", 1.35),
]

ROUTE_BASE_DEMAND = {
    "R-101": 1850,
    "R-102": 2200,
    "R-103": 1240,
    "R-104": 980,
    "R-105": 890,
    "R-106": 1350,
    "R-107": 640,
    "R-108": 1020,
}


def seed_database(db: Session) -> dict:
    route_map: dict[str, Route] = {}
    for r_data in SAMPLE_ROUTES:
        route = db.query(Route).filter(Route.route_number == r_data["route_number"]).first()
        if not route:
            route = Route(**r_data)
            db.add(route)
            db.flush()
        route_map[route.route_number] = route

    stop_map: dict[str, Stop] = {}
    for s_data in SAMPLE_STOPS:
        stop = db.query(Stop).filter(Stop.stop_name == s_data["stop_name"]).first()
        if not stop:
            stop = Stop(**s_data)
            db.add(stop)
            db.flush()
        stop_map[stop.stop_name] = stop

    for route_number, stop_names in ROUTE_STOP_MAPPING.items():
        route = route_map[route_number]
        for idx, stop_name in enumerate(stop_names, start=1):
            stop = stop_map[stop_name]
            exists = (
                db.query(RouteStop)
                .filter(RouteStop.route_id == route.id, RouteStop.stop_order == idx)
                .first()
            )
            if not exists:
                db.add(RouteStop(route_id=route.id, stop_id=stop.id, stop_order=idx))

    for b_data in SAMPLE_BUSES:
        existing_bus = db.query(Bus).filter(Bus.bus_number == b_data["bus_number"]).first()
        if not existing_bus:
            assigned_id = (
                route_map[b_data["route_number"]].id if b_data["route_number"] else None
            )
            db.add(
                Bus(
                    bus_number=b_data["bus_number"],
                    capacity=b_data["capacity"],
                    status=b_data["status"],
                    assigned_route_id=assigned_id,
                )
            )

    for d_data in SAMPLE_DISRUPTIONS:
        route = route_map[d_data["route_number"]]
        exists = (
            db.query(Disruption)
            .filter(
                Disruption.route_id == route.id,
                Disruption.description == d_data["description"],
            )
            .first()
        )
        if not exists:
            db.add(
                Disruption(
                    route_id=route.id,
                    description=d_data["description"],
                    severity=d_data["severity"],
                    is_active=d_data["is_active"],
                )
            )

    rng = np.random.default_rng(seed=42)
    existing_demand_keys = {
        (r_id, d, tw)
        for (r_id, d, tw) in db.query(
            PassengerDemand.route_id,
            PassengerDemand.date,
            PassengerDemand.time_window,
        ).all()
    }

    for day_idx, demand_date in enumerate(DEMAND_DATES):
        # Realistic weekday vs weekend + gentle trend + controlled noise
        is_weekend = demand_date.weekday() >= 5
        weekday_factor = 0.74 if is_weekend else 1.04
        trend_factor = 1.0 + (day_idx / 60.0) * 0.06
        for route_number, base in ROUTE_BASE_DEMAND.items():
            route = route_map[route_number]
            for window_label, window_mult in TIME_WINDOWS:
                key = (route.id, demand_date, window_label)
                if key not in existing_demand_keys:
                    noise = float(rng.normal(1.0, 0.045))
                    count = max(50, int(round(base * window_mult * weekday_factor * trend_factor * noise)))
                    db.add(
                        PassengerDemand(
                            route_id=route.id,
                            date=demand_date,
                            time_window=window_label,
                            passenger_count=count,
                        )
                    )
                    existing_demand_keys.add(key)

    db.commit()
    return {
        "routes": db.query(Route).count(),
        "buses": db.query(Bus).count(),
        "stops": db.query(Stop).count(),
        "route_stops": db.query(RouteStop).count(),
        "disruptions": db.query(Disruption).count(),
        "passenger_demand": db.query(PassengerDemand).count(),
    }


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        counts = seed_database(session)
        print("TransitIQ database seeded successfully:", counts)
