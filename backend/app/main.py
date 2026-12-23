import os
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import auth, dashboard, demand, fleet, forecast, optimize, routes, simulate
from app.services.auth_service import get_current_user, load_jwt_secret


def get_allowed_origins() -> list[str]:
    raw = os.getenv("TRANSITIQ_CORS_ORIGINS", "").strip()
    if raw:
        origins = [o.strip() for o in raw.split(",") if o.strip() and o.strip() != "*"]
        if origins:
            return origins
    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_jwt_secret()
    init_db()
    yield


app = FastAPI(
    title="TransitIQ Backend API",
    description="AI-Powered Public Transport Demand Forecasting and Dynamic Fleet Allocation Optimizer — Core Data & Operations API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "transitiq-backend",
        "database": "sqlite",
    }


protected = [Depends(get_current_user)]

app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api", dependencies=protected)
app.include_router(fleet.router, prefix="/api", dependencies=protected)
app.include_router(routes.router, prefix="/api", dependencies=protected)
app.include_router(demand.router, prefix="/api", dependencies=protected)
app.include_router(forecast.router, prefix="/api", dependencies=protected)
app.include_router(optimize.router, prefix="/api", dependencies=protected)
app.include_router(simulate.router, prefix="/api", dependencies=protected)
