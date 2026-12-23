import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from seed import seed_database


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_transitiq.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def _fk_on(dbapi_conn, _):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)
        # Run seed a second time to verify idempotency
        counts = seed_database(db)
        assert counts["routes"] == 8
        assert counts["buses"] == 16

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        reg = test_client.post(
            "/api/auth/register",
            json={
                "full_name": "Pytest Admin",
                "email": "pytest-admin@transitiq.io",
                "password": "AdminPassword123!",
                "confirm_password": "AdminPassword123!",
            },
        )
        assert reg.status_code == 201
        assert reg.json()["user"]["role"] == "USER"
        # Promote test fixture user to ADMIN in isolated test DB
        from app.models.user import User
        with TestingSessionLocal() as db:
            u = db.query(User).filter(User.email == "pytest-admin@transitiq.io").first()
            u.role = "ADMIN"
            db.commit()
        login_res = test_client.post(
            "/api/auth/login",
            json={"email": "pytest-admin@transitiq.io", "password": "AdminPassword123!"},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        test_client.headers.update({"Authorization": f"Bearer {token}"})
        yield test_client
    app.dependency_overrides.clear()


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_dashboard(client):
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    data = res.json()
    assert data["kpis"]["total_fleet"] == 16
    assert data["kpis"]["active_routes"] == 8
    assert len(data["route_performance"]) == 8
    assert len(data["alerts"]) >= 2


def test_fleet_crud(client):
    res = client.get("/api/fleet")
    assert res.status_code == 200
    assert len(res.json()) == 16

    # Create
    create_res = client.post(
        "/api/fleet",
        json={
            "bus_number": "BUS-999",
            "capacity": 65,
            "status": "Available",
            "assigned_route_id": 1,
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["bus_number"] == "BUS-999"
    assert created["assigned_route_number"] == "R-101"

    # Duplicate bus_number rejected
    dup_res = client.post(
        "/api/fleet",
        json={"bus_number": "BUS-999", "capacity": 60, "status": "Available"},
    )
    assert dup_res.status_code == 409

    # Update
    upd_res = client.put(
        f"/api/fleet/{created['id']}",
        json={"status": "In Service", "capacity": 70},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["status"] == "In Service"
    assert upd_res.json()["capacity"] == 70

    # Delete
    del_res = client.delete(f"/api/fleet/{created['id']}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True


def test_routes_and_detail(client):
    res = client.get("/api/routes")
    assert res.status_code == 200
    routes = res.json()
    assert len(routes) == 8

    detail_res = client.get(f"/api/routes/{routes[0]['id']}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail["stops"]) >= 2
    assert len(detail["coordinates"]) == len(detail["stops"])

    missing_res = client.get("/api/routes/99999")
    assert missing_res.status_code == 404


def test_demand_get_and_post(client):
    res = client.get("/api/demand?route_id=1")
    assert res.status_code == 200
    payload = res.json()
    assert payload["total_records"] > 0
    assert len(payload["by_time_window"]) > 0

    post_res = client.post(
        "/api/demand",
        json={
            "route_id": 1,
            "date": "2026-12-23",
            "time_window": "08:00-09:00",
            "passenger_count": 2150,
        },
    )
    assert post_res.status_code == 201
    assert post_res.json()["passenger_count"] == 2150


def test_forecast_endpoints(client):
    # Prediction
    pred_res = client.post(
        "/api/forecast",
        json={
            "route_id": 1,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
        },
    )
    assert pred_res.status_code == 200
    pred_data = pred_res.json()
    assert pred_data["route_id"] == 1
    assert pred_data["status"] == "predicted"
    assert pred_data["predicted_passengers"] > 0
    assert "RandomForestRegressor" in pred_data["model_name"]

    # Invalid route
    bad_route = client.post(
        "/api/forecast",
        json={"route_id": 99999, "date": "2026-12-23", "time_window": "06:00-09:00"},
    )
    assert bad_route.status_code == 404

    # Invalid time window
    bad_window = client.post(
        "/api/forecast",
        json={"route_id": 1, "date": "2026-12-23", "time_window": "25:00-26:00"},
    )
    assert bad_window.status_code == 422

    # Evaluation metrics
    eval_res = client.get("/api/forecast/evaluation")
    assert eval_res.status_code == 200
    ev = eval_res.json()
    assert ev["total_records"] >= 128
    assert ev["mae"] >= 0
    assert ev["rmse"] >= 0
    assert len(ev["actual_vs_predicted"]) > 0

    # History endpoint
    hist_res = client.get("/api/forecast/history?route_id=1&limit=10")
    assert hist_res.status_code == 200
    hist = hist_res.json()
    assert hist["data_type"] == "synthetic_historical"
    assert len(hist["records"]) <= 10


def test_route_graph_and_optimization(client):
    # Normal feasible optimization
    opt_res = client.post(
        "/api/optimize",
        json={
            "fleet_size": 32,
            "bus_capacity": 60,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
            "min_buses_per_route": 1,
            "max_buses_per_route": 20,
            "respect_disruptions": True,
        },
    )
    assert opt_res.status_code == 200
    data = opt_res.json()
    assert data["status"] in ("OPTIMAL", "FEASIBLE")
    assert data["allocated_buses_total"] <= 32
    assert len(data["allocations"]) == 8
    assert data["network_connectivity"]["num_stops"] == 14
    assert data["network_connectivity"]["num_connections"] >= 10
    assert data["baseline_comparison"]["baseline_buses_total"] == 14

    # Latest saved result endpoint
    latest_res = client.get("/api/optimize/results")
    assert latest_res.status_code == 200
    assert latest_res.json()["allocated_buses_total"] == data["allocated_buses_total"]

    # Insufficient fleet scenario (relaxes min_buses_per_route=2 across 8 routes > 6 buses)
    tight_res = client.post(
        "/api/optimize",
        json={
            "fleet_size": 6,
            "bus_capacity": 40,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
            "min_buses_per_route": 2,
            "max_buses_per_route": 10,
        },
    )
    assert tight_res.status_code == 200
    tight = tight_res.json()
    assert len(tight["warnings"]) >= 1
    assert tight["total_unmet_demand"] > 0

    # Validation: min > max
    invalid_res = client.post(
        "/api/optimize",
        json={
            "fleet_size": 20,
            "bus_capacity": 60,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
            "min_buses_per_route": 10,
            "max_buses_per_route": 5,
        },
    )
    assert invalid_res.status_code == 422


def test_optimization_audit_invariants(client):
    res = client.post(
        "/api/optimize",
        json={
            "fleet_size": 33,
            "bus_capacity": 60,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
            "min_buses_per_route": 1,
            "max_buses_per_route": 28,
            "respect_disruptions": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "OPTIMAL"
    assert data["allocated_buses_total"] <= data["fleet_size"]
    assert data["total_served_demand"] + data["total_unmet_demand"] == data["total_predicted_demand"]
    assert data["fleet_utilization_pct"] == round((data["allocated_buses_total"] / 33) * 100.0, 1)
    assert 0.0 <= data["capacity_utilization_pct"] <= 100.0

    for alloc in data["allocations"]:
        assert alloc["capacity_offered"] == alloc["estimated_trips"] * 60
        assert alloc["served_demand"] + alloc["unmet_demand"] == alloc["predicted_demand"]
        assert alloc["served_demand"] <= alloc["capacity_offered"]


def test_simulate_endpoint(client):
    res = client.post(
        "/api/simulate",
        json={
            "fleet_size": 30,
            "bus_capacity": 65,
            "demand_multiplier": 1.25,
            "disrupted_route_id": 1,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] in ("OPTIMAL", "FEASIBLE")
    assert data["demand_multiplier"] == 1.25
    assert data["simulated"]["allocated_buses_total"] <= 30
    assert (
        data["simulated"]["total_served_demand"] + data["simulated"]["total_unmet_demand"]
        == data["simulated"]["total_predicted_demand"]
    )
    assert data["simulated"]["total_predicted_demand"] > data["baseline"]["total_predicted_demand"]
    assert any(r["route_id"] == 1 and r["is_disrupted"] for r in data["route_allocations"])

    # Invalid disrupted route id
    bad_route = client.post(
        "/api/simulate",
        json={
            "fleet_size": 30,
            "bus_capacity": 60,
            "demand_multiplier": 1.0,
            "disrupted_route_id": 99999,
            "date": "2026-12-23",
            "time_window": "06:00-09:00",
        },
    )
    assert bad_route.status_code == 404


def test_authentication_flow(client):
    # Unauthenticated /me fails
    unauth = client.get("/api/auth/me", headers={"Authorization": ""})
    assert unauth.status_code == 401

    # Password mismatch fails
    mismatch = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test User",
            "email": "testuser@transitiq.io",
            "password": "Password123!",
            "confirm_password": "DifferentPassword!",
        },
    )
    assert mismatch.status_code == 422

    # Register new user
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test User",
            "email": "testuser@transitiq.io",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.json()
    assert reg_data["user"]["email"] == "testuser@transitiq.io"
    assert reg_data["user"]["full_name"] == "Test User"
    assert "access_token" in reg_data

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test User 2",
            "email": "testuser@transitiq.io",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "testuser@transitiq.io", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Valid login
    login = client.post(
        "/api/auth/login",
        json={"email": "testuser@transitiq.io", "password": "Password123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    # Protected /me succeeds
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "testuser@transitiq.io"
    assert me.json()["full_name"] == "Test User"

    # Update profile name via PATCH /api/auth/me
    upd = client.patch(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
        json={"full_name": "Updated Transit Analyst"},
    )
    assert upd.status_code == 200
    assert upd.json()["full_name"] == "Updated Transit Analyst"

    # Verify persistence via GET /api/auth/me
    me_after = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_after.status_code == 200
    assert me_after.json()["full_name"] == "Updated Transit Analyst"


def test_protected_endpoints_require_jwt(client, monkeypatch):
    from datetime import timedelta
    from app.main import get_allowed_origins
    from app.services.auth_service import create_access_token, load_jwt_secret

    no_auth = {"Authorization": ""}
    assert client.get("/api/health", headers=no_auth).status_code == 200
    assert client.get("/api/dashboard", headers=no_auth).status_code == 401
    assert client.get("/api/fleet", headers=no_auth).status_code == 401
    assert client.get("/api/routes", headers=no_auth).status_code == 401
    assert client.get("/api/demand", headers=no_auth).status_code == 401
    assert client.post("/api/forecast", headers=no_auth, json={}).status_code == 401
    assert client.post("/api/optimize", headers=no_auth, json={}).status_code == 401
    assert client.post("/api/simulate", headers=no_auth, json={}).status_code == 401

    # Invalid & expired tokens
    assert client.get("/api/dashboard", headers={"Authorization": "Bearer invalid.jwt"}).status_code == 401
    expired = create_access_token(1, "pytest-admin@transitiq.io", expires_delta=timedelta(seconds=-10))
    assert client.get("/api/dashboard", headers={"Authorization": f"Bearer {expired}"}).status_code == 401

    # Production secret enforcement
    monkeypatch.setenv("TRANSITIQ_ENV", "production")
    monkeypatch.setenv("TRANSITIQ_JWT_SECRET", "too-short")
    with pytest.raises(RuntimeError):
        load_jwt_secret()

    monkeypatch.setenv("TRANSITIQ_JWT_SECRET", "a-very-strong-production-secret-32-chars-min")
    assert len(load_jwt_secret()) >= 32

    # Production CORS configuration
    monkeypatch.setenv("TRANSITIQ_CORS_ORIGINS", "https://transitiq.example.com, *")
    origins = get_allowed_origins()
    assert origins == ["https://transitiq.example.com"]


def test_rbac_authorization(client):
    # Public registration always creates USER even if role="ADMIN" is sent
    reg = client.post(
        "/api/auth/register",
        headers={"Authorization": ""},
        json={
            "full_name": "Normal Rider",
            "email": "rider@transitiq.io",
            "password": "UserPassword123!",
            "confirm_password": "UserPassword123!",
            "role": "ADMIN",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["role"] == "USER"
    user_token = reg.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # USER can access permitted read-only endpoints
    assert client.get("/api/dashboard", headers=user_headers).status_code == 200
    assert client.get("/api/fleet", headers=user_headers).status_code == 200
    assert client.get("/api/routes", headers=user_headers).status_code == 200
    assert client.get("/api/demand", headers=user_headers).status_code == 200
    assert client.get("/api/forecast/evaluation", headers=user_headers).status_code == 200

    # USER receives 403 Forbidden on admin-only endpoints
    assert (
        client.post(
            "/api/fleet",
            headers=user_headers,
            json={"bus_number": "BUS-777", "capacity": 60, "status": "Available"},
        ).status_code
        == 403
    )
    assert (
        client.put("/api/fleet/1", headers=user_headers, json={"capacity": 70}).status_code == 403
    )
    assert client.delete("/api/fleet/1", headers=user_headers).status_code == 403
    assert (
        client.post(
            "/api/optimize",
            headers=user_headers,
            json={"fleet_size": 32, "bus_capacity": 60, "date": "2026-12-23", "time_window": "06:00-09:00"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/simulate",
            headers=user_headers,
            json={"fleet_size": 32, "bus_capacity": 60, "demand_multiplier": 1.0, "date": "2026-12-23", "time_window": "06:00-09:00"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/demand",
            headers=user_headers,
            json={"route_id": 1, "date": "2026-12-23", "time_window": "06:00-09:00", "passenger_count": 500},
        ).status_code
        == 403
    )

    # USER cannot elevate own role via PATCH /api/auth/me
    patch_res = client.patch(
        "/api/auth/me",
        headers=user_headers,
        json={"full_name": "Normal Rider Updated", "role": "ADMIN"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["role"] == "USER"
