# TransitIQ — Frontend Foundation

**Title:** AI-Powered Public Transport Demand Forecasting and Dynamic Fleet Allocation Optimizer  
**Tagline:** *Predict Demand. Optimize Mobility. Move Smarter.*

A modern enterprise SaaS dashboard frontend built with **React + Vite**, **Tailwind CSS v4**, **React Router**, **Lucide React**, **Recharts**, and **React Leaflet (OpenStreetMap)**.

> **Important Note on Data:** All figures, charts, map overlays, forecasts, optimization previews, and evaluation metrics currently use **clearly labelled illustrative sample data** located in `src/services/sampleData.js`. No live GPS telemetry, trained ML inference outputs, or real optimization solver results are fabricated. Replace the methods in `src/services/api.js` with your backend REST/FastAPI endpoints when ready.

---

## Features & Dashboard Pages (10 Complete Routes)

| Route | Page | Highlights |
| --- | --- | --- |
| `/` | **Dashboard** | KPI cards (Fleet, Demand, Active Routes, Utilization), Historical vs Forecast chart, Route-wise Fleet Allocation chart, sortable/searchable Route Performance table, Alerts & Quick Actions |
| `/forecasting` | **Demand Forecasting** | Route selector, date & time-window filters, Predict Demand preview button, Actual vs Predicted chart, prediction results table, MAE/RMSE sample metrics & model API contract |
| `/optimizer` | **Fleet Optimizer** | Fleet size & bus capacity inputs, min/max route constraints, disruption priority toggle, Optimize Allocation preview, Current vs Recommended comparison chart & table |
| `/fleet` | **Fleet Management** | Full CRUD interface (Add, Edit, Delete, Reset) persisted to `localStorage`, search & status/route filters, availability & maintenance badges |
| `/routes` | **Route Network** | Filterable corridor list, distance/travel time/headway KPIs, interchange route connections, key stops timeline, active disruption advisories |
| `/simulator` | **Scenario Simulator** | Fleet size adjustment slider, demand multiplier slider, route disruption selector, Run Simulation button, before-vs-after KPIs, chart & matrix |
| `/map` | **Transport Map** | Interactive **React Leaflet + OpenStreetMap** map with route polylines, stop markers, demand intensity & disruption overlay toggles, fit-bounds button (explicitly states no live GPS tracking) |
| `/analytics` | **Performance Analytics** | Waiting time estimates, fleet utilization, overcrowding threshold chart, 6-month operating cost trend, baseline-vs-optimized comparison |
| `/reports` | **Reports & Evaluation** | MAE, RMSE, MAPE placeholders, Actual vs Predicted curve, evaluation summary, working **CSV downloads** & **PDF (Print)** export |
| `/settings` | **Settings** | Profile settings, fleet defaults, forecast configuration, notification preferences (persisted in `localStorage`) |

---

## Design System

- **Purple:** `#7554DC` (Primary buttons, active navigation, chart accent)
- **Cyan:** `#22B8CF` (Secondary chart accent, highlights)
- **Pink:** `#EC64B5` (Peak load / alert accents)
- **Lavender:** `#EEF0FF` (Content canvas background)
- **White:** `#FFFFFF` (Cards, topbar, modals)
- **Deep Navy:** `#172554` (Collapsible sidebar, primary typography)

---

## Project Architecture

```text
TransitIQ/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/
    │   └── index.css          # Tailwind v4 @theme tokens, animations, Leaflet overrides
    ├── services/
    │   ├── sampleData.js      # Isolated illustrative sample dataset
    │   └── api.js             # Backend integration facade + CSV export helper
    ├── hooks/
    │   ├── useFleet.js
    │   ├── useNotifications.js
    │   ├── useSettings.js
    │   └── useSidebar.js
    ├── layouts/
    │   ├── AppLayout.jsx
    │   ├── Sidebar.jsx
    │   └── Topbar.jsx
    ├── components/            # Reusable Badge, Button, Card, DataTable, FilterBar, KpiCard, Modal, Toast
    ├── charts/                # DemandLineChart, AllocationBarChart, OvercrowdingBarChart, CostTrendChart
    ├── maps/
    │   └── TransitNetworkMap.jsx
    ├── forms/                 # BusFormModal, ForecastFilterForm, OptimizerForm, ScenarioForm
    └── pages/                 # All 10 dashboard pages (one component per file)
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested with Node 24)
- **npm** 9+

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Production Build & Preview

```bash
# Build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## Backend Integration Guide

When your ML forecasting, optimization solver, and fleet backend APIs are ready, update the methods in `src/services/api.js`:

- `GET /api/routes` → `transitService.getRoutes()`
- `GET /api/fleet` → `transitService.getInitialFleet()` (plus POST/PUT/DELETE for Fleet Management)
- `POST /api/forecast` → `transitService.generateForecastPreview(...)`
- `POST /api/optimize` → `transitService.generateAllocationPreview(...)`
- `POST /api/simulate` → `transitService.runScenarioPreview(...)`
- `GET /api/reports/evaluation` → `transitService.getEvaluationSummary()`
