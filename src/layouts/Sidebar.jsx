import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  Cpu,
  Bus,
  GitBranch,
  FlaskConical,
  Map,
  BarChart3,
  FileBarChart2,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Activity,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/forecasting', label: 'Demand Forecasting', icon: TrendingUp },
      { to: '/optimizer', label: 'Fleet Optimizer', icon: Cpu, adminOnly: true },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/fleet', label: 'Fleet Management', icon: Bus, adminOnly: true },
      { to: '/routes', label: 'Route Network', icon: GitBranch },
      { to: '/simulator', label: 'Scenario Simulator', icon: FlaskConical, adminOnly: true },
      { to: '/map', label: 'Transport Map', icon: Map },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/analytics', label: 'Performance Analytics', icon: BarChart3 },
      { to: '/reports', label: 'Reports & Evaluation', icon: FileBarChart2 },
      { to: '/settings', label: 'Settings', icon: Settings, adminOnly: true },
    ],
  },
];

function SidebarContent({ collapsed, onToggleCollapse, onCloseMobile, isMobile = false }) {
  const { isAdmin } = useAuth();
  return (
    <div className="flex flex-col h-full bg-navy text-white select-none">
      {/* Brand header */}
      <div className={`flex items-center ${collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'} h-16 border-b border-white/10 shrink-0`}>
        <NavLink
          to="/"
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="h-9 w-9 rounded-xl bg-purple flex items-center justify-center shadow-sm shrink-0">
            <Activity className="h-5 w-5 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-display font-bold text-base tracking-tight text-white leading-tight">
                Transit<span className="text-cyan">IQ</span>
              </div>
              <div className="text-[10px] text-white/55 truncate">
                AI Mobility Platform
              </div>
            </div>
          )}
        </NavLink>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {(!collapsed || isMobile) && (
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-white/40">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items
                .filter((item) => !item.adminOnly || isAdmin)
                .map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === '/'}
                    onClick={isMobile ? onCloseMobile : undefined}
                    title={collapsed && !isMobile ? label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center ${
                        collapsed && !isMobile ? 'justify-center px-2' : 'px-3 gap-3'
                      } py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-purple text-white shadow-sm'
                          : 'text-white/70 hover:text-white hover:bg-white/8'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Expand button when collapsed on desktop */}
      {collapsed && !isMobile && (
        <div className="p-2 border-t border-white/10 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Footer tagline */}
      {(!collapsed || isMobile) && (
        <div className="p-4 border-t border-white/10">
          <div className="rounded-xl bg-navy-light/70 border border-white/10 p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2 w-2 rounded-full bg-cyan" />
              <span className="text-[11px] font-semibold text-white">Frontend Preview</span>
            </div>
            <p className="text-[10.5px] text-white/60 leading-relaxed">
              Predict Demand. Optimize Mobility. Move Smarter.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex print:hidden flex-col shrink-0 h-screen sticky top-0 z-30 shadow-[var(--shadow-sidebar)] transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-dark/60 backdrop-blur-[2px] animate-fade-in"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[268px] max-w-[85vw] h-full shadow-2xl z-10">
            <SidebarContent
              collapsed={false}
              isMobile={true}
              onCloseMobile={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
