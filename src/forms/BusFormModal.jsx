import React, { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { Button } from '../components/Button';

const INITIAL_FORM = {
  bus_number: '',
  capacity: 60,
  status: 'Available',
  assigned_route_id: '',
};

export function BusFormModal({ open, onClose, onSave, editingBus, routes = [] }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingBus) {
        setForm({
          bus_number: editingBus.bus_number,
          capacity: editingBus.capacity,
          status: editingBus.status,
          assigned_route_id: editingBus.assigned_route_id ? String(editingBus.assigned_route_id) : '',
        });
      } else {
        setForm(INITIAL_FORM);
      }
      setError('');
    }
  }, [open, editingBus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = form.bus_number.trim().toUpperCase();
    if (!cleaned) {
      setError('Bus number is required.');
      return;
    }
    const cap = Number(form.capacity);
    if (!cap || cap < 15 || cap > 150) {
      setError('Capacity must be between 15 and 150 passengers.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        bus_number: cleaned,
        capacity: cap,
        status: form.status,
        assigned_route_id: form.assigned_route_id ? Number(form.assigned_route_id) : null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingBus ? `Edit Vehicle • ${editingBus.bus_number}` : 'Add Fleet Vehicle'}
      subtitle="Persisted directly in SQLite (buses table)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Bus Number *</span>
            <input
              type="text"
              value={form.bus_number}
              onChange={(e) => setForm({ ...form, bus_number: e.target.value })}
              placeholder="BUS-117"
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple/30"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Passenger Capacity *</span>
            <input
              type="number"
              min={15}
              max={150}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple/30"
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
            >
              <option value="In Service">In Service</option>
              <option value="Available">Available</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Out of Service">Out of Service</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Assigned Route</span>
            <select
              value={form.assigned_route_id}
              onChange={(e) => setForm({ ...form, assigned_route_id: e.target.value })}
              className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple/30"
            >
              <option value="">Unassigned</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.route_number} • {r.corridor}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : editingBus ? 'Save Changes' : 'Add Vehicle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
