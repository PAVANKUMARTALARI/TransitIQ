import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Bus, CheckCircle2, Wrench, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { DataTable } from '../components/DataTable';
import { FilterBar, FilterSearch, FilterSelect } from '../components/FilterBar';
import { Modal } from '../components/Modal';
import { KpiCard } from '../components/KpiCard';
import { BusFormModal } from '../forms/BusFormModal';
import { transitService } from '../services/api';
import { useToast } from '../components/Toast';

export function FleetManagementPage({ fleetHook }) {
  const { fleet, loading, error, refresh, addBus, updateBus, deleteBus } = fleetHook;
  const { showToast } = useToast();

  const [routes, setRoutes] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [routeFilter, setRouteFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [deletingBus, setDeletingBus] = useState(null);

  useEffect(() => {
    transitService
      .getRoutesApi()
      .then(setRoutes)
      .catch(() => setRoutes([]));
  }, []);

  const filteredFleet = useMemo(() => {
    return fleet.filter((bus) => {
      const matchesSearch =
        !search.trim() ||
        bus.bus_number.toLowerCase().includes(search.toLowerCase()) ||
        (bus.assigned_route_number || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || bus.status === statusFilter;
      const matchesRoute =
        routeFilter === 'ALL' ||
        (routeFilter === 'Unassigned'
          ? !bus.assigned_route_id
          : String(bus.assigned_route_id) === routeFilter);
      return matchesSearch && matchesStatus && matchesRoute;
    });
  }, [fleet, search, statusFilter, routeFilter]);

  const inServiceCount = fleet.filter((b) => b.status === 'In Service').length;
  const availableCount = fleet.filter((b) => b.status === 'Available').length;
  const maintenanceCount = fleet.filter(
    (b) => b.status === 'Maintenance' || b.status === 'Out of Service'
  ).length;

  const handleSave = async (busData) => {
    if (editingBus) {
      await updateBus(editingBus.id, busData);
      showToast(`Updated ${busData.bus_number} in SQLite.`);
    } else {
      await addBus(busData);
      showToast(`Added ${busData.bus_number} to SQLite.`);
    }
    setEditingBus(null);
  };

  const confirmDelete = async () => {
    if (!deletingBus) return;
    try {
      await deleteBus(deletingBus.id);
      showToast(`Deleted ${deletingBus.bus_number} from SQLite.`, 'info');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    } finally {
      setDeletingBus(null);
    }
  };

  const statusTone = (val) => {
    if (val === 'In Service') return 'purple';
    if (val === 'Available') return 'success';
    if (val === 'Maintenance') return 'warning';
    return 'danger';
  };

  const columns = [
    {
      key: 'bus_number',
      label: 'Bus Number',
      sortable: true,
      render: (row) => <span className="font-semibold text-navy">{row.bus_number}</span>,
    },
    {
      key: 'capacity',
      label: 'Capacity',
      sortable: true,
      align: 'center',
      render: (row) => <span className="tabular-nums font-medium">{row.capacity} pax</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Badge tone={statusTone(row.status)} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'assigned_route_number',
      label: 'Assigned Route',
      sortable: true,
      render: (row) =>
        row.assigned_route_number ? (
          <div>
            <span className="font-medium text-xs text-navy">{row.assigned_route_number}</span>
            <p className="text-[11px] text-slate-500">{row.assigned_route_name}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            title={`Edit ${row.bus_number}`}
            onClick={() => {
              setEditingBus(row);
              setModalOpen(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5 text-navy/70" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title={`Delete ${row.bus_number}`}
            onClick={() => setDeletingBus(row)}
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
        <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-navy">SQLite Fleet Registry Connected:</strong> All vehicles are
          loaded from <code className="px-1 py-0.5 rounded bg-lavender text-navy">GET /api/fleet</code>{' '}
          and persisted in <code className="px-1 py-0.5 rounded bg-lavender text-navy">buses</code>.
        </p>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      )}

      {!error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard label="Registered Vehicles" value={loading ? '...' : fleet.length} icon={Bus} accent="navy" />
          <KpiCard label="In Service" value={loading ? '...' : inServiceCount} icon={Bus} accent="purple" />
          <KpiCard label="Available / Reserve" value={loading ? '...' : availableCount} icon={CheckCircle2} accent="cyan" />
          <KpiCard label="In Maintenance / OOS" value={loading ? '...' : maintenanceCount} icon={Wrench} accent="pink" />
        </div>
      )}

      <FilterBar>
        <FilterSearch
          label="Search Fleet"
          value={search}
          onChange={setSearch}
          placeholder="Search Bus Number or Route..."
        />
        <FilterSelect
          label="Status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'ALL', label: 'All Statuses' },
            { value: 'In Service', label: 'In Service' },
            { value: 'Available', label: 'Available' },
            { value: 'Maintenance', label: 'Maintenance' },
            { value: 'Out of Service', label: 'Out of Service' },
          ]}
        />
        <FilterSelect
          label="Assigned Route"
          value={routeFilter}
          onChange={setRouteFilter}
          options={[
            { value: 'ALL', label: 'All Routes' },
            { value: 'Unassigned', label: 'Unassigned' },
            ...routes.map((r) => ({ value: String(r.id), label: `${r.route_number} • ${r.corridor}` })),
          ]}
        />
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="secondary" onClick={refresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEditingBus(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Bus
          </Button>
        </div>
      </FilterBar>

      <Card className="overflow-hidden">
        <CardHeader
          title="Fleet Inventory Registry"
          subtitle={
            loading
              ? 'Loading fleet vehicles from SQLite...'
              : error
              ? 'Unable to load fleet records.'
              : `Showing ${filteredFleet.length} of ${fleet.length} vehicles`
          }
        />
        {loading ? (
          <div className="px-6 py-12 text-center text-xs text-slate-500">
            Loading fleet vehicles from SQLite...
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center text-xs text-rose-600">
            {error}
          </div>
        ) : (
          <DataTable columns={columns} data={filteredFleet} keyField="id" />
        )}
      </Card>

      <BusFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBus(null);
        }}
        onSave={handleSave}
        editingBus={editingBus}
        routes={routes}
      />

      <Modal
        open={Boolean(deletingBus)}
        onClose={() => setDeletingBus(null)}
        title="Confirm Vehicle Deletion"
        subtitle="This permanently removes the vehicle from SQLite."
        size="sm"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <strong className="text-navy">{deletingBus?.bus_number}</strong>?
        </p>
        <div className="flex justify-end gap-2.5 mt-6">
          <Button variant="secondary" onClick={() => setDeletingBus(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Delete Vehicle
          </Button>
        </div>
      </Modal>
    </div>
  );
}
