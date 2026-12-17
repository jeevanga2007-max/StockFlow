import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  PauseCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  INITIAL_SUPPLIERS,
  SUPPLIER_STATUS_OPTIONS,
  extractLocationFromAddress,
  getTotalPurchaseValue,
} from '../data/suppliersData.js';

const EMPTY_FORM = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  gstNumber: '',
  status: 'active',
};

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US')}`;
}

export default function SuppliersPage() {
  const outletContext = useOutletContext() || {};
  const [suppliers, setSuppliers] = useState(INITIAL_SUPPLIERS);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  const [deletingSupplier, setDeletingSupplier] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const total = suppliers.length;
    const active = suppliers.filter((s) => s.status === 'active').length;
    const inactive = suppliers.filter((s) => s.status === 'inactive').length;
    const recent = suppliers.filter((s) => s.isNew).length;

    return { total, active, inactive, recent };
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      const matchesSearch =
        !effectiveQuery ||
        supplier.name.toLowerCase().includes(effectiveQuery) ||
        supplier.id.toLowerCase().includes(effectiveQuery);
      const matchesStatus = statusFilter === 'all' || supplier.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [suppliers, effectiveQuery, statusFilter]);

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) || null,
    [suppliers, selectedSupplierId]
  );

  const generateNextSupplierId = () => {
    const maxNumeric = suppliers.reduce((max, s) => {
      const match = String(s.id).match(/(\d+)$/);
      const num = match ? Number(match[1]) : 100;
      return Math.max(max, num);
    }, 100);
    return `SUP-${maxNumeric + 1}`;
  };

  const openAddModal = () => {
    setEditingSupplier(null);
    setFormValues(EMPTY_FORM);
    setFormErrors({});
    setIsFormOpen(true);
  };

  const openEditModal = (supplier) => {
    setEditingSupplier(supplier);
    setFormValues({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      gstNumber: supplier.gstNumber,
      status: supplier.status,
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = formValues.name.trim();
    const trimmedContact = formValues.contactPerson.trim();
    const trimmedEmail = formValues.email.trim();
    const trimmedPhone = formValues.phone.trim();
    const trimmedAddress = formValues.address.trim();
    const trimmedGst = formValues.gstNumber.trim().toUpperCase();

    if (!trimmedName || trimmedName.length < 2) {
      errors.name = 'Supplier name must be at least 2 characters.';
    }

    if (!trimmedContact || trimmedContact.length < 2) {
      errors.contactPerson = 'Contact person name is required.';
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid business email address.';
    }

    if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 7) {
      errors.phone = 'Enter a valid phone number.';
    }

    if (!trimmedAddress || trimmedAddress.length < 5) {
      errors.address = 'Enter a complete business address.';
    }

    if (!trimmedGst || !/^[A-Z0-9-]{8,20}$/.test(trimmedGst)) {
      errors.gstNumber = 'Enter a valid GST / Tax ID (8–20 alphanumeric characters).';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveSupplier = (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const cleanAddress = formValues.address.trim();
    const payload = {
      name: formValues.name.trim(),
      contactPerson: formValues.contactPerson.trim(),
      email: formValues.email.trim(),
      phone: formValues.phone.trim(),
      address: cleanAddress,
      location: extractLocationFromAddress(cleanAddress),
      gstNumber: formValues.gstNumber.trim().toUpperCase(),
      status: formValues.status,
    };

    if (editingSupplier) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === editingSupplier.id ? { ...s, ...payload } : s))
      );
      setFeedback({
        type: 'success',
        message: `Updated supplier "${payload.name}" (${editingSupplier.id}).`,
      });
    } else {
      const newId = generateNextSupplierId();
      const newSupplier = {
        id: newId,
        isNew: true,
        purchaseOrders: [],
        ...payload,
      };
      setSuppliers((prev) => [newSupplier, ...prev]);
      setFeedback({
        type: 'success',
        message: `Added supplier "${payload.name}" (${newId}).`,
      });
    }

    setIsFormOpen(false);
    setEditingSupplier(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingSupplier) return;
    if (selectedSupplierId === deletingSupplier.id) {
      setSelectedSupplierId(null);
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== deletingSupplier.id));
    setFeedback({
      type: 'success',
      message: `Removed supplier "${deletingSupplier.name}" (${deletingSupplier.id}).`,
    });
    setDeletingSupplier(null);
  };

  const columns = [
    {
      key: 'name',
      header: 'Supplier Name',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{row.name}</span>
          {row.isNew && (
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
              New
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'id',
      header: 'Supplier ID',
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {row.id}
        </span>
      ),
    },
    {
      key: 'contactPerson',
      header: 'Contact Person',
      render: (row) => <span className="text-slate-700">{row.contactPerson}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => <span className="text-slate-600">{row.email}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-slate-600 tabular-nums">{row.phone}</span>,
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => <span className="text-slate-600">{row.location}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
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
              setSelectedSupplierId(row.id);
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
              setDeletingSupplier(row);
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
        title="Supplier Management"
        description="Manage suppliers and their business relationships."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Catalog & Stock' },
          { label: 'Supplier Management' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Supplier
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
      <section aria-label="Supplier summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Suppliers"
          value={summary.total}
          icon={Building2}
          subtitle="registered vendor partners"
        />
        <StatCard
          label="Active Suppliers"
          value={summary.active}
          icon={UserCheck}
          trend={`${summary.total > 0 ? Math.round((summary.active / summary.total) * 100) : 0}%`}
          trendDirection="up"
          subtitle="approved for purchase orders"
        />
        <StatCard
          label="Inactive Suppliers"
          value={summary.inactive}
          icon={PauseCircle}
          subtitle="paused or archived vendors"
        />
        <StatCard
          label="New Suppliers"
          value={summary.recent}
          icon={UserPlus}
          subtitle="recently onboarded"
        />
      </section>

      {/* 3. Supplier Table & Filters */}
      <section aria-label="Supplier directory" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by supplier name or ID..."
            size="sm"
            className="w-full sm:w-80"
            ariaLabel="Search suppliers by name or ID"
          />

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter suppliers by status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Statuses</option>
              {SUPPLIER_STATUS_OPTIONS.map((option) => (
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
          data={filteredSuppliers}
          onRowClick={(row) => setSelectedSupplierId(row.id)}
          emptyTitle="No matching suppliers"
          emptyDescription="Adjust your search query or status filter to view suppliers."
        />
      </section>

      {/* 4. Add / Edit Supplier Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingSupplier(null);
        }}
        title={editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
        description={
          editingSupplier
            ? `Update vendor contact and tax details for ${editingSupplier.id}.`
            : 'Onboard a new vendor partner to your StockFlow directory.'
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingSupplier(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="supplier-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {editingSupplier ? 'Save Changes' : 'Create Supplier'}
            </button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={handleSaveSupplier} noValidate className="space-y-4">
          {Object.keys(formErrors).length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted fields before saving.</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-name" className="block text-xs font-medium text-slate-700">
                Supplier Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="sup-name"
                type="text"
                value={formValues.name}
                onChange={(e) => setFormValues((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Apex Electronics Corp."
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.name
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="sup-contact" className="block text-xs font-medium text-slate-700">
                Contact Person <span className="text-rose-500">*</span>
              </label>
              <input
                id="sup-contact"
                type="text"
                value={formValues.contactPerson}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, contactPerson: e.target.value }))
                }
                placeholder="e.g. Vikram Mehta"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.contactPerson
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.contactPerson && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.contactPerson}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-email" className="block text-xs font-medium text-slate-700">
                Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="sup-email"
                type="email"
                value={formValues.email}
                onChange={(e) => setFormValues((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="vendor@company.com"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.email
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.email && <p className="mt-1 text-xs text-rose-600">{formErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="sup-phone" className="block text-xs font-medium text-slate-700">
                Phone <span className="text-rose-500">*</span>
              </label>
              <input
                id="sup-phone"
                type="text"
                value={formValues.phone}
                onChange={(e) => setFormValues((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+91 98204 51290"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.phone
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.phone && <p className="mt-1 text-xs text-rose-600">{formErrors.phone}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="sup-address" className="block text-xs font-medium text-slate-700">
              Address <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="sup-address"
              rows={2}
              value={formValues.address}
              onChange={(e) => setFormValues((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="Street, Industrial Zone, City, State ZIP"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                formErrors.address
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
              }`}
            />
            {formErrors.address && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.address}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-gst" className="block text-xs font-medium text-slate-700">
                GST Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="sup-gst"
                type="text"
                value={formValues.gstNumber}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, gstNumber: e.target.value.toUpperCase() }))
                }
                placeholder="27AABCA4821M1Z5"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.gstNumber
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.gstNumber && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.gstNumber}</p>
              )}
            </div>

            <div>
              <label htmlFor="sup-status" className="block text-xs font-medium text-slate-700">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                id="sup-status"
                value={formValues.status}
                onChange={(e) => setFormValues((prev) => ({ ...prev, status: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SUPPLIER_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* 6. Supplier Details Modal */}
      <Modal
        isOpen={Boolean(selectedSupplier)}
        onClose={() => setSelectedSupplierId(null)}
        title={selectedSupplier ? `${selectedSupplier.name} (${selectedSupplier.id})` : ''}
        description={
          selectedSupplier ? `Primary contact: ${selectedSupplier.contactPerson}` : ''
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedSupplierId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Close
            </button>
            {selectedSupplier && (
              <button
                type="button"
                onClick={() => {
                  const target = selectedSupplier;
                  setSelectedSupplierId(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
              >
                Edit Supplier
              </button>
            )}
          </>
        }
      >
        {selectedSupplier && (
          <div className="space-y-5">
            {/* Contact Information & Total Purchase Value */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">Contact Information</span>
                  <StatusBadge status={selectedSupplier.status} />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <p className="inline-flex items-center gap-2 text-slate-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{selectedSupplier.email}</span>
                  </p>
                  <p className="inline-flex items-center gap-2 text-slate-700 tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>{selectedSupplier.phone}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-slate-200/80 bg-white p-4">
                <p className="text-[11px] font-medium text-slate-500 uppercase">
                  Total Purchase Value
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(getTotalPurchaseValue(selectedSupplier))}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  across {selectedSupplier.purchaseOrders.length} purchase order
                  {selectedSupplier.purchaseOrders.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {/* Address & GST Details */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200/90 p-4 text-xs sm:grid-cols-3">
              <div className="sm:col-span-2">
                <p className="font-medium text-slate-500">Business Address</p>
                <p className="mt-1 inline-flex items-start gap-1.5 text-slate-800">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{selectedSupplier.address}</span>
                </p>
              </div>
              <div>
                <p className="font-medium text-slate-500">GST Number</p>
                <p className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 font-mono font-medium text-slate-800">
                  {selectedSupplier.gstNumber}
                </p>
              </div>
            </div>

            {/* Sample Purchase Order History */}
            <div>
              <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Purchase Order History
              </h3>
              {selectedSupplier.purchaseOrders.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-slate-200/90">
                  <table className="min-w-full divide-y divide-slate-200/80 text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">
                          PO Number
                        </th>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">Date</th>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">
                          Volume
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium text-slate-500">
                          Amount
                        </th>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 bg-white">
                      {selectedSupplier.purchaseOrders.map((po) => (
                        <tr key={po.id}>
                          <td className="px-3.5 py-2 font-medium text-slate-900">{po.id}</td>
                          <td className="px-3.5 py-2 text-slate-600">{po.date}</td>
                          <td className="px-3.5 py-2 text-slate-600">{po.items}</td>
                          <td className="px-3.5 py-2 text-right font-medium text-slate-900 tabular-nums">
                            {formatCurrency(po.amount)}
                          </td>
                          <td className="px-3.5 py-2">
                            <StatusBadge status={po.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  No purchase orders recorded for this supplier yet.
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingSupplier)}
        onClose={() => setDeletingSupplier(null)}
        title="Delete Supplier"
        description="This action removes the supplier from your active session directory."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingSupplier(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              Delete Supplier
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Are you sure you want to remove{' '}
          <span className="font-semibold text-slate-900">{deletingSupplier?.name}</span> (
          <span className="font-mono text-slate-800">{deletingSupplier?.id}</span>)?
        </p>
      </Modal>
    </div>
  );
}
