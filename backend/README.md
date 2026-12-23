# TransitIQ — Backend API

FastAPI + SQLite + SQLAlchemy backend for **TransitIQ** (*AI-Powered Public Transport Demand Forecasting and Dynamic Fleet Allocation Optimizer*).

> **Scope Note:** This stage implements the core database schema, idempotent sample dataset seeding, and REST CRUD/query endpoints. ML demand forecasting and fleet optimization solvers will be added in subsequent stages.

## Architecture

```text
backend/
├── app/
│   ├── main.py          # FastAPI app, CORS (localhost:5173), lifespan DB init
│   ├── database.py      # SQLite engine, PRAGMA foreign_keys=ON, SessionLocal
│   ├── models/          # SQLAlchemy ORM models (6 tables)
│   ├── schemas/         # Pydantic v2 request/response schemas
│   ├── routers/         # dashboard, fleet, routes, demand endpoints
│   ├── services/        # Business logic & Pandas/NumPy aggregations
│   └── utils/
├── tests/
│   └── test_api.py      # Pytest API & relationship tests
├── seed.py              # Idempotent sample data seeder
├── requirements.txt
└── README.md
```

## Setup & Run

```bash
cd backend
pip install -r requirements.txt

# Initialize SQLite database & seed sample data
python seed.py

# Start FastAPI server with Uvicorn
# (Optional) set TRANSITIQ_JWT_SECRET for persistent tokens across restarts
uvicorn app.main:app --reload --port 8000
```

### Production Environment Variables
- `TRANSITIQ_ENV=production`
- `TRANSITIQ_JWT_SECRET=<strong-random-secret-min-32-chars>` (required in production)
- `TRANSITIQ_CORS_ORIGINS=https://app.example.com` (comma-separated allowed frontend origins)

### Creating an Admin Account (One-Time CLI)
Public registration always creates `USER` accounts. To create an `ADMIN` account:
```bash
cd backend
set TRANSITIQ_ADMIN_NAME=Transit Admin
set TRANSITIQ_ADMIN_EMAIL=admin@transitiq.io
set TRANSITIQ_ADMIN_PASSWORD=<strong-password-min-8-chars>
python create_admin.py
```

Interactive API docs will be available at `http://localhost:8000/docs`.

## Run Tests

```bash
cd backend
pytest -v
```
