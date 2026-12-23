import React, { useEffect, useState } from 'react';
import { User, Bus, SlidersHorizontal, Bell, RotateCcw, Save } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import { useToast } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_SETTINGS } from '../services/sampleData';

export function SettingsPage({ settingsHook }) {
  const { settings, updateSection, resetSettings } = settingsHook;
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    ...settings.profile,
    fullName: user?.full_name || '',
    email: user?.email || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [fleetDefaults, setFleetDefaults] = useState(settings.fleetDefaults);
  const [forecastConfig, setForecastConfig] = useState(settings.forecastConfig);
  const [notifications, setNotifications] = useState(settings.notifications);

  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        fullName: user.full_name,
        email: user.email,
      }));
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ fullName: profile.fullName });
      updateSection('profile', profile);
      showToast('Profile updated and saved to database.');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveFleet = (e) => {
    e.preventDefault();
    updateSection('fleetDefaults', fleetDefaults);
    showToast('Fleet default constraints saved locally.');
  };

  const handleSaveForecast = (e) => {
    e.preventDefault();
    updateSection('forecastConfig', forecastConfig);
    showToast('Forecast configuration saved locally.');
  };

  const handleSaveNotifications = (e) => {
    e.preventDefault();
    updateSection('notifications', notifications);
    showToast('Notification preferences updated.');
  };

  const handleResetAll = () => {
    resetSettings();
    setProfile(DEFAULT_SETTINGS.profile);
    setFleetDefaults(DEFAULT_SETTINGS.fleetDefaults);
    setForecastConfig(DEFAULT_SETTINGS.forecastConfig);
    setNotifications(DEFAULT_SETTINGS.notifications);
    showToast('All settings reset to default values.', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-[var(--shadow-card)]">
        <div>
          <h2 className="text-sm font-bold text-navy">Workspace Preferences</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Settings are persisted in browser storage until backend user accounts are connected.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleResetAll}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Profile Settings */}
        <Card>
          <CardHeader
            title="Profile Settings"
            subtitle="Display identity shown in the top navigation bar."
            action={<User className="h-4 w-4 text-purple" />}
          />
          <form onSubmit={handleSaveProfile} className="px-6 pb-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Full Name</span>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Role Title</span>
                <input
                  type="text"
                  value={profile.role}
                  onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">Email Address (Account)</span>
                <input
                  type="email"
                  value={profile.email}
                  readOnly
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Organization</span>
                <input
                  type="text"
                  value={profile.organization}
                  onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Timezone</span>
                <select
                  value={profile.timezone}
                  onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (ET)</option>
                  <option value="Europe/London">Europe/London (GMT/BST)</option>
                </select>
              </label>
            </div>
            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="primary" size="sm" disabled={savingProfile}>
                <Save className="h-3.5 w-3.5" />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Fleet Defaults */}
        <Card>
          <CardHeader
            title="Fleet Defaults"
            subtitle="Default parameters pre-filled in Fleet Optimizer."
            action={<Bus className="h-4 w-4 text-cyan-dark" />}
          />
          <form onSubmit={handleSaveFleet} className="px-6 pb-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Default Fleet Size</span>
                <input
                  type="number"
                  min={20}
                  max={500}
                  value={fleetDefaults.defaultFleetSize}
                  onChange={(e) =>
                    setFleetDefaults({ ...fleetDefaults, defaultFleetSize: Number(e.target.value) })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Default Bus Capacity</span>
                <input
                  type="number"
                  min={20}
                  max={140}
                  value={fleetDefaults.defaultBusCapacity}
                  onChange={(e) =>
                    setFleetDefaults({
                      ...fleetDefaults,
                      defaultBusCapacity: Number(e.target.value),
                    })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Min Buses / Route</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={fleetDefaults.minBusesPerRoute}
                  onChange={(e) =>
                    setFleetDefaults({ ...fleetDefaults, minBusesPerRoute: Number(e.target.value) })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Max Buses / Route</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={fleetDefaults.maxBusesPerRoute}
                  onChange={(e) =>
                    setFleetDefaults({ ...fleetDefaults, maxBusesPerRoute: Number(e.target.value) })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  Overcrowding Alert Threshold (%)
                </span>
                <input
                  type="number"
                  min={60}
                  max={100}
                  value={fleetDefaults.overcrowdingThresholdPct}
                  onChange={(e) =>
                    setFleetDefaults({
                      ...fleetDefaults,
                      overcrowdingThresholdPct: Number(e.target.value),
                    })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
            </div>
            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                <Save className="h-3.5 w-3.5" />
                Save Fleet Defaults
              </Button>
            </div>
          </form>
        </Card>

        {/* Forecast Configuration */}
        <Card>
          <CardHeader
            title="Forecast Configuration"
            subtitle="Parameters prepared for backend ML API integration."
            action={<SlidersHorizontal className="h-4 w-4 text-pink-dark" />}
          />
          <form onSubmit={handleSaveForecast} className="px-6 pb-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Default Horizon</span>
                <select
                  value={forecastConfig.defaultHorizon}
                  onChange={(e) =>
                    setForecastConfig({ ...forecastConfig, defaultHorizon: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
                >
                  <option value="6h">Next 6 Hours</option>
                  <option value="24h">Next 24 Hours</option>
                  <option value="7d">Next 7 Days</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600">Time Granularity</span>
                <select
                  value={forecastConfig.timeGranularity}
                  onChange={(e) =>
                    setForecastConfig({ ...forecastConfig, timeGranularity: e.target.value })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
                >
                  <option value="15m">15 minutes</option>
                  <option value="30m">30 minutes</option>
                  <option value="1h">1 hour</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  Confidence Interval (%)
                </span>
                <input
                  type="number"
                  min={50}
                  max={99}
                  value={forecastConfig.confidenceIntervalPct}
                  onChange={(e) =>
                    setForecastConfig({
                      ...forecastConfig,
                      confidenceIntervalPct: Number(e.target.value),
                    })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 focus:outline-none focus:ring-2 focus:ring-purple/30"
                />
              </label>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between p-3 rounded-xl bg-lavender-soft/70 cursor-pointer">
                <span className="text-xs font-medium text-navy">Include Weather Features</span>
                <input
                  type="checkbox"
                  checked={forecastConfig.includeWeatherFeature}
                  onChange={(e) =>
                    setForecastConfig({
                      ...forecastConfig,
                      includeWeatherFeature: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-purple"
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-lavender-soft/70 cursor-pointer">
                <span className="text-xs font-medium text-navy">Include Holiday Calendar</span>
                <input
                  type="checkbox"
                  checked={forecastConfig.includeHolidayCalendar}
                  onChange={(e) =>
                    setForecastConfig({
                      ...forecastConfig,
                      includeHolidayCalendar: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-purple"
                />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                <Save className="h-3.5 w-3.5" />
                Save Forecast Config
              </Button>
            </div>
          </form>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader
            title="Notification Preferences"
            subtitle="Choose which operational alerts appear in your feed."
            action={<Bell className="h-4 w-4 text-navy" />}
          />
          <form onSubmit={handleSaveNotifications} className="px-6 pb-6 space-y-3">
            {[
              { key: 'overcrowdingAlerts', label: 'Overcrowding Threshold Alerts' },
              { key: 'disruptionAlerts', label: 'Corridor Disruption Advisories' },
              { key: 'maintenanceReminders', label: 'Vehicle Maintenance Reminders' },
              { key: 'forecastDriftDigest', label: 'Weekly Model Drift Digest' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl bg-lavender-soft/70 cursor-pointer"
              >
                <span className="text-xs font-medium text-navy">{item.label}</span>
                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  onChange={(e) =>
                    setNotifications({ ...notifications, [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-purple"
                />
              </label>
            ))}

            <label className="flex flex-col gap-1.5 pt-2">
              <span className="text-xs font-medium text-slate-600">Email Summary Frequency</span>
              <select
                value={notifications.emailSummaryFrequency}
                onChange={(e) =>
                  setNotifications({ ...notifications, emailSummaryFrequency: e.target.value })
                }
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
              >
                <option value="Realtime">Immediate (When backend connected)</option>
                <option value="Daily">Daily Digest</option>
                <option value="Weekly">Weekly Digest</option>
                <option value="Off">Disabled</option>
              </select>
            </label>

            <div className="pt-3 flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                <Save className="h-3.5 w-3.5" />
                Save Preferences
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
