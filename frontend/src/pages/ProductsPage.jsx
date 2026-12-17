import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Package,
  PackageCheck,
  Pencil,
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
  INITIAL_PRODUCTS,
  PRODUCT_CATEGORIES,
  deriveProductStatus,
} from '../data/productsData.js';

const PAGE_SIZE = 6;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
  { value: 'inactive', label: 'Inactive' },
];

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: PRODUCT_CATEGORIES[0],
  unitPrice: '',
  reorderLevel: '',
  isActive: true,
};

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function SortableHeader({ label, sortKey, currentSort, onSort, align = 'left' }) {
  const isActive = currentSort.key === sortKey;
  const Icon = !isActive
    ? ArrowUpDown
    : currentSort.direction === 'asc'
      ? ArrowUp
      : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={`inline-flex items-center gap-1 font-medium uppercase tracking-wider transition-colors hover:text-slate-900 ${
        align === 'right' ? 'flex-row-reverse' : ''
      } ${isActive ? 'text-indigo-600' : 'text-slate-500'}`}
    >
      <span>{label}</span>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );
}

export default function ProductsPage() {
  const outletContext = useOutletContext() || {};
  const [products, setProducts] = useState(INITIAL_PRODUCTS);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  const [deletingProduct, setDeletingProduct] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const total = products.length;
    const active = products.filter((item) => item.isActive).length;
    const categories = new Set(products.map((item) => item.category)).size;
    const lowStock = products.filter(
      (item) => item.isActive && item.availableStock <= item.reorderLevel
    ).length;

    return { total, active, categories, lowStock };
  }, [products]);

  const filteredAndSorted = useMemo(() => {
    const filtered = products.filter((product) => {
      const status = deriveProductStatus(product);
      const matchesSearch =
        !effectiveQuery ||
        product.name.toLowerCase().includes(effectiveQuery) ||
        product.sku.toLowerCase().includes(effectiveQuery);
      const matchesCategory =
        categoryFilter === 'all' || product.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });

    const sorted = [...filtered].sort((a, b) => {
      const { key, direction } = sortConfig;
      const factor = direction === 'asc' ? 1 : -1;

      if (key === 'unitPrice' || key === 'availableStock') {
        return (a[key] - b[key]) * factor;
      }

      const valA = key === 'status' ? deriveProductStatus(a) : String(a[key] ?? '');
      const valB = key === 'status' ? deriveProductStatus(b) : String(b[key] ?? '');
      return valA.localeCompare(valB) * factor;
    });

    return sorted;
  }, [products, effectiveQuery, categoryFilter, statusFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, safePage]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormValues(EMPTY_FORM);
    setFormErrors({});
    setIsFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormValues({
      name: product.name,
      sku: product.sku,
      category: product.category,
      unitPrice: String(product.unitPrice),
      reorderLevel: String(product.reorderLevel),
      isActive: product.isActive,
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = formValues.name.trim();
    const trimmedSku = formValues.sku.trim().toUpperCase();
    const price = Number(formValues.unitPrice);
    const reorder = Number(formValues.reorderLevel);

    if (!trimmedName || trimmedName.length < 2) {
      errors.name = 'Product name must be at least 2 characters.';
    }

    if (!trimmedSku) {
      errors.sku = 'SKU is required.';
    } else if (!/^[A-Z0-9-]+$/.test(trimmedSku)) {
      errors.sku = 'Use only uppercase letters, numbers, and hyphens (e.g., SKU-4092).';
    } else {
      const duplicate = products.some(
        (item) =>
          item.sku.toUpperCase() === trimmedSku &&
          (!editingProduct || item.id !== editingProduct.id)
      );
      if (duplicate) {
        errors.sku = 'This SKU already exists in the catalog.';
      }
    }

    if (!formValues.category) {
      errors.category = 'Please select a category.';
    }

    if (formValues.unitPrice === '' || Number.isNaN(price) || price <= 0) {
      errors.unitPrice = 'Enter a unit price greater than $0.00.';
    }

    if (
      formValues.reorderLevel === '' ||
      Number.isNaN(reorder) ||
      !Number.isInteger(reorder) ||
      reorder < 0
    ) {
      errors.reorderLevel = 'Enter a whole number (0 or greater).';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveProduct = (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formValues.name.trim(),
      sku: formValues.sku.trim().toUpperCase(),
      category: formValues.category,
      unitPrice: Number(Number(formValues.unitPrice).toFixed(2)),
      reorderLevel: Number(formValues.reorderLevel),
      isActive: Boolean(formValues.isActive),
    };

    if (editingProduct) {
      setProducts((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? { ...item, ...payload } : item))
      );
      setFeedback({
        type: 'success',
        message: `Updated "${payload.name}" (${payload.sku}).`,
      });
    } else {
      const newProduct = {
        id: `prod-${Date.now()}`,
        availableStock: 0,
        ...payload,
      };
      setProducts((prev) => [newProduct, ...prev]);
      setCurrentPage(1);
      setFeedback({
        type: 'success',
        message: `Added "${payload.name}" (${payload.sku}) to catalog.`,
      });
    }

    setIsFormOpen(false);
    setEditingProduct(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingProduct) return;
    setProducts((prev) => prev.filter((item) => item.id !== deletingProduct.id));
    setFeedback({
      type: 'success',
      message: `Removed "${deletingProduct.name}" (${deletingProduct.sku}) from catalog.`,
    });
    setDeletingProduct(null);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'name',
      header: (
        <SortableHeader
          label="Product"
          sortKey="name"
          currentSort={sortConfig}
          onSort={handleSort}
        />
      ),
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-400">Reorder threshold: {row.reorderLevel} units</p>
        </div>
      ),
    },
    {
      key: 'sku',
      header: (
        <SortableHeader
          label="SKU"
          sortKey="sku"
          currentSort={sortConfig}
          onSort={handleSort}
        />
      ),
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {row.sku}
        </span>
      ),
    },
    {
      key: 'category',
      header: (
        <SortableHeader
          label="Category"
          sortKey="category"
          currentSort={sortConfig}
          onSort={handleSort}
        />
      ),
      render: (row) => <span className="text-slate-600">{row.category}</span>,
    },
    {
      key: 'unitPrice',
      align: 'right',
      header: (
        <SortableHeader
          label="Unit Price"
          sortKey="unitPrice"
          currentSort={sortConfig}
          onSort={handleSort}
          align="right"
        />
      ),
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums">
          {formatCurrency(row.unitPrice)}
        </span>
      ),
    },
    {
      key: 'availableStock',
      align: 'right',
      header: (
        <SortableHeader
          label="Available Stock"
          sortKey="availableStock"
          currentSort={sortConfig}
          onSort={handleSort}
          align="right"
        />
      ),
      render: (row) => (
        <span className="font-medium text-slate-800 tabular-nums">
          {row.availableStock.toLocaleString('en-US')}{' '}
          <span className="text-xs font-normal text-slate-400">units</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: (
        <SortableHeader
          label="Status"
          sortKey="status"
          currentSort={sortConfig}
          onSort={handleSort}
        />
      ),
      render: (row) => <StatusBadge status={deriveProductStatus(row)} />,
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
              setDeletingProduct(row);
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

  const hasActiveFilters =
    Boolean(effectiveQuery) || categoryFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <PageHeader
        title="Product Management"
        description="Manage your product catalog and pricing."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Catalog & Stock' },
          { label: 'Product Management' },
        ]}
        className="mb-0"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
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
      <section aria-label="Product summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Products"
          value={summary.total}
          icon={Package}
          subtitle="registered SKUs in catalog"
        />
        <StatCard
          label="Active Products"
          value={summary.active}
          icon={PackageCheck}
          trend={`${summary.total > 0 ? Math.round((summary.active / summary.total) * 100) : 0}%`}
          trendDirection="up"
          subtitle="enabled for orders"
        />
        <StatCard
          label="Product Categories"
          value={summary.categories}
          icon={Layers}
          subtitle="active merchandise groups"
        />
        <StatCard
          label="Low Stock Products"
          value={summary.lowStock}
          icon={AlertTriangle}
          trend={summary.lowStock > 0 ? 'Attention' : 'Healthy'}
          trendDirection={summary.lowStock > 0 ? 'down' : 'up'}
          subtitle="at or below reorder level"
        />
      </section>

      {/* 3. Product Table & Filters */}
      <section aria-label="Product catalog table" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            placeholder="Search by product name or SKU..."
            size="sm"
            className="w-full lg:w-80"
            ariaLabel="Search products by name or SKU"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by category"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Categories</option>
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginatedProducts}
          emptyTitle="No matching products"
          emptyDescription="Adjust your search term, category, or status filter to view products."
        />

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 px-1 text-xs text-slate-500 sm:flex-row">
          <p className="tabular-nums">
            Showing{' '}
            <span className="font-medium text-slate-800">
              {filteredAndSorted.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}
            </span>
            {' – '}
            <span className="font-medium text-slate-800">
              {Math.min(safePage * PAGE_SIZE, filteredAndSorted.length)}
            </span>{' '}
            of <span className="font-medium text-slate-800">{filteredAndSorted.length}</span>{' '}
            products
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous
            </button>

            <span className="px-2 font-medium text-slate-700 tabular-nums">
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Add / Edit Product Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProduct(null);
        }}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        description={
          editingProduct
            ? `Update catalog details for ${editingProduct.sku}.`
            : 'Register a new SKU in your StockFlow product catalog.'
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingProduct(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSaveProduct} noValidate className="space-y-4">
          {Object.keys(formErrors).length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please review the highlighted fields before saving.</span>
            </div>
          )}

          <div>
            <label htmlFor="product-name" className="block text-xs font-medium text-slate-700">
              Product Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="product-name"
              type="text"
              value={formValues.name}
              onChange={(e) => setFormValues((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Industrial Barcode Scanner"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                formErrors.name
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
              }`}
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-sku" className="block text-xs font-medium text-slate-700">
                SKU <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-sku"
                type="text"
                value={formValues.sku}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. SKU-4092"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.sku
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.sku && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.sku}</p>
              )}
            </div>

            <div>
              <label htmlFor="product-category" className="block text-xs font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="product-category"
                value={formValues.category}
                onChange={(e) => setFormValues((prev) => ({ ...prev, category: e.target.value }))}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.category
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              >
                {PRODUCT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {formErrors.category && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.category}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-price" className="block text-xs font-medium text-slate-700">
                Unit Price (USD) <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-price"
                type="number"
                step="0.01"
                min="0"
                value={formValues.unitPrice}
                onChange={(e) => setFormValues((prev) => ({ ...prev, unitPrice: e.target.value }))}
                placeholder="0.00"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.unitPrice
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.unitPrice && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.unitPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="product-reorder" className="block text-xs font-medium text-slate-700">
                Reorder Level <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-reorder"
                type="number"
                step="1"
                min="0"
                value={formValues.reorderLevel}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, reorderLevel: e.target.value }))
                }
                placeholder="25"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.reorderLevel
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {formErrors.reorderLevel && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.reorderLevel}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-medium text-slate-800">Active in catalog</p>
              <p className="text-[11px] text-slate-500">
                {editingProduct
                  ? 'Inactive products are hidden from new order workflows.'
                  : 'Stock quantities are managed separately in Inventory Management.'}
              </p>
            </div>
            <input
              id="product-active"
              type="checkbox"
              checked={formValues.isActive}
              onChange={(e) => setFormValues((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Delete Product"
        description="This action removes the SKU from your active session catalog."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingProduct(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              Delete Product
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">{deletingProduct?.name}</span> (
          <span className="font-mono text-slate-800">{deletingProduct?.sku}</span>)?
        </p>
      </Modal>
    </div>
  );
}
