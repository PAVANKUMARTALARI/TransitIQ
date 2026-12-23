import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { ToastProvider } from './components/Toast';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useFleet } from './hooks/useFleet';
import { useNotifications } from './hooks/useNotifications';
import { useSettings } from './hooks/useSettings';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AccessDeniedPage } from './pages/AccessDeniedPage';
import { DashboardPage } from './pages/DashboardPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { DemandForecastingPage } from './pages/DemandForecastingPage';
import { FleetOptimizerPage } from './pages/FleetOptimizerPage';
import { FleetManagementPage } from './pages/FleetManagementPage';
import { RouteNetworkPage } from './pages/RouteNetworkPage';
import { ScenarioSimulatorPage } from './pages/ScenarioSimulatorPage';
import { TransportMapPage } from './pages/TransportMapPage';
import { PerformanceAnalyticsPage } from './pages/PerformanceAnalyticsPage';
import { ReportsEvaluationPage } from './pages/ReportsEvaluationPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  if (checking) {
    return (
      <div className="min-h-screen bg-lavender flex items-center justify-center text-sm font-medium text-navy">
        Verifying session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  if (checking) return null;
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <AccessDeniedPage />;
  }
  return children;
}

function AppRoutes() {
  const { isAdmin } = useAuth();
  const fleetHook = useFleet();
  const notifications = useNotifications();
  const settingsHook = useSettings();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout
              notifications={notifications}
              profile={settingsHook.settings.profile}
            />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={isAdmin ? <DashboardPage fleet={fleetHook.fleet} alerts={notifications.alerts} /> : <UserDashboardPage />}
        />
        <Route path="forecasting" element={<DemandForecastingPage />} />
        <Route
          path="optimizer"
          element={
            <AdminRoute>
              <FleetOptimizerPage defaults={settingsHook.settings.fleetDefaults} />
            </AdminRoute>
          }
        />
        <Route
          path="fleet"
          element={
            <AdminRoute>
              <FleetManagementPage fleetHook={fleetHook} />
            </AdminRoute>
          }
        />
        <Route path="routes" element={<RouteNetworkPage />} />
        <Route
          path="simulator"
          element={
            <AdminRoute>
              <ScenarioSimulatorPage />
            </AdminRoute>
          }
        />
        <Route path="map" element={<TransportMapPage />} />
        <Route path="analytics" element={<PerformanceAnalyticsPage />} />
        <Route path="reports" element={<ReportsEvaluationPage />} />
        <Route
          path="settings"
          element={
            <AdminRoute>
              <SettingsPage settingsHook={settingsHook} />
            </AdminRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
