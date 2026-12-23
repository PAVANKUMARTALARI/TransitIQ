import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useSidebar } from '../hooks/useSidebar';

const ROUTE_META = {
  '/': { title: 'Dashboard', breadcrumb: 'Overview / Dashboard' },
  '/forecasting': { title: 'Demand Forecasting', breadcrumb: 'Overview / Demand Forecasting' },
  '/optimizer': { title: 'Fleet Optimizer', breadcrumb: 'Overview / Fleet Optimizer' },
  '/fleet': { title: 'Fleet Management', breadcrumb: 'Operations / Fleet Management' },
  '/routes': { title: 'Route Network', breadcrumb: 'Operations / Route Network' },
  '/simulator': { title: 'Scenario Simulator', breadcrumb: 'Operations / Scenario Simulator' },
  '/map': { title: 'Transport Map', breadcrumb: 'Operations / Transport Map' },
  '/analytics': { title: 'Performance Analytics', breadcrumb: 'Intelligence / Performance Analytics' },
  '/reports': { title: 'Reports & Evaluation', breadcrumb: 'Intelligence / Reports & Evaluation' },
  '/settings': { title: 'Settings', breadcrumb: 'System / Settings' },
};

export function AppLayout({ notifications, profile }) {
  const location = useLocation();
  const sidebar = useSidebar();
  const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  return (
    <div className="min-h-screen flex bg-lavender text-navy">
      <Sidebar
        collapsed={sidebar.collapsed}
        onToggleCollapse={sidebar.toggleCollapsed}
        mobileOpen={sidebar.mobileOpen}
        onCloseMobile={sidebar.closeMobile}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          title={meta.title}
          breadcrumb={meta.breadcrumb}
          onOpenMobileMenu={sidebar.openMobile}
          alerts={notifications.alerts}
          unreadCount={notifications.unreadCount}
          onMarkRead={notifications.markAsRead}
          onMarkAllRead={notifications.markAllRead}
          profile={profile}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto animate-fade-in-up" key={location.pathname}>
          <Outlet />
        </main>

        <footer className="print:hidden px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 text-[11px] text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1600px] w-full mx-auto">
          <span>
            <strong className="text-navy">TransitIQ</strong> — Predict Demand. Optimize Mobility. Move Smarter.
          </span>
          <span>
            UI Foundation • Illustrative sample data only (backend API integration pending)
          </span>
        </footer>
      </div>
    </div>
  );
}
