import { useState } from 'react';
import { transitService } from '../services/api';

export function useNotifications() {
  const [alerts, setAlerts] = useState(() => transitService.getAlerts());

  const unreadCount = alerts.filter((a) => !a.read).length;

  const markAsRead = (id) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  };

  const markAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  };

  return { alerts, unreadCount, markAsRead, markAllRead };
}
