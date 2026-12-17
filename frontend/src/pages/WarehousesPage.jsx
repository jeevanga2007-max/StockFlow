import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  Eye,
  Layers,
  MapPin,
  PackageCheck,
  Pencil,
  Plus,
  Trash2,
  Warehouse,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  INITIAL_WAREHOUSES,
  WAREHOUSE_STATUS_OPTIONS,
  WAREHOUSE_STATUS_VARIANTS,
  getUtilizationMetrics,
} from '../data/warehousesData.js';

const EMPTY_FORM = {
  name: '',
  code: '',
  location: '',
  totalCapacity: '',
  status: 'active',
};

function getBarColorClass(percent) {
  if (percent >= 85) return 'bg-rose-500';
  if (percent >= 70) return 'bg-amber-500';
  return 'bg-indigo-600';
}

function formatUnits(value) {
  return Number(value).toLocaleString('en-US');
}

export default function WarehousesPage() {
  const outletContext = useOutletContext() || {};
  const [warehouses, setWarehouses] = useState(INITIAL_WAREHOUSES);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);
  const [deletingWarehouse, setDeletingWarehouse] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const totalCount = warehouses.length;
    const activeCount = warehouses.filter((w) => w.status === 'active').length;
    const totalCapacity = warehouses.reduce((sum, w) => sum + (Number(w.totalCapacity) || 0), 0);
    const occupiedCapacity = warehouses.reduce((sum, w) => sum + (Number(w.usedCapacity) || 0), 0);
    const availableCapacity = Math.max(0, totalCapacity - occupiedCapacity);
    const overallUtilization =
      totalCapacity > 0 ? Math.round((occupiedCapacity / totalCapacity) * 100) : 0;

    return {
      totalCount,
      activeCount,
      totalCapacity,
      occupiedCapacity,
      availableCapacity,
      overallUtilization,
    };
  }, [warehouses]);

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((warehouse) => {
      const matchesSearch =
        !effectiveQuery ||
        warehouse.name.toLowerCase().includes(effectiveQuery) ||
        warehouse.code.toLowerCase().includes(effectiveQuery) ||
        warehouse.location.toLowerCase().includes(effectiveQuery);
      const matchesStatus = statusFilter === 'all' || warehouse.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [warehouses, effectiveQuery, statusFilter]);

  const selectedWarehouse = useMemo(
    () => warehouses.find((w) => w.id === selectedWarehouseId) || null,
    [warehouses, selectedWarehouseId]
  );

  const openAddModal = () => {
    setEditingWarehouse(null);
    setFormValues(EMPTY_FORM);
    setFormErrors({});
    setIsFormOpen(true);
  };

  const openEditModal = (warehouse) => {
    setEditingWarehouse(warehouse);
    setFormValues({
      name: warehouse.name,
      code: warehouse.code,
      location: warehouse.location,
      totalCapacity: String(warehouse.totalCapacity),
      status: warehouse.status,
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = formValues.name.trim();
    const trimmedCode = formValues.code.trim().toUpperCase();
    const trimmedLocation = formValues.location.trim();
    const capacity = Number(formValues.totalCapacity);

    if (!trimmedName || trimmedName.length < 2) {
      errors.name = 'Warehouse name must be at least 2 characters.';
    }

    if (!trimmedCode) {
      errors.code = 'Warehouse code is required.';
    } else if (!/^[A-Z0-9-]+$/.test(trimmedCode)) {
      errors.code = 'Use uppercase letters, numbers, and hyphens (e.g., WH-06).';
    } else {
      const duplicate = warehouses.some(
        (w) =>
          w.code.toUpperCase() === trimmedCode &&
          (!editingWarehouse || w.id !== editingWarehouse.id)
      );
      if (duplicate) {
        errors.code = 'This warehouse code is already in use.';
      }
    }

    if (!trimmedLocation || trimmedLocation.length < 2) {
      errors.location = 'Location is required (e.g., Austin, TX).';
    }

    if (
      formValues.totalCapacity === '' ||
      Number.isNaN(capacity) ||
      !Number.isInteger(capacity) ||
      capacity <= 0
    ) {
      errors.totalCapacity = 'Enter a whole capacity greater than 0.';
    } else if (editingWarehouse && capacity < editingWarehouse.usedCapacity) {
      errors.totalCapacity = `Capacity cannot be less than occupied units (${formatUnits(
        editingWarehouse.usedCapacity
      )}).`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveWarehouse = (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formValues.name.trim(),
      code: formValues.code.trim().toUpperCase(),
      location: formValues.location.trim(),
      totalCapacity: Number(formValues.totalCapacity),
      status: formValues.status,
    };

    if (editingWarehouse) {
      setWarehouses((prev) =>
        prev.map((w) => (w.id === editingWarehouse.id ? { ...w, ...payload } : w))
      );
      setFeedback({
        type: 'success',
        message: `Updated "${payload.name}" (${payload.code}).`,
      });
    } else {
      const newWarehouse = {
        id: `wh-${Date.now()}`,
        usedCapacity: 0,
        manager: 'Unassigned',
        zones: 4,
        lastAudit: 'Pending initial audit',
        storedProducts: [],
        inventorySummary: {
          totalSkus: 0,
          lowStockSkus: 0,
          outboundReady: 0,
        },
        ...payload,
      };
      setWarehouses((prev) => [newWarehouse, ...prev]);
      setFeedback({
        type: 'success',
        message: `Added "${payload.name}" (${payload.code}).`,
      });
    }

    setIsFormOpen(false);
    setEditingWarehouse(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingWarehouse) return;
    if (selectedWarehouseId === deletingWarehouse.id) {
      setSelectedWarehouseId(null);
    }
    setWarehouses((prev) => prev.filter((w) => w.id !== deletingWarehouse.id));
    setFeedback({
      type: 'success',
      message: `Removed "${deletingWarehouse.name}" (${deletingWarehouse.code}).`,
    });
    setDeletingWarehouse(null);
  };

  const columns = [
    {
      key: 'name',
      header: 'Warehouse',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="inline-flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {row.location}
          </p>
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {row.code}
        </span>
      ),
    },
    {
      key: 'totalCapacity',
      header: 'Total Capacity',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-slate-800 tabular-nums">
          {formatUnits(row.totalCapacity)}
        </span>
      ),
    },
    {
      key: 'usedCapacity',
      header: 'Used',
      align: 'right',
      render: (row) => (
        <span className="text-slate-700 tabular-nums">{formatUnits(row.usedCapacity)}</span>
      ),
    },
    {
      key: 'availableCapacity',
      header: 'Available',
      align: 'right',
      render: (row) => {
        const { available } = getUtilizationMetrics(row);
        return <span className="font-medium text-slate-900 tabular-nums">{formatUnits(available)}</span>;
      },
    },
    {
      key: 'utilization',
      header: 'Utilization',
      render: (row) => {
        const { percent } = getUtilizationMetrics(row);
        return (
          <div className="flex min-w-[130px] items-center gap-2.5">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${getBarColorClass(percent)}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="w-9 text-right text-xs font-semibold text-slate-700 tabular-nums">
              {percent}%
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={row.status} variant={WAREHOUSE_STATUS_VARIANTS[row.status]} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedWarehouseId(row.id);
            }}
            aria-label={`View details for ${row.name}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openEditModal(row);
            }}
            aria-label={`Edit ${row.name}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingWarehouse(row);
            }}
            aria-label={`Delete ${row.name}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const hasActiveFilters = Boolean(effectiveQuery) || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Warehouse Management"
        description="Manage warehouse locations, capacity and operations."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Catalog & Stock' },
          { label: 'Warehouse Management' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Warehouse
          </button>
        }
      />

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-xs ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2. Summary Cards */}
      <section aria-label="Warehouse summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Warehouses"
          value={summary.totalCount}
          icon={Warehouse}
          subtitle={`${summary.activeCount} active facilities`}
        />
        <StatCard
          label="Total Storage Capacity"
          value={formatUnits(summary.totalCapacity)}
          icon={Boxes}
          subtitle="units across network"
        />
        <StatCard
          label="Occupied Capacity"
          value={formatUnits(summary.occupiedCapacity)}
          icon={PackageCheck}
          trend={`${summary.overallUtilization}%`}
          trendDirection={summary.overallUtilization >= 85 ? 'down' : 'neutral'}
          subtitle="network utilization"
        />
        <StatCard
          label="Available Capacity"
          value={formatUnits(summary.availableCapacity)}
          icon={Layers}
          subtitle="units open for allocation"
        />
      </section>

      {/* 3. Warehouse Display & Filters */}
      <section aria-label="Warehouse directory" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by name, code, or location..."
            size="sm"
            className="w-full sm:w-80"
            ariaLabel="Search warehouses"
          />

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter warehouses by status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Statuses</option>
              {WAREHOUSE_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredWarehouses}
          onRowClick={(row) => setSelectedWarehouseId(row.id)}
          emptyTitle="No matching warehouses"
          emptyDescription="Adjust your search query or status filter to view facilities."
        />
      </section>

      {/* 4. Add / Edit Warehouse Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingWarehouse(null);
        }}
        title={editingWarehouse ? 'Edit Warehouse' : 'Add Warehouse'}
        description={
          editingWarehouse
            ? `Update location and capacity details for ${editingWarehouse.code}.`
            : 'Register a new storage facility in the StockFlow network.'
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingWarehouse(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="warehouse-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {editingWarehouse ? 'Save Changes' : 'Create Warehouse'}
            </button>
          </>
        }
      >
        <form id="warehouse-form" onSubmit={handleSaveWarehouse} noValidate className="space-y-4">
          {Object.keys(formErrors).length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted fields before saving.</span>
            </div>
          )}

          <div>
            <label htmlFor="wh-name" className="block text-xs font-medium text-slate-700">
              Warehouse Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="wh-name"
              type="text"
              value={formValues.name}
              onChange={(e) => setFormValues((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Southwest Fulfillment Hub"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                formErrors.name
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
              }`}
            />
            {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wh-code" className="block text-xs font-medium text-slate-700">
                Warehouse Code <span className="text-rose-500">*</span>
              </label>
              <input
                id="wh-code"
                type="text"
                value={formValues.code}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. WH-06"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.code
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.code && <p className="mt-1 text-xs text-rose-600">{formErrors.code}</p>}
            </div>

            <div>
              <label htmlFor="wh-status" className="block text-xs font-medium text-slate-700">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                id="wh-status"
                value={formValues.status}
                onChange={(e) => setFormValues((prev) => ({ ...prev, status: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {WAREHOUSE_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wh-location" className="block text-xs font-medium text-slate-700">
                Location <span className="text-rose-500">*</span>
              </label>
              <input
                id="wh-location"
                type="text"
                value={formValues.location}
                onChange={(e) => setFormValues((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="e.g. Phoenix, AZ"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.location
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.location && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.location}</p>
              )}
            </div>

            <div>
              <label htmlFor="wh-capacity" className="block text-xs font-medium text-slate-700">
                Total Capacity (Units) <span className="text-rose-500">*</span>
              </label>
              <input
                id="wh-capacity"
                type="number"
                step="1"
                min="1"
                value={formValues.totalCapacity}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, totalCapacity: e.target.value }))
                }
                placeholder="10000"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.totalCapacity
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.totalCapacity && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.totalCapacity}</p>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* 6. Warehouse Details Modal */}
      <Modal
        isOpen={Boolean(selectedWarehouse)}
        onClose={() => setSelectedWarehouseId(null)}
        title={selectedWarehouse ? `${selectedWarehouse.name} (${selectedWarehouse.code})` : ''}
        description={selectedWarehouse?.location}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedWarehouseId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Close
            </button>
            {selectedWarehouse && (
              <button
                type="button"
                onClick={() => {
                  const target = selectedWarehouse;
                  setSelectedWarehouseId(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
              >
                Edit Warehouse
              </button>
            )}
          </>
        }
      >
        {selectedWarehouse && (() => {
          const metrics = getUtilizationMetrics(selectedWarehouse);
          return (
            <div className="space-y-5">
              {/* Warehouse Info */}
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-500">Status</p>
                  <div className="mt-1">
                    <StatusBadge
                      status={selectedWarehouse.status}
                      variant={WAREHOUSE_STATUS_VARIANTS[selectedWarehouse.status]}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-slate-500">Facility Lead</p>
                  <p className="mt-1 font-medium text-slate-900">{selectedWarehouse.manager}</p>
                </div>
                <div>
                  <p className="text-slate-500">Storage Zones</p>
                  <p className="mt-1 font-medium text-slate-900 tabular-nums">
                    {selectedWarehouse.zones} zones
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Last Audit</p>
                  <p className="mt-1 font-medium text-slate-900">{selectedWarehouse.lastAudit}</p>
                </div>
              </div>

              {/* Capacity Utilization */}
              <div className="rounded-xl border border-slate-200/90 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Capacity Utilization</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {metrics.percent}% occupied
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${getBarColorClass(metrics.percent)}`}
                    style={{ width: `${metrics.percent}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Total Capacity</p>
                    <p className="font-semibold text-slate-900 tabular-nums">
                      {formatUnits(metrics.total)} units
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Used Capacity</p>
                    <p className="font-semibold text-slate-900 tabular-nums">
                      {formatUnits(metrics.used)} units
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Available Capacity</p>
                    <p className="font-semibold text-emerald-700 tabular-nums">
                      {formatUnits(metrics.available)} units
                    </p>
                  </div>
                </div>
              </div>

              {/* Sample Inventory Summary */}
              <div>
                <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  Inventory Summary
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-slate-500">SKUs Stored</p>
                    <p className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">
                      {selectedWarehouse.inventorySummary.totalSkus}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-slate-500">Low Stock SKUs</p>
                    <p className="mt-0.5 text-base font-semibold text-amber-700 tabular-nums">
                      {selectedWarehouse.inventorySummary.lowStockSkus}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-slate-500">Outbound Ready</p>
                    <p className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">
                      {formatUnits(selectedWarehouse.inventorySummary.outboundReady)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Sample Products Stored */}
              <div>
                <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  Sample Stored Products
                </h3>
                {selectedWarehouse.storedProducts.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border border-slate-200/90">
                    <table className="min-w-full divide-y divide-slate-200/80 text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-3.5 py-2 text-left font-medium text-slate-500">SKU</th>
                          <th className="px-3.5 py-2 text-left font-medium text-slate-500">
                            Product
                          </th>
                          <th className="px-3.5 py-2 text-left font-medium text-slate-500">Bin</th>
                          <th className="px-3.5 py-2 text-right font-medium text-slate-500">
                            Quantity
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 bg-white">
                        {selectedWarehouse.storedProducts.map((item) => (
                          <tr key={item.sku}>
                            <td className="px-3.5 py-2 font-mono text-slate-600">{item.sku}</td>
                            <td className="px-3.5 py-2 font-medium text-slate-900">{item.name}</td>
                            <td className="px-3.5 py-2 text-slate-500">{item.bin}</td>
                            <td className="px-3.5 py-2 text-right font-medium text-slate-900 tabular-nums">
                              {formatUnits(item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                    No sample products assigned to this facility yet.
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingWarehouse)}
        onClose={() => setDeletingWarehouse(null)}
        title="Delete Warehouse"
        description="This action removes the facility from your active session list."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingWarehouse(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              Delete Warehouse
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">{deletingWarehouse?.name}</span> (
          <span className="font-mono text-slate-800">{deletingWarehouse?.code}</span>)?
        </p>
      </Modal>
    </div>
  );
}
