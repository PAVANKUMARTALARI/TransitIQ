import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronRight, Menu, CheckCheck, User, Settings, Database, LogOut } from 'lucide-react';
import { Badge } from '../components/Badge';
import { useAuth } from '../hooks/useAuth';

export function Topbar({
  title,
  breadcrumb,
  onOpenMobileMenu,
  alerts,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  profile,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const { user, logout } = useAuth();

  const displayName = user?.full_name || profile?.fullName || 'TransitIQ User';
  const displayEmail = user?.email || profile?.email || '';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 h-16 print:hidden bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-navy hover:bg-lavender transition-colors cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400 leading-none mb-1">
            <Link to="/" className="hover:text-purple transition-colors">
              TransitIQ
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-600 truncate">{breadcrumb}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-navy truncate leading-tight">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden md:flex">
          <Badge tone="purple" dot>
            <Database className="h-3 w-3" />
            Sample Data
          </Badge>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-xl text-navy/75 hover:text-navy hover:bg-lavender transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-pink ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-scale-in">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div>
                  <p className="text-xs font-semibold text-navy">Notifications</p>
                  <p className="text-[11px] text-slate-400">Sample alerts & system notices</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-purple hover:text-purple-dark cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {alerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => onMarkRead(alert.id)}
                    className={`w-full text-left px-4 py-3 hover:bg-lavender-soft transition-colors cursor-pointer ${
                      alert.read ? 'opacity-65' : 'bg-lavender-soft/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-navy">{alert.title}</p>
                      {!alert.read && <span className="h-2 w-2 rounded-full bg-purple shrink-0 mt-1" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      {alert.description}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">{alert.time}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 pl-1.5 pr-2 sm:pr-3 py-1.5 rounded-xl hover:bg-lavender transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-navy text-white flex items-center justify-center text-xs font-bold">
              {initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-navy max-w-[140px] truncate">
                {displayName}
              </p>
              <p className="text-[10px] font-semibold text-purple max-w-[140px] truncate">
                {user?.role || 'USER'}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 animate-scale-in">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-navy truncate">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{displayEmail}</p>
              </div>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-navy/80 hover:text-navy hover:bg-lavender-soft"
              >
                <User className="h-3.5 w-3.5 text-purple" />
                Profile Settings
              </Link>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-navy/80 hover:text-navy hover:bg-lavender-soft"
              >
                <Settings className="h-3.5 w-3.5 text-cyan-dark" />
                Forecast Preferences
              </Link>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer border-t border-slate-100 mt-1 pt-2"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
