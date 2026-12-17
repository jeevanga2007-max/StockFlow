import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Eye,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  INITIAL_PURCHASE_ORDERS,
  PO_PRODUCT_CATALOG,
  PO_STATUS_OPTIONS,
  PO_STATUS_VARIANTS,
  PO_SUPPLIERS,
  calculateOrderTotal,
  calculateOrderUnits,
} from '../data/purchaseOrdersData.js';

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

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

function createEmptyLineItem() {
  const firstProduct = PO_PRODUCT_CATALOG[0];
  return {
    rowKey: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sku: firstProduct.sku,
    name: firstProduct.name,
    quantity: '10',
    unitPrice: String(firstProduct.defaultPrice),
  };
}

function createEmptyForm() {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  return {
    supplierId: PO_SUPPLIERS[0].id,
    orderDate: today,
    expectedDelivery: nextWeek,
    status: 'pending',
    notes: '',
    items: [createEmptyLineItem()],
  };
}

export default function PurchaseOrdersPage() {
  const outletContext = useOutletContext() || {};
  const [orders, setOrders] = useState(INITIAL_PURCHASE_ORDERS);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [formValues, setFormValues] = useState(createEmptyForm);
  const [formErrors, setFormErrors] = useState({});

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const supplierMap = useMemo(
    () => Object.fromEntries(PO_SUPPLIERS.map((s) => [s.id, s])),
    []
  );

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === 'pending').length;
    const approved = orders.filter((o) => o.status === 'approved').length;
    const totalValue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + calculateOrderTotal(o.items), 0);

    return { total, pending, approved, totalValue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const supplier = supplierMap[order.supplierId];
      const supplierName = supplier?.name?.toLowerCase() || '';
      const matchesSearch =
        !effectiveQuery ||
        order.poNumber.toLowerCase().includes(effectiveQuery) ||
        supplierName.includes(effectiveQuery);
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, supplierMap, effectiveQuery, statusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const formSubtotal = useMemo(
    () => calculateOrderTotal(formValues.items),
    [formValues.items]
  );

  const generateNextPoNumber = () => {
    const maxNum = orders.reduce((max, o) => {
      const match = String(o.poNumber).match(/(\d+)$/);
      return Math.max(max, match ? Number(match[1]) : 100);
    }, 100);
    return `PO-2026-${maxNum + 1}`;
  };

  const openCreateModal = () => {
    setEditingOrder(null);
    setFormValues(createEmptyForm());
    setFormErrors({});
    setIsFormOpen(true);
  };

  const openEditModal = (order) => {
    setEditingOrder(order);
    setFormValues({
      supplierId: order.supplierId,
      orderDate: order.orderDate,
      expectedDelivery: order.expectedDelivery,
      status: order.status,
      notes: order.notes || '',
      items: order.items.map((item, idx) => ({
        rowKey: `edit-${order.id}-${idx}`,
        sku: item.sku,
        name: item.name,
        quantity: String(item.quantity),
        unitPrice: String(item.unitPrice),
      })),
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleProductChange = (rowKey, selectedSku) => {
    const catalogItem = PO_PRODUCT_CATALOG.find((p) => p.sku === selectedSku);
    if (!catalogItem) return;

    setFormValues((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.rowKey === rowKey
          ? {
              ...item,
              sku: catalogItem.sku,
              name: catalogItem.name,
              unitPrice: String(catalogItem.defaultPrice),
            }
          : item
      ),
    }));
  };

  const handleItemFieldChange = (rowKey, field, value) => {
    setFormValues((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.rowKey === rowKey ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleAddLineItem = () => {
    setFormValues((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyLineItem()],
    }));
  };

  const handleRemoveLineItem = (rowKey) => {
    setFormValues((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((item) => item.rowKey !== rowKey),
      };
    });
  };

  const validateForm = () => {
    const errors = {};

    if (!formValues.supplierId) {
      errors.supplierId = 'Select a supplier.';
    }
    if (!formValues.orderDate) {
      errors.orderDate = 'Order date is required.';
    }
    if (!formValues.expectedDelivery) {
      errors.expectedDelivery = 'Expected delivery date is required.';
    } else if (
      formValues.orderDate &&
      formValues.expectedDelivery < formValues.orderDate
    ) {
      errors.expectedDelivery = 'Expected delivery cannot be earlier than order date.';
    }

    const lineErrors = {};
    formValues.items.forEach((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      if (!item.sku) {
        lineErrors[item.rowKey] = 'Select a product.';
      } else if (Number.isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
        lineErrors[item.rowKey] = 'Quantity must be a whole number of at least 1.';
      } else if (Number.isNaN(price) || price <= 0) {
        lineErrors[item.rowKey] = 'Unit price must be greater than $0.00.';
      }
    });

    if (Object.keys(lineErrors).length > 0) {
      errors.lineItems = lineErrors;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveOrder = (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const cleanItems = formValues.items.map((item) => ({
      sku: item.sku,
      name: item.name,
      quantity: Number(item.quantity),
      unitPrice: Number(Number(item.unitPrice).toFixed(2)),
    }));

    const payload = {
      supplierId: formValues.supplierId,
      orderDate: formValues.orderDate,
      expectedDelivery: formValues.expectedDelivery,
      status: formValues.status,
      notes: formValues.notes.trim(),
      items: cleanItems,
    };

    if (editingOrder) {
      setOrders((prev) =>
        prev.map((o) => (o.id === editingOrder.id ? { ...o, ...payload } : o))
      );
      setFeedback({
        type: 'success',
        message: `Updated ${editingOrder.poNumber}.`,
      });
    } else {
      const poNumber = generateNextPoNumber();
      const newOrder = {
        id: `po-${Date.now()}`,
        poNumber,
        ...payload,
      };
      setOrders((prev) => [newOrder, ...prev]);
      setFeedback({
        type: 'success',
        message: `Created purchase order ${poNumber}.`,
      });
    }

    setIsFormOpen(false);
    setEditingOrder(null);
  };

  const handleStatusChange = (orderId, nextStatus) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === nextStatus) return;

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
    const label =
      PO_STATUS_OPTIONS.find((opt) => opt.value === nextStatus)?.label || nextStatus;
    setFeedback({
      type: 'success',
      message: `${target.poNumber} status updated to ${label}.`,
    });
  };

  const handleCancelOrder = () => {
    if (!deletingOrder) return;
    handleStatusChange(deletingOrder.id, 'cancelled');
    setDeletingOrder(null);
  };

  const handleDeleteOrder = () => {
    if (!deletingOrder) return;
    if (selectedOrderId === deletingOrder.id) {
      setSelectedOrderId(null);
    }
    setOrders((prev) => prev.filter((o) => o.id !== deletingOrder.id));
    setFeedback({
      type: 'success',
      message: `Deleted purchase order ${deletingOrder.poNumber}.`,
    });
    setDeletingOrder(null);
  };

  const columns = [
    {
      key: 'poNumber',
      header: 'PO Number',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.poNumber}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (row) => {
        const supplier = supplierMap[row.supplierId];
        return (
          <div>
            <p className="font-medium text-slate-900">
              {supplier?.name || row.supplierId}
            </p>
            <p className="text-xs text-slate-400">{supplier?.location || 'Supplier'}</p>
          </div>
        );
      },
    },
    {
      key: 'orderDate',
      header: 'Order Date',
      render: (row) => <span className="text-slate-600">{formatDate(row.orderDate)}</span>,
    },
    {
      key: 'expectedDelivery',
      header: 'Expected Delivery',
      render: (row) => (
        <span className="text-slate-600">{formatDate(row.expectedDelivery)}</span>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => (
        <span className="text-slate-700 tabular-nums">
          {row.items.length} {row.items.length === 1 ? 'line' : 'lines'} ·{' '}
          {calculateOrderUnits(row.items).toLocaleString('en-US')} units
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatCurrency(calculateOrderTotal(row.items))}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={row.status} variant={PO_STATUS_VARIANTS[row.status]} />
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
              setSelectedOrderId(row.id);
            }}
            aria-label={`View details for ${row.poNumber}`}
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
            aria-label={`Edit ${row.poNumber}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingOrder(row);
            }}
            aria-label={`Cancel or delete ${row.poNumber}`}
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
        title="Purchase Orders"
        description="Manage supplier purchases and incoming stock."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Orders & Logistics' },
          { label: 'Purchase Orders' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Purchase Order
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
      <section aria-label="Purchase order summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Purchase Orders"
          value={summary.total}
          icon={ClipboardList}
          subtitle="all procurement records"
        />
        <StatCard
          label="Pending Orders"
          value={summary.pending}
          icon={Clock}
          subtitle="awaiting approval"
        />
        <StatCard
          label="Approved Orders"
          value={summary.approved}
          icon={CheckCircle2}
          subtitle="scheduled for inbound delivery"
        />
        <StatCard
          label="Total Purchase Value"
          value={`$${Math.round(summary.totalValue).toLocaleString('en-US')}`}
          icon={DollarSign}
          subtitle="excluding cancelled orders"
        />
      </section>

      {/* 3. Purchase Order Table & Controls */}
      <section aria-label="Purchase orders list" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by PO number or supplier..."
            size="sm"
            className="w-full sm:w-80"
            ariaLabel="Search purchase orders by PO number or supplier"
          />

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter purchase orders by status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Statuses</option>
              {PO_STATUS_OPTIONS.map((option) => (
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
          data={filteredOrders}
          onRowClick={(row) => setSelectedOrderId(row.id)}
          emptyTitle="No purchase orders found"
          emptyDescription="Adjust your search query or status filter to view orders."
        />
      </section>

      {/* 5. Create / Edit Purchase Order Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingOrder(null);
        }}
        title={editingOrder ? `Edit ${editingOrder.poNumber}` : 'Create Purchase Order'}
        description={
          editingOrder
            ? 'Modify supplier, delivery schedule, line items, or order status.'
            : 'Create an inbound replenishment order for an approved supplier.'
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingOrder(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="po-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {editingOrder ? 'Save Changes' : 'Create Purchase Order'}
            </button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleSaveOrder} noValidate className="space-y-5">
          {(formErrors.supplierId ||
            formErrors.orderDate ||
            formErrors.expectedDelivery ||
            formErrors.lineItems) && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted order fields and line items.</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="po-supplier" className="block text-xs font-medium text-slate-700">
                Select Supplier <span className="text-rose-500">*</span>
              </label>
              <select
                id="po-supplier"
                value={formValues.supplierId}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, supplierId: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {PO_SUPPLIERS.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name} ({supplier.id})
                  </option>
                ))}
              </select>
              {formErrors.supplierId && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.supplierId}</p>
              )}
            </div>

            <div>
              <label htmlFor="po-status" className="block text-xs font-medium text-slate-700">
                Order Status
              </label>
              <select
                id="po-status"
                value={formValues.status}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, status: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {PO_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="po-order-date" className="block text-xs font-medium text-slate-700">
                Order Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="po-order-date"
                type="date"
                value={formValues.orderDate}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, orderDate: e.target.value }))
                }
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.orderDate
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.orderDate && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.orderDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="po-delivery-date" className="block text-xs font-medium text-slate-700">
                Expected Delivery Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="po-delivery-date"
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

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Order Line Items
              </span>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Product
              </button>
            </div>

            <div className="space-y-2.5">
              {formValues.items.map((item) => {
                const lineSubtotal =
                  (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                const lineError = formErrors.lineItems?.[item.rowKey];

                return (
                  <div
                    key={item.rowKey}
                    className={`rounded-xl border p-3 ${
                      lineError
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-slate-200/90 bg-slate-50/60'
                    }`}
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-slate-500">
                          Product
                        </label>
                        <select
                          value={item.sku}
                          onChange={(e) => handleProductChange(item.rowKey, e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        >
                          {PO_PRODUCT_CATALOG.map((product) => (
                            <option key={product.sku} value={product.sku}>
                              {product.name} ({product.sku})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-500">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemFieldChange(item.rowKey, 'quantity', e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-500">
                          Unit Price ($)
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) =>
                            handleItemFieldChange(item.rowKey, 'unitPrice', e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                        <div className="text-right">
                          <p className="text-[11px] text-slate-400">Subtotal</p>
                          <p className="text-xs font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(lineSubtotal)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={formValues.items.length <= 1}
                          onClick={() => handleRemoveLineItem(item.rowKey)}
                          aria-label="Remove line item"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {lineError && (
                      <p className="mt-1.5 text-xs text-rose-600">{lineError}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-3 text-xs">
              <div className="text-slate-600">
                <span className="font-medium text-slate-800">{formValues.items.length}</span>{' '}
                {formValues.items.length === 1 ? 'product line' : 'product lines'} ·{' '}
                <span className="font-medium text-slate-800 tabular-nums">
                  {calculateOrderUnits(formValues.items).toLocaleString('en-US')}
                </span>{' '}
                total units
              </div>
              <div className="text-right">
                <span className="mr-2 text-slate-500">Order Total:</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(formSubtotal)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="po-notes" className="block text-xs font-medium text-slate-700">
              Notes (Optional)
            </label>
            <textarea
              id="po-notes"
              rows={2}
              value={formValues.notes}
              onChange={(e) => setFormValues((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Receiving dock instructions, packaging requirements, or payment terms..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
        </form>
      </Modal>

      {/* 6. Purchase Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `${selectedOrder.poNumber}` : ''}
        description={
          selectedOrder
            ? `Ordered ${formatDate(selectedOrder.orderDate)} · Expected ${formatDate(
                selectedOrder.expectedDelivery
              )}`
            : ''
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Close
            </button>
            {selectedOrder && (
              <button
                type="button"
                onClick={() => {
                  const target = selectedOrder;
                  setSelectedOrderId(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
              >
                Edit Order
              </button>
            )}
          </>
        }
      >
        {selectedOrder && (() => {
          const supplier = supplierMap[selectedOrder.supplierId];
          const orderTotal = calculateOrderTotal(selectedOrder.items);
          return (
            <div className="space-y-5">
              {/* Status Bar & Quick Update */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-slate-500">Current Status:</span>
                  <StatusBadge
                    status={selectedOrder.status}
                    variant={PO_STATUS_VARIANTS[selectedOrder.status]}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="detail-po-status" className="text-xs font-medium text-slate-600">
                    Update status:
                  </label>
                  <select
                    id="detail-po-status"
                    value={selectedOrder.status}
                    onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    {PO_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Supplier Info */}
              <div className="rounded-xl border border-slate-200/90 p-4 text-xs">
                <h3 className="mb-2.5 font-semibold tracking-wide text-slate-700 uppercase">
                  Supplier Information
                </h3>
                {supplier ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-900">{supplier.name}</p>
                      <p className="text-slate-500">
                        Contact: {supplier.contactPerson} ({supplier.id})
                      </p>
                    </div>
                    <div className="space-y-1 text-slate-600">
                      <p className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {supplier.email}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {supplier.phone}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {supplier.location}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">{selectedOrder.supplierId}</p>
                )}
              </div>

              {/* Ordered Products Table */}
              <div>
                <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  Ordered Products
                </h3>
                <div className="overflow-hidden rounded-lg border border-slate-200/90">
                  <table className="min-w-full divide-y divide-slate-200/80 text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">SKU</th>
                        <th className="px-3.5 py-2 text-left font-medium text-slate-500">
                          Product
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium text-slate-500">Qty</th>
                        <th className="px-3.5 py-2 text-right font-medium text-slate-500">
                          Unit Price
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium text-slate-500">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 bg-white">
                      {selectedOrder.items.map((item, idx) => (
                        <tr key={`${item.sku}-${idx}`}>
                          <td className="px-3.5 py-2 font-mono text-slate-600">{item.sku}</td>
                          <td className="px-3.5 py-2 font-medium text-slate-900">{item.name}</td>
                          <td className="px-3.5 py-2 text-right text-slate-700 tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="px-3.5 py-2 text-right text-slate-700 tabular-nums">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="px-3.5 py-2 text-right font-medium text-slate-900 tabular-nums">
                            {formatCurrency(item.quantity * item.unitPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50/70">
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3.5 py-2.5 text-right font-semibold text-slate-700"
                        >
                          Total Amount
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(orderTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Notes: </span>
                  {selectedOrder.notes}
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Cancel / Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingOrder)}
        onClose={() => setDeletingOrder(null)}
        title={`Manage ${deletingOrder?.poNumber || ''}`}
        description="Cancel this purchase order or remove it from the active list."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingOrder(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Keep Order
            </button>
            {deletingOrder &&
              deletingOrder.status !== 'cancelled' &&
              deletingOrder.status !== 'received' && (
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
                >
                  Mark Cancelled
                </button>
              )}
            <button
              type="button"
              onClick={handleDeleteOrder}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              Delete PO
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Do you want to mark{' '}
          <span className="font-semibold text-slate-900">{deletingOrder?.poNumber}</span> as
          cancelled, or permanently delete it from this session?
        </p>
      </Modal>
    </div>
  );
}
