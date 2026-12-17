import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  MapPin,
  PackageCheck,
  Plus,
  Truck,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  INITIAL_SHIPMENTS,
  SHIPMENT_CARRIERS,
  SHIPMENT_STATUS_OPTIONS,
  SHIPMENT_STATUS_VARIANTS,
} from '../data/shipmentsData.js';

function formatDate(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function createEmptyForm() {
  const today = new Date().toISOString().slice(0, 10);
  const eta = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  return {
    orderId: '',
    origin: 'Central Distribution Center (WH-02)',
    destination: '',
    carrier: SHIPMENT_CARRIERS[0],
    dispatchDate: today,
    expectedDelivery: eta,
    status: 'processing',
    weight: '',
    notes: '',
  };
}

export default function ShipmentsPage() {
  const outletContext = useOutletContext() || {};
  const [shipments, setShipments] = useState(INITIAL_SHIPMENTS);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formValues, setFormValues] = useState(createEmptyForm);
  const [formErrors, setFormErrors] = useState({});

  const [selectedShipmentId, setSelectedShipmentId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const total = shipments.length;
    const inTransit = shipments.filter((s) => s.status === 'in_transit').length;
    const delivered = shipments.filter((s) => s.status === 'delivered').length;
    const delayed = shipments.filter((s) => s.status === 'delayed').length;
    return { total, inTransit, delivered, delayed };
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    return shipments.filter((shipment) => {
      const matchesSearch =
        !effectiveQuery ||
        shipment.trackingId.toLowerCase().includes(effectiveQuery) ||
        shipment.orderId.toLowerCase().includes(effectiveQuery) ||
        shipment.destination.toLowerCase().includes(effectiveQuery) ||
        shipment.carrier.toLowerCase().includes(effectiveQuery);
      const matchesStatus = statusFilter === 'all' || shipment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [shipments, effectiveQuery, statusFilter]);

  const selectedShipment = useMemo(
    () => shipments.find((s) => s.id === selectedShipmentId) || null,
    [shipments, selectedShipmentId]
  );

  const generateNextTrackingId = () => {
    const maxNum = shipments.reduce((max, s) => {
      const match = String(s.trackingId).match(/(\d+)$/);
      return Math.max(max, match ? Number(match[1]) : 884000);
    }, 884000);
    return `TRK-${maxNum + 1}`;
  };

  const openCreateModal = () => {
    setFormValues(createEmptyForm());
    setFormErrors({});
    setIsCreateOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formValues.orderId.trim()) {
      errors.orderId = 'Order ID is required (e.g., SO-2026-493).';
    }
    if (!formValues.destination.trim() || formValues.destination.trim().length < 2) {
      errors.destination = 'Destination city/address is required.';
    }
    if (!formValues.dispatchDate) {
      errors.dispatchDate = 'Dispatch date is required.';
    }
    if (!formValues.expectedDelivery) {
      errors.expectedDelivery = 'Expected delivery date is required.';
    } else if (
      formValues.dispatchDate &&
      formValues.expectedDelivery < formValues.dispatchDate
    ) {
      errors.expectedDelivery = 'Expected delivery cannot be before dispatch date.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateShipment = (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const trackingId = generateNextTrackingId();
    const newShipment = {
      id: `shp-${Date.now()}`,
      trackingId,
      orderId: formValues.orderId.trim().toUpperCase(),
      origin: formValues.origin,
      destination: formValues.destination.trim(),
      carrier: formValues.carrier,
      dispatchDate: formValues.dispatchDate,
      expectedDelivery: formValues.expectedDelivery,
      status: formValues.status,
      weight: formValues.weight.trim() || '50 kg',
      notes: formValues.notes.trim(),
    };

    setShipments((prev) => [newShipment, ...prev]);
    setFeedback({
      type: 'success',
      message: `Created shipment ${trackingId} for ${newShipment.orderId}.`,
    });
    setIsCreateOpen(false);
  };

  const handleStatusChange = (shipmentId, nextStatus) => {
    const target = shipments.find((s) => s.id === shipmentId);
    if (!target || target.status === nextStatus) return;

    setShipments((prev) =>
      prev.map((s) => (s.id === shipmentId ? { ...s, status: nextStatus } : s))
    );
    const label =
      SHIPMENT_STATUS_OPTIONS.find((opt) => opt.value === nextStatus)?.label || nextStatus;
    setFeedback({
      type: 'success',
      message: `${target.trackingId} status updated to ${label}.`,
    });
  };

  const columns = [
    {
      key: 'trackingId',
      header: 'Tracking ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.trackingId}
        </span>
      ),
    },
    {
      key: 'orderId',
      header: 'Order ID',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700">{row.orderId}</span>
      ),
    },
    {
      key: 'destination',
      header: 'Destination',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.destination}</p>
          <p className="text-xs text-slate-400">From {row.origin}</p>
        </div>
      ),
    },
    {
      key: 'carrier',
      header: 'Carrier',
      render: (row) => <span className="text-slate-700">{row.carrier}</span>,
    },
    {
      key: 'dispatchDate',
      header: 'Dispatch Date',
      render: (row) => <span className="text-slate-600">{formatDate(row.dispatchDate)}</span>,
    },
    {
      key: 'expectedDelivery',
      header: 'Expected Delivery',
      render: (row) => (
        <span className="text-slate-600">{formatDate(row.expectedDelivery)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status}
          variant={SHIPMENT_STATUS_VARIANTS[row.status]}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedShipmentId(row.id);
          }}
          aria-label={`View details for ${row.trackingId}`}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-indigo-600"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Details
        </button>
      ),
    },
  ];

  const hasActiveFilters = Boolean(effectiveQuery) || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipment Tracking"
        description="Follow carrier milestones, ETAs, and delivery exceptions."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Orders & Logistics' },
          { label: 'Shipment Tracking' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Shipment
          </button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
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

      {/* Summary Cards */}
      <section aria-label="Shipment summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Shipments"
          value={summary.total}
          icon={Truck}
          subtitle="active & completed dispatches"
        />
        <StatCard
          label="In Transit"
          value={summary.inTransit}
          icon={MapPin}
          subtitle="currently with carrier"
        />
        <StatCard
          label="Delivered"
          value={summary.delivered}
          icon={PackageCheck}
          subtitle="confirmed arrivals"
        />
        <StatCard
          label="Delayed"
          value={summary.delayed}
          icon={AlertTriangle}
          trend={summary.delayed > 0 ? 'Exception' : 'On time'}
          trendDirection={summary.delayed > 0 ? 'down' : 'up'}
          subtitle="requires carrier follow-up"
        />
      </section>

      {/* Shipment Table & Filters */}
      <section aria-label="Shipment directory" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search tracking ID, order ID, destination, or carrier..."
            size="sm"
            className="w-full sm:w-80"
            ariaLabel="Search shipments"
          />

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter shipments by status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Statuses</option>
              {SHIPMENT_STATUS_OPTIONS.map((option) => (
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
          data={filteredShipments}
          onRowClick={(row) => setSelectedShipmentId(row.id)}
          emptyTitle="No matching shipments"
          emptyDescription="Adjust your search query or status filter to view shipments."
        />
      </section>

      {/* Create Shipment Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Shipment"
        description="Schedule a carrier dispatch for an existing customer or transfer order."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-shipment-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Create Shipment
            </button>
          </>
        }
      >
        <form id="create-shipment-form" onSubmit={handleCreateShipment} noValidate className="space-y-4">
          {Object.keys(formErrors).length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted shipment fields.</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="shp-order-id" className="block text-xs font-medium text-slate-700">
                Order ID <span className="text-rose-500">*</span>
              </label>
              <input
                id="shp-order-id"
                type="text"
                value={formValues.orderId}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, orderId: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. SO-2026-493"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.orderId
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.orderId && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.orderId}</p>
              )}
            </div>

            <div>
              <label htmlFor="shp-carrier" className="block text-xs font-medium text-slate-700">
                Carrier
              </label>
              <select
                id="shp-carrier"
                value={formValues.carrier}
                onChange={(e) => setFormValues((prev) => ({ ...prev, carrier: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SHIPMENT_CARRIERS.map((carrier) => (
                  <option key={carrier} value={carrier}>
                    {carrier}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="shp-dest" className="block text-xs font-medium text-slate-700">
                Destination <span className="text-rose-500">*</span>
              </label>
              <input
                id="shp-dest"
                type="text"
                value={formValues.destination}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, destination: e.target.value }))
                }
                placeholder="e.g. Denver, CO"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.destination
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.destination && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.destination}</p>
              )}
            </div>

            <div>
              <label htmlFor="shp-status" className="block text-xs font-medium text-slate-700">
                Initial Status
              </label>
              <select
                id="shp-status"
                value={formValues.status}
                onChange={(e) => setFormValues((prev) => ({ ...prev, status: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SHIPMENT_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="shp-dispatch" className="block text-xs font-medium text-slate-700">
                Dispatch Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="shp-dispatch"
                type="date"
                value={formValues.dispatchDate}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, dispatchDate: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>

            <div>
              <label htmlFor="shp-eta" className="block text-xs font-medium text-slate-700">
                Expected Delivery <span className="text-rose-500">*</span>
              </label>
              <input
                id="shp-eta"
                type="date"
                value={formValues.expectedDelivery}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, expectedDelivery: e.target.value }))
                }
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.expectedDelivery
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.expectedDelivery && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.expectedDelivery}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="shp-notes" className="block text-xs font-medium text-slate-700">
              Notes (Optional)
            </label>
            <input
              id="shp-notes"
              type="text"
              value={formValues.notes}
              onChange={(e) => setFormValues((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Handling instructions or dock notes"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
        </form>
      </Modal>

      {/* Shipment Details Modal */}
      <Modal
        isOpen={Boolean(selectedShipment)}
        onClose={() => setSelectedShipmentId(null)}
        title={selectedShipment ? `${selectedShipment.trackingId}` : ''}
        description={
          selectedShipment
            ? `Order ${selectedShipment.orderId} · ${selectedShipment.carrier}`
            : ''
        }
        size="md"
        footer={
          <button
            type="button"
            onClick={() => setSelectedShipmentId(null)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Close
          </button>
        }
      >
        {selectedShipment && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-slate-500">Status:</span>
                <StatusBadge
                  status={selectedShipment.status}
                  variant={SHIPMENT_STATUS_VARIANTS[selectedShipment.status]}
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="detail-shp-status" className="text-xs font-medium text-slate-600">
                  Update:
                </label>
                <select
                  id="detail-shp-status"
                  value={selectedShipment.status}
                  onChange={(e) => handleStatusChange(selectedShipment.id, e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  {SHIPMENT_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200/90 p-4 text-xs">
              <div>
                <dt className="text-slate-500">Origin Hub</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedShipment.origin}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Destination</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedShipment.destination}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Dispatch Date</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatDate(selectedShipment.dispatchDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Expected Delivery</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatDate(selectedShipment.expectedDelivery)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Carrier</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedShipment.carrier}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Shipment Weight</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedShipment.weight}</dd>
              </div>
            </dl>

            {selectedShipment.notes && (
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-600">
                <span className="font-medium text-slate-800">Notes: </span>
                {selectedShipment.notes}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
