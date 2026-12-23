import { useCallback, useEffect, useState } from 'react';
import { transitService } from '../services/api';
import { useAuth } from './useAuth';

export function useFleet() {
  const { isAuthenticated } = useAuth();
  const [fleet, setFleet] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setFleet([]);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await transitService.getFleetApi();
      setFleet(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load fleet from backend.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addBus = async (bus) => {
    const created = await transitService.createBusApi({
      bus_number: bus.bus_number,
      capacity: Number(bus.capacity),
      status: bus.status,
      assigned_route_id: bus.assigned_route_id ? Number(bus.assigned_route_id) : null,
    });
    await refresh();
    return created;
  };

  const updateBus = async (busId, updated) => {
    const res = await transitService.updateBusApi(busId, {
      bus_number: updated.bus_number,
      capacity: Number(updated.capacity),
      status: updated.status,
      assigned_route_id: updated.assigned_route_id ? Number(updated.assigned_route_id) : null,
    });
    await refresh();
    return res;
  };

  const deleteBus = async (busId) => {
    const res = await transitService.deleteBusApi(busId);
    await refresh();
    return res;
  };

  return { fleet, loading, error, refresh, addBus, updateBus, deleteBus };
}
