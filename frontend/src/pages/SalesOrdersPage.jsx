import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  PackageCheck,
  Pencil,
  Plus,
  ShoppingBag,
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
  INITIAL_SALES_ORDERS,
  SO_ORDER_STATUS_OPTIONS,
  SO_ORDER_STATUS_VARIANTS,
  SO_PAYMENT_METHODS,
  SO_PAYMENT_STATUS_OPTIONS,
  SO_PAYMENT_STATUS_VARIANTS,
  SO_PRODUCT_CATALOG,
  calculateSalesTotal,
  calculateSalesUnits,
} from '../data/salesOrdersData.js';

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
  const firstProduct = SO_PRODUCT_CATALOG[0];
  return {
    rowKey: `so-line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sku: firstProduct.sku,
    name: firstProduct.name,
    quantity: '10',
    unitPrice: String(firstProduct.defaultPrice),
  };
}

function createEmptyForm() {
  return {
    customerName: '',
    customerContact: '',
    orderDate: new Date().toISOString().slice(0, 10),
    paymentMethod: SO_PAYMENT_METHODS[0],
    paymentStatus: 'pending',
    orderStatus: 'pending',
    items: [createEmptyLineItem()],
  };
}

export default function SalesOrdersPage() {
  const outletContext = useOutletContext() || {};
  const [orders, setOrders] = useState(INITIAL_SALES_ORDERS);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [formValues, setFormValues] = useState(createEmptyForm);
  const [formErrors, setFormErrors] = useState({});

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.orderStatus === 'pending').length;
    const completed = orders.filter((o) => o.orderStatus === 'completed').length;
    const revenue = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + calculateSalesTotal(o.items), 0);

    return { total, pending, completed, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        !effectiveQuery ||
        order.orderId.toLowerCase().includes(effectiveQuery) ||
        order.customerName.toLowerCase().includes(effectiveQuery) ||
        order.customerContact.toLowerCase().includes(effectiveQuery);
      const matchesStatus = statusFilter === 'all' || order.orderStatus === statusFilter;
      const matchesPayment =
        paymentFilter === 'all' || order.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, effectiveQuery, statusFilter, paymentFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const formTotal = useMemo(
    () => calculateSalesTotal(formValues.items),
    [formValues.items]
  );

  const generateNextOrderId = () => {
    const maxNum = orders.reduce((max, o) => {
      const match = String(o.orderId).match(/(\d+)$/);
      return Math.max(max, match ? Number(match[1]) : 400);
    }, 400);
    return `SO-2026-${maxNum + 1}`;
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
      customerName: order.customerName,
      customerContact: order.customerContact,
      orderDate: order.orderDate,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      items: order.items.map((item, idx) => ({
        rowKey: `so-edit-${order.id}-${idx}`,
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
    const product = SO_PRODUCT_CATALOG.find((p) => p.sku === selectedSku);
    if (!product) return;

    setFormValues((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.rowKey === rowKey
          ? {
              ...item,
              sku: product.sku,
              name: product.name,
              unitPrice: String(product.defaultPrice),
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

    if (!formValues.customerName.trim() || formValues.customerName.trim().length < 2) {
      errors.customerName = 'Customer name must be at least 2 characters.';
    }
    if (!formValues.customerContact.trim() || formValues.customerContact.trim().length < 4) {
      errors.customerContact = 'Enter a customer email or phone contact.';
    }
    if (!formValues.orderDate) {
      errors.orderDate = 'Order date is required.';
    }

    const lineErrors = {};
    formValues.items.forEach((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      if (!item.sku) {
        lineErrors[item.rowKey] = 'Select a product.';
      } else if (Number.isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
        lineErrors[item.rowKey] = 'Quantity must be at least 1.';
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
      customerName: formValues.customerName.trim(),
      customerContact: formValues.customerContact.trim(),
      orderDate: formValues.orderDate,
      paymentMethod: formValues.paymentMethod,
      paymentStatus: formValues.paymentStatus,
      orderStatus: formValues.orderStatus,
      items: cleanItems,
    };

    if (editingOrder) {
      setOrders((prev) =>
        prev.map((o) => (o.id === editingOrder.id ? { ...o, ...payload } : o))
      );
      setFeedback({
        type: 'success',
        message: `Updated sales order ${editingOrder.orderId}.`,
      });
    } else {
      const orderId = generateNextOrderId();
      const newOrder = {
        id: `so-${Date.now()}`,
        orderId,
        ...payload,
      };
      setOrders((prev) => [newOrder, ...prev]);
      setFeedback({
        type: 'success',
        message: `Created sales order ${orderId} for ${payload.customerName}.`,
      });
    }

    setIsFormOpen(false);
    setEditingOrder(null);
  };

  const handleUpdateOrderField = (id, field, value) => {
    const target = orders.find((o) => o.id === id);
    if (!target || target[field] === value) return;

    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, [field]: value } : o))
    );
    setFeedback({
      type: 'success',
      message: `${target.orderId} updated.`,
    });
  };

  const handleCancelOrder = () => {
    if (!cancellingOrder) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === cancellingOrder.id
          ? {
              ...o,
              orderStatus: 'cancelled',
              paymentStatus: o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus,
            }
          : o
      )
    );
    setFeedback({
      type: 'success',
      message: `Cancelled sales order ${cancellingOrder.orderId}.`,
    });
    setCancellingOrder(null);
  };

  const columns = [
    {
      key: 'orderId',
      header: 'Order ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.orderId}
        </span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer Name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.customerName}</p>
          <p className="max-w-[220px] truncate text-xs text-slate-400">
            {row.customerContact}
          </p>
        </div>
      ),
    },
    {
      key: 'orderDate',
      header: 'Order Date',
      render: (row) => <span className="text-slate-600">{formatDate(row.orderDate)}</span>,
    },
    {
      key: 'items',
      header: 'Number of Items',
      render: (row) => (
        <span className="text-slate-700 tabular-nums">
          {row.items.length} {row.items.length === 1 ? 'item' : 'items'} ·{' '}
          {calculateSalesUnits(row.items).toLocaleString('en-US')} units
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatCurrency(calculateSalesTotal(row.items))}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      render: (row) => (
        <StatusBadge
          status={row.paymentStatus}
          variant={SO_PAYMENT_STATUS_VARIANTS[row.paymentStatus]}
        />
      ),
    },
    {
      key: 'orderStatus',
      header: 'Order Status',
      render: (row) => (
        <StatusBadge
          status={row.orderStatus}
          variant={SO_ORDER_STATUS_VARIANTS[row.orderStatus]}
        />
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
            aria-label={`View details for ${row.orderId}`}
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
            aria-label={`Edit ${row.orderId}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          {row.orderStatus !== 'cancelled' && row.orderStatus !== 'completed' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCancellingOrder(row);
              }}
              aria-label={`Cancel ${row.orderId}`}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <Ban className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    Boolean(effectiveQuery) || statusFilter !== 'all' || paymentFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Orders"
        description="Manage customer fulfillment, allocations, and order dispatch."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Orders & Logistics' },
          { label: 'Sales Orders' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Sales Order
          </button>
        }
      />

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

      {/* Summary Cards */}
      <section aria-label="Sales order summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={summary.total}
          icon={ShoppingBag}
          subtitle="customer sales orders"
        />
        <StatCard
          label="Pending Orders"
          value={summary.pending}
          icon={Clock}
          subtitle="awaiting dispatch"
        />
        <StatCard
          label="Completed Orders"
          value={summary.completed}
          icon={PackageCheck}
          subtitle="fulfilled & delivered"
        />
        <StatCard
          label="Total Sales Revenue"
          value={`$${Math.round(summary.revenue).toLocaleString('en-US')}`}
          icon={DollarSign}
          subtitle="excluding cancelled orders"
        />
      </section>

      {/* Sales Order Table & Controls */}
      <section aria-label="Sales orders table" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by order ID or customer name..."
            size="sm"
            className="w-full lg:w-80"
            ariaLabel="Search sales orders"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by order status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Order Statuses</option>
              {SO_ORDER_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Payment Statuses</option>
              {SO_PAYMENT_STATUS_OPTIONS.map((option) => (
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
                  setPaymentFilter('all');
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
          emptyTitle="No sales orders found"
          emptyDescription="Adjust your search query or status filters to view sales orders."
        />
      </section>

      {/* Create / Edit Sales Order Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingOrder(null);
        }}
        title={editingOrder ? `Edit ${editingOrder.orderId}` : 'Create Sales Order'}
        description={
          editingOrder
            ? 'Modify customer details, payment info, line items, or order status.'
            : 'Create a customer sales order and calculate totals automatically.'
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
              form="sales-order-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {editingOrder ? 'Save Changes' : 'Create Sales Order'}
            </button>
          </>
        }
      >
        <form id="sales-order-form" onSubmit={handleSaveOrder} noValidate className="space-y-5">
          {(formErrors.customerName ||
            formErrors.customerContact ||
            formErrors.orderDate ||
            formErrors.lineItems) && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted fields and product rows.</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="so-customer" className="block text-xs font-medium text-slate-700">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="so-customer"
                type="text"
                value={formValues.customerName}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, customerName: e.target.value }))
                }
                placeholder="e.g. Meridian Retail Group"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.customerName
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.customerName && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.customerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="so-contact" className="block text-xs font-medium text-slate-700">
                Customer Contact <span className="text-rose-500">*</span>
              </label>
              <input
                id="so-contact"
                type="text"
                value={formValues.customerContact}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, customerContact: e.target.value }))
                }
                placeholder="email@company.com · +1 (555) 012-3456"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.customerContact
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.customerContact && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.customerContact}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="so-payment-method" className="block text-xs font-medium text-slate-700">
                Payment Method
              </label>
              <select
                id="so-payment-method"
                value={formValues.paymentMethod}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, paymentMethod: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SO_PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="so-payment-status" className="block text-xs font-medium text-slate-700">
                Payment Status
              </label>
              <select
                id="so-payment-status"
                value={formValues.paymentStatus}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, paymentStatus: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SO_PAYMENT_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="so-order-status" className="block text-xs font-medium text-slate-700">
                Order Status
              </label>
              <select
                id="so-order-status"
                value={formValues.orderStatus}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, orderStatus: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {SO_ORDER_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Select Products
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
                          {SO_PRODUCT_CATALOG.map((product) => (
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
                          <p className="text-[11px] text-slate-400">Line Total</p>
                          <p className="text-xs font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(lineSubtotal)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={formValues.items.length <= 1}
                          onClick={() => handleRemoveLineItem(item.rowKey)}
                          aria-label="Remove product line"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {lineError && <p className="mt-1.5 text-xs text-rose-600">{lineError}</p>}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-3 text-xs">
              <div className="text-slate-600">
                <span className="font-medium text-slate-800">{formValues.items.length}</span>{' '}
                {formValues.items.length === 1 ? 'line item' : 'line items'} ·{' '}
                <span className="font-medium text-slate-800 tabular-nums">
                  {calculateSalesUnits(formValues.items).toLocaleString('en-US')}
                </span>{' '}
                units
              </div>
              <div className="text-right">
                <span className="mr-2 text-slate-500">Calculated Total:</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(formTotal)}
                </span>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `${selectedOrder.orderId}` : ''}
        description={
          selectedOrder
            ? `${selectedOrder.customerName} · Ordered ${formatDate(selectedOrder.orderDate)}`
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
        {selectedOrder && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-medium text-slate-500">Customer &amp; Contact</p>
                <p className="mt-1 font-semibold text-slate-900">{selectedOrder.customerName}</p>
                <p className="mt-0.5 text-slate-600">{selectedOrder.customerContact}</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Payment ({selectedOrder.paymentMethod})</span>
                  <StatusBadge
                    status={selectedOrder.paymentStatus}
                    variant={SO_PAYMENT_STATUS_VARIANTS[selectedOrder.paymentStatus]}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="detail-so-status" className="text-slate-500">
                    Order Status
                  </label>
                  <select
                    id="detail-so-status"
                    value={selectedOrder.orderStatus}
                    onChange={(e) =>
                      handleUpdateOrderField(selectedOrder.id, 'orderStatus', e.target.value)
                    }
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    {SO_ORDER_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Order Line Items
              </h3>
              <div className="overflow-hidden rounded-lg border border-slate-200/90">
                <table className="min-w-full divide-y divide-slate-200/80 text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3.5 py-2 text-left font-medium text-slate-500">SKU</th>
                      <th className="px-3.5 py-2 text-left font-medium text-slate-500">Product</th>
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
                        {formatCurrency(calculateSalesTotal(selectedOrder.items))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancellingOrder)}
        onClose={() => setCancellingOrder(null)}
        title={`Cancel ${cancellingOrder?.orderId || ''}`}
        description="This marks the customer order as cancelled."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancellingOrder(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Keep Order
            </button>
            <button
              type="button"
              onClick={handleCancelOrder}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              Cancel Order
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Are you sure you want to cancel{' '}
          <span className="font-semibold text-slate-900">{cancellingOrder?.orderId}</span> for{' '}
          <span className="font-semibold text-slate-900">{cancellingOrder?.customerName}</span>?
        </p>
      </Modal>
    </div>
  );
}
