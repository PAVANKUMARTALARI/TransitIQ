/**
 * TransitIQ — API Service Facade
 * ------------------------------------------------------------
 * Central boundary between the React UI and future backend services.
 * Replace the sample implementations below with `fetch` / Axios calls
 * to your REST/FastAPI endpoints when backend integration is ready.
 *
 * Notice: Deterministic preview calculations in this file are strictly
 * UI demonstrations for layout & interactivity — they do NOT represent
 * trained ML predictions or mathematical optimization solver outputs.
 */

import {
  INITIAL_ROUTES,
  INITIAL_FLEET,
  HOURLY_DEMAND_SERIES,
  FORECAST_SAMPLE_BY_ROUTE,
  INITIAL_ALERTS,
  PERFORMANCE_COMPARISON_SAMPLE,
  OPERATING_COST_SAMPLE,
  OVERCROWDING_BY_ROUTE_SAMPLE,
  EVALUATION_SUMMARY_SAMPLE,
  SAMPLE_DATA_META,
} from './sampleData.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const TOKEN_KEY = 'transitiq_token_v1';
const USER_KEY = 'transitiq_user_v1';

async function authFetch(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
    throw new Error('Authentication required. Redirecting to login.');
  }
  return response;
}

const ROUTE_CODE_TO_ID = {
  'R-101': 1,
  'R-102': 2,
  'R-103': 3,
  'R-104': 4,
  'R-105': 5,
  'R-106': 6,
  'R-107': 7,
  'R-108': 8,
};

export const transitService = {
  getMeta: () => SAMPLE_DATA_META,

  /**
   * Real ML Forecast API: POST /api/forecast
   * Falls back to null if backend is offline so UI can handle gracefully.
   */
  async predictDemandApi({ routeId, date, timeWindow }) {
    const numericRouteId = typeof routeId === 'number' ? routeId : ROUTE_CODE_TO_ID[routeId] || 1;
    const response = await authFetch(`${API_BASE_URL}/forecast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        route_id: numericRouteId,
        date,
        time_window: timeWindow,
      }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Forecast API error (${response.status})`);
    }
    return response.json();
  },

  async getForecastEvaluationApi() {
    const response = await authFetch(`${API_BASE_URL}/forecast/evaluation`);
    if (!response.ok) {
      throw new Error(`Evaluation API error (${response.status})`);
    }
    return response.json();
  },

  async getForecastHistoryApi({ routeId, limit = 40 } = {}) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (routeId && routeId !== 'ALL') {
      const numericRouteId = typeof routeId === 'number' ? routeId : ROUTE_CODE_TO_ID[routeId];
      if (numericRouteId) params.set('route_id', String(numericRouteId));
    }
    const response = await authFetch(`${API_BASE_URL}/forecast/history?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`History API error (${response.status})`);
    }
    return response.json();
  },

  async optimizeFleetApi({
    fleetSize,
    busCapacity,
    date,
    timeWindow,
    minPerRoute,
    maxPerRoute,
    respectDisruptions,
  }) {
    const response = await authFetch(`${API_BASE_URL}/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fleet_size: Number(fleetSize),
        bus_capacity: Number(busCapacity),
        date,
        time_window: timeWindow,
        min_buses_per_route: Number(minPerRoute),
        max_buses_per_route: Number(maxPerRoute),
        respect_disruptions: Boolean(respectDisruptions),
      }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Optimize API error (${response.status})`);
    }
    return response.json();
  },

  async simulateScenarioApi({
    fleetSize,
    busCapacity,
    demandMultiplier,
    disruptedRouteId,
    date,
    timeWindow,
  }) {
    const numericRouteId =
      disruptedRouteId && disruptedRouteId !== 'NONE'
        ? ROUTE_CODE_TO_ID[disruptedRouteId] || Number(disruptedRouteId)
        : null;
    const response = await authFetch(`${API_BASE_URL}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fleet_size: Number(fleetSize),
        bus_capacity: Number(busCapacity),
        demand_multiplier: Number(demandMultiplier),
        disrupted_route_id: numericRouteId,
        date,
        time_window: timeWindow,
      }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Simulate API error (${response.status})`);
    }
    return response.json();
  },

  async getRoutesApi() {
    const res = await authFetch(`${API_BASE_URL}/routes`);
    if (!res.ok) throw new Error(`Routes API error (${res.status})`);
    return res.json();
  },

  async getRoutesWithDetailsApi() {
    const summaries = await this.getRoutesApi();
    const details = await Promise.all(
      summaries.map(async (r) => {
        const dRes = await authFetch(`${API_BASE_URL}/routes/${r.id}`);
        if (!dRes.ok) return { ...r, stops: [], coordinates: [], disruptions: [] };
        return dRes.json();
      })
    );
    return details;
  },

  async getLatestOrDefaultOptimizationApi() {
    const res = await authFetch(`${API_BASE_URL}/optimize/results`);
    if (res.ok) return res.json();
    return this.optimizeFleetApi({
      fleetSize: 32,
      busCapacity: 60,
      date: '2026-12-23',
      timeWindow: '06:00-09:00',
      minPerRoute: 1,
      maxPerRoute: 28,
      respectDisruptions: true,
    });
  },

  async registerApi({ fullName, email, password, confirmPassword }) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
      }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Registration failed (${response.status})`);
    }
    return response.json();
  },

  async loginApi({ email, password }) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Login failed (${response.status})`);
    }
    return response.json();
  },

  async getMeApi(token) {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error('Session expired or invalid.');
    }
    return response.json();
  },

  async updateProfileApi(token, { fullName }) {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ full_name: fullName }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Profile update failed (${response.status})`);
    }
    return response.json();
  },

  async getDashboardApi() {
    const res = await authFetch(`${API_BASE_URL}/dashboard`);
    if (!res.ok) throw new Error(`Dashboard API error (${res.status})`);
    return res.json();
  },

  async getFleetApi() {
    const res = await authFetch(`${API_BASE_URL}/fleet`);
    if (!res.ok) throw new Error(`Fleet API error (${res.status})`);
    return res.json();
  },

  async createBusApi(payload) {
    const res = await authFetch(`${API_BASE_URL}/fleet`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Create bus failed (${res.status})`);
    }
    return res.json();
  },

  async updateBusApi(busId, payload) {
    const res = await authFetch(`${API_BASE_URL}/fleet/${busId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Update bus failed (${res.status})`);
    }
    return res.json();
  },

  async deleteBusApi(busId) {
    const res = await authFetch(`${API_BASE_URL}/fleet/${busId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Delete bus failed (${res.status})`);
    }
    return res.json();
  },

  async getRouteDetailApi(routeId) {
    const res = await authFetch(`${API_BASE_URL}/routes/${routeId}`);
    if (!res.ok) throw new Error(`Route detail API error (${res.status})`);
    return res.json();
  },

  // Planned endpoint: GET /api/routes
  getRoutes: () => INITIAL_ROUTES,

  // Planned endpoint: GET /api/fleet
  getInitialFleet: () => INITIAL_FLEET,

  // Planned endpoint: GET /api/demand/hourly
  getHourlyDemand: () => HOURLY_DEMAND_SERIES,

  // Planned endpoint: GET /api/alerts
  getAlerts: () => INITIAL_ALERTS,

  // Planned endpoint: GET /api/analytics/performance
  getPerformanceComparison: () => PERFORMANCE_COMPARISON_SAMPLE,

  // Planned endpoint: GET /api/analytics/costs
  getOperatingCosts: () => OPERATING_COST_SAMPLE,

  // Planned endpoint: GET /api/analytics/overcrowding
  getOvercrowdingByRoute: () => OVERCROWDING_BY_ROUTE_SAMPLE,

  // Planned endpoint: GET /api/reports/evaluation
  getEvaluationSummary: () => EVALUATION_SUMMARY_SAMPLE,

  /**
   * Planned endpoint: POST /api/forecast
   * Returns an illustrative scaled preview slice from sampleData for UI testing.
   * Explicitly tagged `isSamplePreview: true` so the UI never claims real ML inference.
   */
  generateForecastPreview: ({ routeId = 'ALL', timeWindow = 'full_day', date = '' }) => {
    const baseRows = FORECAST_SAMPLE_BY_ROUTE.ALL.rows;
    const route = INITIAL_ROUTES.find((r) => r.id === routeId);
    const totalSampleDemand = INITIAL_ROUTES.reduce((acc, r) => acc + r.sampleDemandDaily, 0);
    const routeScale = route ? route.sampleDemandDaily / totalSampleDemand : 1;

    let windowFilter = () => true;
    if (timeWindow === 'morning_peak') {
      windowFilter = (row) => ['06:00', '07:00', '08:00', '09:00'].some((t) => row.period.startsWith(t));
    } else if (timeWindow === 'midday') {
      windowFilter = (row) => ['12:00'].some((t) => row.period.startsWith(t));
    } else if (timeWindow === 'evening_peak') {
      windowFilter = (row) => ['16:00', '17:00', '18:00', '20:00'].some((t) => row.period.startsWith(t));
    }

    const rows = baseRows.filter(windowFilter).map((row) => {
      const actualSample = Math.round(row.actualSample * routeScale);
      const predictedSample = Math.round(row.predictedSample * routeScale);
      const lowerBand = Math.round(row.lowerBand * routeScale);
      const upperBand = Math.round(row.upperBand * routeScale);
      return {
        ...row,
        actualSample,
        predictedSample,
        lowerBand,
        upperBand,
      };
    });

    // Illustrative sample error calculation strictly on the displayed sample table rows
    const absErrors = rows.map((r) => Math.abs(r.actualSample - r.predictedSample));
    const sqErrors = rows.map((r) => (r.actualSample - r.predictedSample) ** 2);
    const mae = rows.length ? Number((absErrors.reduce((a, b) => a + b, 0) / rows.length).toFixed(1)) : 0;
    const rmse = rows.length ? Number(Math.sqrt(sqErrors.reduce((a, b) => a + b, 0) / rows.length).toFixed(1)) : 0;

    return {
      isSamplePreview: true,
      routeId,
      routeName: route ? `${route.id} • ${route.name}` : 'All Routes (Network Total)',
      date: date || 'Sample Day',
      timeWindow,
      rows,
      sampleMetrics: { mae, rmse },
      note: 'Illustrative sample preview only. Replace with backend ML forecast API response.',
    };
  },

  /**
   * Planned endpoint: POST /api/optimize
   * Illustrative proportional allocation preview for UI interaction only.
   */
  generateAllocationPreview: ({ fleetSize, busCapacity, minPerRoute, maxPerRoute, respectDisruptions }) => {
    const totalDemand = INITIAL_ROUTES.reduce((sum, r) => sum + r.sampleDemandDaily, 0);
    const safeMin = Math.max(1, Number(minPerRoute) || 1);
    const safeMax = Math.max(safeMin, Number(maxPerRoute) || fleetSize);
    const targetFleet = Math.max(INITIAL_ROUTES.length * safeMin, Number(fleetSize) || 96);

    // Proportional preview weighting demand (and minor bump if disrupted corridor protection is toggled)
    const rawWeights = INITIAL_ROUTES.map((r) => {
      const disruptionWeight = respectDisruptions && r.disruption ? 1.12 : 1.0;
      return r.sampleDemandDaily * disruptionWeight;
    });
    const weightSum = rawWeights.reduce((a, b) => a + b, 0);

    const allocations = INITIAL_ROUTES.map((r, idx) => {
      const rawCount = (rawWeights[idx] / weightSum) * targetFleet;
      const clamped = Math.min(safeMax, Math.max(safeMin, Math.round(rawCount)));
      return {
        routeId: r.id,
        routeName: r.name,
        sampleDemand: r.sampleDemandDaily,
        currentBuses: r.allocatedBuses,
        recommendedPreview: clamped,
        delta: clamped - r.allocatedBuses,
        capacityOffered: clamped * Number(busCapacity || 60),
        status: r.status,
      };
    });

    // Rebalance rounding difference to match targetFleet where constraints permit
    let diff = targetFleet - allocations.reduce((s, a) => s + a.recommendedPreview, 0);
    let guard = 0;
    while (diff !== 0 && guard < 200) {
      const sorted = [...allocations].sort((a, b) => (diff > 0 ? b.sampleDemand - a.sampleDemand : a.sampleDemand - b.sampleDemand));
      for (const item of sorted) {
        if (diff === 0) break;
        if (diff > 0 && item.recommendedPreview < safeMax) {
          item.recommendedPreview += 1;
          item.delta = item.recommendedPreview - item.currentBuses;
          item.capacityOffered = item.recommendedPreview * Number(busCapacity || 60);
          diff -= 1;
        } else if (diff < 0 && item.recommendedPreview > safeMin) {
          item.recommendedPreview -= 1;
          item.delta = item.recommendedPreview - item.currentBuses;
          item.capacityOffered = item.recommendedPreview * Number(busCapacity || 60);
          diff += 1;
        }
      }
      guard += 1;
    }

    return {
      isSamplePreview: true,
      targetFleet,
      totalDemand,
      assignedTotal: allocations.reduce((s, a) => s + a.recommendedPreview, 0),
      busCapacity: Number(busCapacity || 60),
      allocations,
      note: 'Illustrative proportional preview — connect optimization solver (e.g., OR-Tools / MILP) for real allocations.',
    };
  },

  /**
   * Planned endpoint: POST /api/simulate
   * Illustrative scenario comparison calculator for UI exploration only.
   */
  runScenarioPreview: ({ fleetDeltaPct = 0, demandMultiplier = 1.0, disruptedRouteId = 'NONE' }) => {
    const baseFleet = INITIAL_ROUTES.reduce((sum, r) => sum + r.allocatedBuses, 0);
    const baseDemand = INITIAL_ROUTES.reduce((sum, r) => sum + r.sampleDemandDaily, 0);
    const baseAvgWait = 8.3;
    const baseUtil = 81.4;
    const baseOvercrowdedRoutes = INITIAL_ROUTES.filter((r) => r.utilizationPct >= 85).length;

    const afterFleet = Math.max(40, Math.round(baseFleet * (1 + fleetDeltaPct / 100)));
    const afterDemand = Math.round(baseDemand * demandMultiplier);
    const disruptionPenalty = disruptedRouteId !== 'NONE' ? 1.15 : 1.0;

    const loadRatio = (afterDemand / baseDemand) / (afterFleet / baseFleet);
    const afterUtil = Math.min(118, Number((baseUtil * loadRatio * (disruptedRouteId !== 'NONE' ? 1.04 : 1)).toFixed(1)));
    const afterAvgWait = Number(Math.max(4.5, baseAvgWait * loadRatio * disruptionPenalty).toFixed(1));
    const afterOvercrowded = Math.min(
      INITIAL_ROUTES.length,
      Math.max(0, Math.round(baseOvercrowdedRoutes * loadRatio + (disruptedRouteId !== 'NONE' ? 1 : 0)))
    );

    const routeBreakdown = INITIAL_ROUTES.map((r) => {
      const routeAffected = r.id === disruptedRouteId;
      const beforeLoad = r.utilizationPct;
      const afterLoad = Math.min(
        125,
        Math.round(beforeLoad * loadRatio * (routeAffected ? 1.2 : 1.0))
      );
      return {
        route: r.id,
        name: r.name,
        beforeLoad,
        afterLoad,
        disrupted: routeAffected,
      };
    });

    return {
      isSamplePreview: true,
      inputs: { fleetDeltaPct, demandMultiplier, disruptedRouteId },
      before: {
        fleet: baseFleet,
        demand: baseDemand,
        avgWaitMin: baseAvgWait,
        utilizationPct: baseUtil,
        overcrowdedRoutes: baseOvercrowdedRoutes,
      },
      after: {
        fleet: afterFleet,
        demand: afterDemand,
        avgWaitMin: afterAvgWait,
        utilizationPct: afterUtil,
        overcrowdedRoutes: afterOvercrowded,
      },
      routeBreakdown,
      note: 'Illustrative sensitivity preview using sample data — not a live simulation engine output.',
    };
  },
};

export function exportRowsToCsv(filename, rows) {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const escaped = String(val).replace(/"/g, '""');
          return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
