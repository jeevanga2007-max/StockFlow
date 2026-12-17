import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  DollarSign,
  Eye,
  PackageX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  INITIAL_INVENTORY,
  INVENTORY_WAREHOUSES,
  STOCK_STATUS_OPTIONS,
  deriveStockStatus,
} from '../data/inventoryData.js';

const ADJUSTMENT_REASONS = [
  'Cycle Count',
  'Restock Received',
  'Damaged / Write-off',
  'Manual Correction',
];

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function InventoryPage() {
  const outletContext = useOutletContext() || {};
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);

  const [searchQuery, setSearchQuery] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedItemId, setSelectedItemId] = useState(null);

  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    itemId: INITIAL_INVENTORY[0].id,
    mode: 'add',
    quantity: '',
    reason: ADJUSTMENT_REASONS[0],
  });
  const [adjustError, setAdjustError] = useState('');

  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    sku: INITIAL_INVENTORY[0].sku,
    sourceWarehouseId: INITIAL_INVENTORY[0].warehouseId,
    destinationWarehouseId: INVENTORY_WAREHOUSES[1].id,
    quantity: '',
  });
  const [transferErrors, setTransferErrors] = useState({});

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const warehouseMap = useMemo(
    () => Object.fromEntries(INVENTORY_WAREHOUSES.map((w) => [w.id, w])),
    []
  );

  const uniqueProducts = useMemo(() => {
    const seen = new Map();
    inventory.forEach((item) => {
      if (!seen.has(item.sku)) {
        seen.set(item.sku, {
          sku: item.sku,
          productName: item.productName,
          category: item.category,
          unitValue: item.unitValue,
          reorderLevel: item.reorderLevel,
        });
      }
    });
    return Array.from(seen.values());
  }, [inventory]);

  const effectiveQuery = (searchQuery || outletContext.globalSearch || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const totalUnits = inventory.reduce(
      (sum, item) => sum + (Number(item.availableQuantity) || 0),
      0
    );
    const lowStock = inventory.filter(
      (item) => deriveStockStatus(item) === 'low_stock'
    ).length;
    const outOfStock = inventory.filter(
      (item) => deriveStockStatus(item) === 'out_of_stock'
    ).length;
    const totalValue = inventory.reduce(
      (sum, item) =>
        sum + (Number(item.availableQuantity) || 0) * (Number(item.unitValue) || 0),
      0
    );

    return { totalUnits, lowStock, outOfStock, totalValue };
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const status = deriveStockStatus(item);
      const matchesSearch =
        !effectiveQuery ||
        item.productName.toLowerCase().includes(effectiveQuery) ||
        item.sku.toLowerCase().includes(effectiveQuery) ||
        item.binLocation.toLowerCase().includes(effectiveQuery);
      const matchesWarehouse =
        warehouseFilter === 'all' || item.warehouseId === warehouseFilter;
      const matchesStatus = statusFilter === 'all' || status === statusFilter;

      return matchesSearch && matchesWarehouse && matchesStatus;
    });
  }, [inventory, effectiveQuery, warehouseFilter, statusFilter]);

  const selectedItem = useMemo(
    () => inventory.find((item) => item.id === selectedItemId) || null,
    [inventory, selectedItemId]
  );

  const sourceInventoryRow = useMemo(
    () =>
      inventory.find(
        (item) =>
          item.sku === transferForm.sku &&
          item.warehouseId === transferForm.sourceWarehouseId
      ) || null,
    [inventory, transferForm.sku, transferForm.sourceWarehouseId]
  );

  const openAdjustModal = (item = null) => {
    const target = item || inventory[0];
    setAdjustForm({
      itemId: target.id,
      mode: 'add',
      quantity: '',
      reason: ADJUSTMENT_REASONS[0],
    });
    setAdjustError('');
    setIsAdjustOpen(true);
  };

  const openTransferModal = (item = null) => {
    const target = item || inventory[0];
    const fallbackDest =
      INVENTORY_WAREHOUSES.find((w) => w.id !== target.warehouseId)?.id ||
      INVENTORY_WAREHOUSES[0].id;

    setTransferForm({
      sku: target.sku,
      sourceWarehouseId: target.warehouseId,
      destinationWarehouseId: fallbackDest,
      quantity: '',
    });
    setTransferErrors({});
    setIsTransferOpen(true);
  };

  const handleAdjustSubmit = (event) => {
    event.preventDefault();
    const target = inventory.find((i) => i.id === adjustForm.itemId);
    if (!target) {
      setAdjustError('Select an inventory record.');
      return;
    }

    const qty = Number(adjustForm.quantity);
    if (
      adjustForm.quantity === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      (adjustForm.mode === 'set' ? qty < 0 : qty <= 0)
    ) {
      setAdjustError(
        adjustForm.mode === 'set'
          ? 'Enter a whole quantity of 0 or greater.'
          : 'Enter a whole quantity greater than 0.'
      );
      return;
    }

    let nextQty = target.availableQuantity;
    let delta = 0;

    if (adjustForm.mode === 'add') {
      nextQty = target.availableQuantity + qty;
      delta = qty;
    } else if (adjustForm.mode === 'deduct') {
      if (qty > target.availableQuantity) {
        setAdjustError(
          `Cannot deduct ${qty} units; only ${target.availableQuantity} units available.`
        );
        return;
      }
      nextQty = target.availableQuantity - qty;
      delta = -qty;
    } else {
      nextQty = qty;
      delta = qty - target.availableQuantity;
    }

    const todayLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    setInventory((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              availableQuantity: nextQty,
              lastUpdated: todayLabel,
              movements: [
                {
                  id: `mv-${Date.now()}`,
                  date: todayLabel,
                  type: adjustForm.reason,
                  delta,
                },
                ...item.movements,
              ],
            }
          : item
      )
    );

    const whName = warehouseMap[target.warehouseId]?.code || target.warehouseId;
    setFeedback({
      type: 'success',
      message: `Adjusted ${target.sku} in ${whName} to ${nextQty} units (${adjustForm.reason}).`,
    });
    setIsAdjustOpen(false);
  };

  const handleTransferSubmit = (event) => {
    event.preventDefault();
    const errors = {};
    const qty = Number(transferForm.quantity);
    const availableAtSource = sourceInventoryRow ? sourceInventoryRow.availableQuantity : 0;

    if (!transferForm.sku) {
      errors.sku = 'Select a product to transfer.';
    }
    if (!transferForm.sourceWarehouseId) {
      errors.sourceWarehouseId = 'Select a source warehouse.';
    }
    if (!transferForm.destinationWarehouseId) {
      errors.destinationWarehouseId = 'Select a destination warehouse.';
    } else if (transferForm.destinationWarehouseId === transferForm.sourceWarehouseId) {
      errors.destinationWarehouseId =
        'Destination warehouse must be different from source warehouse.';
    }

    if (!sourceInventoryRow || availableAtSource <= 0) {
      errors.quantity = 'Selected product has 0 available units in the source warehouse.';
    } else if (
      transferForm.quantity === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      errors.quantity = 'Enter a whole transfer quantity greater than 0.';
    } else if (qty > availableAtSource) {
      errors.quantity = `Transfer exceeds available source stock (${availableAtSource} units).`;
    }

    setTransferErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const todayLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const srcCode = warehouseMap[transferForm.sourceWarehouseId]?.code || 'SRC';
    const dstCode = warehouseMap[transferForm.destinationWarehouseId]?.code || 'DST';

    setInventory((prev) => {
      const hasDestRow = prev.some(
        (item) =>
          item.sku === transferForm.sku &&
          item.warehouseId === transferForm.destinationWarehouseId
      );

      const updated = prev.map((item) => {
        if (
          item.sku === transferForm.sku &&
          item.warehouseId === transferForm.sourceWarehouseId
        ) {
          return {
            ...item,
            availableQuantity: item.availableQuantity - qty,
            lastUpdated: todayLabel,
            movements: [
              {
                id: `mv-out-${Date.now()}`,
                date: todayLabel,
                type: `Transfer Out ${srcCode} -> ${dstCode}`,
                delta: -qty,
              },
              ...item.movements,
            ],
          };
        }

        if (
          hasDestRow &&
          item.sku === transferForm.sku &&
          item.warehouseId === transferForm.destinationWarehouseId
        ) {
          return {
            ...item,
            availableQuantity: item.availableQuantity + qty,
            lastUpdated: todayLabel,
            movements: [
              {
                id: `mv-in-${Date.now()}`,
                date: todayLabel,
                type: `Transfer In ${srcCode} -> ${dstCode}`,
                delta: qty,
              },
              ...item.movements,
            ],
          };
        }

        return item;
      });

      if (!hasDestRow && sourceInventoryRow) {
        updated.unshift({
          id: `inv-${Date.now()}`,
          productName: sourceInventoryRow.productName,
          sku: sourceInventoryRow.sku,
          category: sourceInventoryRow.category,
          warehouseId: transferForm.destinationWarehouseId,
          binLocation: 'NEW-01',
          availableQuantity: qty,
          reorderLevel: sourceInventoryRow.reorderLevel,
          unitValue: sourceInventoryRow.unitValue,
          lastUpdated: todayLabel,
          movements: [
            {
              id: `mv-in-${Date.now()}`,
              date: todayLabel,
              type: `Transfer In ${srcCode} -> ${dstCode}`,
              delta: qty,
            },
          ],
        });
      }

      return updated;
    });

    setFeedback({
      type: 'success',
      message: `Transferred ${qty} units of ${transferForm.sku} from ${srcCode} to ${dstCode}.`,
    });
    setIsTransferOpen(false);
  };

  const columns = [
    {
      key: 'productName',
      header: 'Product Name',
      render: (row) => {
        const status = deriveStockStatus(row);
        return (
          <div className="flex items-center gap-2">
            {status !== 'in_stock' && (
              <AlertTriangle
                className={`h-4 w-4 shrink-0 ${
                  status === 'out_of_stock' ? 'text-rose-500' : 'text-amber-500'
                }`}
                aria-hidden="true"
              />
            )}
            <div>
              <p className="font-medium text-slate-900">{row.productName}</p>
              <p className="text-xs text-slate-400">
                Bin {row.binLocation} · {row.category}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {row.sku}
        </span>
      ),
    },
    {
      key: 'warehouseId',
      header: 'Warehouse',
      render: (row) => (
        <span className="text-slate-700">
          {warehouseMap[row.warehouseId]?.name || row.warehouseId}
        </span>
      ),
    },
    {
      key: 'availableQuantity',
      header: 'Available Quantity',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {row.availableQuantity.toLocaleString('en-US')}{' '}
          <span className="text-xs font-normal text-slate-400">units</span>
        </span>
      ),
    },
    {
      key: 'reorderLevel',
      header: 'Reorder Level',
      align: 'right',
      render: (row) => (
        <span className="text-slate-600 tabular-nums">
          {row.reorderLevel.toLocaleString('en-US')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Stock Status',
      render: (row) => <StatusBadge status={deriveStockStatus(row)} />,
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
              setSelectedItemId(row.id);
            }}
            aria-label={`View details for ${row.productName}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openAdjustModal(row);
            }}
            aria-label={`Adjust stock for ${row.productName}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openTransferModal(row);
            }}
            aria-label={`Transfer stock for ${row.productName}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    Boolean(effectiveQuery) || warehouseFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        description="Audit stock levels, bin transfers, and low-stock alerts."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Orders & Logistics' },
          { label: 'Inventory Management' },
        ]}
        className="mb-0"
        actions={
          <>
            <button
              type="button"
              onClick={() => openTransferModal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
            >
              <ArrowLeftRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Transfer Stock
            </button>
            <button
              type="button"
              onClick={() => openAdjustModal()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Adjust Stock
            </button>
          </>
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
      <section aria-label="Inventory summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Stock Units"
          value={summary.totalUnits.toLocaleString('en-US')}
          icon={Boxes}
          subtitle="across all warehouses"
        />
        <StatCard
          label="Low Stock Items"
          value={summary.lowStock}
          icon={AlertTriangle}
          trend={summary.lowStock > 0 ? 'Reorder soon' : 'Optimal'}
          trendDirection={summary.lowStock > 0 ? 'down' : 'up'}
          subtitle="at or below threshold"
        />
        <StatCard
          label="Out of Stock Items"
          value={summary.outOfStock}
          icon={PackageX}
          trend={summary.outOfStock > 0 ? 'Action needed' : 'None'}
          trendDirection={summary.outOfStock > 0 ? 'down' : 'up'}
          subtitle="zero available units"
        />
        <StatCard
          label="Inventory Value"
          value={`$${Math.round(summary.totalValue).toLocaleString('en-US')}`}
          icon={DollarSign}
          subtitle="total on-hand valuation"
        />
      </section>

      {/* Inventory Table & Filters */}
      <section aria-label="Inventory stock levels" className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by product name, SKU, or bin..."
            size="sm"
            className="w-full lg:w-80"
            ariaLabel="Search inventory products"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              aria-label="Filter by warehouse"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Warehouses</option>
              {INVENTORY_WAREHOUSES.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by stock status"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="all">All Stock Statuses</option>
              {STOCK_STATUS_OPTIONS.map((option) => (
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
                  setWarehouseFilter('all');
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
          data={filteredInventory}
          onRowClick={(row) => setSelectedItemId(row.id)}
          emptyTitle="No matching inventory items"
          emptyDescription="Adjust your search term, warehouse, or stock status filter."
        />
      </section>

      {/* Inventory Details Modal */}
      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItemId(null)}
        title={selectedItem ? `${selectedItem.productName}` : ''}
        description={
          selectedItem
            ? `${selectedItem.sku} · ${warehouseMap[selectedItem.warehouseId]?.name || ''}`
            : ''
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedItemId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Close
            </button>
            {selectedItem && (
              <button
                type="button"
                onClick={() => {
                  const target = selectedItem;
                  setSelectedItemId(null);
                  openAdjustModal(target);
                }}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
              >
                Adjust Stock
              </button>
            )}
          </>
        }
      >
        {selectedItem && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-500">Available Qty</p>
                <p className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                  {selectedItem.availableQuantity} units
                </p>
              </div>
              <div>
                <p className="text-slate-500">Reorder Level</p>
                <p className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                  {selectedItem.reorderLevel} units
                </p>
              </div>
              <div>
                <p className="text-slate-500">Stock Status</p>
                <div className="mt-1">
                  <StatusBadge status={deriveStockStatus(selectedItem)} />
                </div>
              </div>
              <div>
                <p className="text-slate-500">Bin Location</p>
                <p className="mt-1 font-medium text-slate-900">{selectedItem.binLocation}</p>
              </div>
              <div>
                <p className="text-slate-500">Stock Value</p>
                <p className="mt-1 font-medium text-slate-900 tabular-nums">
                  {formatCurrency(selectedItem.availableQuantity * selectedItem.unitValue)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Last Updated</p>
                <p className="mt-1 font-medium text-slate-900">{selectedItem.lastUpdated}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Recent Stock Movements
              </h3>
              <div className="divide-y divide-slate-200/70 overflow-hidden rounded-lg border border-slate-200/90">
                {selectedItem.movements.map((mv) => (
                  <div
                    key={mv.id}
                    className="flex items-center justify-between bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{mv.type}</p>
                      <p className="text-[11px] text-slate-400">{mv.date}</p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        mv.delta > 0
                          ? 'text-emerald-700'
                          : mv.delta < 0
                            ? 'text-rose-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {mv.delta > 0 ? `+${mv.delta}` : mv.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
        title="Stock Adjustment"
        description="Increase, deduct, or reconcile physical stock count."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAdjustOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="stock-adjust-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Apply Adjustment
            </button>
          </>
        }
      >
        <form id="stock-adjust-form" onSubmit={handleAdjustSubmit} noValidate className="space-y-4">
          {adjustError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{adjustError}</span>
            </div>
          )}

          <div>
            <label htmlFor="adj-item" className="block text-xs font-medium text-slate-700">
              Product &amp; Warehouse
            </label>
            <select
              id="adj-item"
              value={adjustForm.itemId}
              onChange={(e) => setAdjustForm((prev) => ({ ...prev, itemId: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {inventory.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.productName} ({item.sku}) — {warehouseMap[item.warehouseId]?.code} (
                  {item.availableQuantity} avail.)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="adj-mode" className="block text-xs font-medium text-slate-700">
                Adjustment Type
              </label>
              <select
                id="adj-mode"
                value={adjustForm.mode}
                onChange={(e) => setAdjustForm((prev) => ({ ...prev, mode: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                <option value="add">Add Stock (+)</option>
                <option value="deduct">Deduct Stock (-)</option>
                <option value="set">Set Exact Count (=)</option>
              </select>
            </div>

            <div>
              <label htmlFor="adj-qty" className="block text-xs font-medium text-slate-700">
                Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                id="adj-qty"
                type="number"
                min="0"
                step="1"
                value={adjustForm.quantity}
                onChange={(e) =>
                  setAdjustForm((prev) => ({ ...prev, quantity: e.target.value }))
                }
                placeholder="Enter units"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adj-reason" className="block text-xs font-medium text-slate-700">
              Reason
            </label>
            <select
              id="adj-reason"
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((prev) => ({ ...prev, reason: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {ADJUSTMENT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* Stock Transfer Modal */}
      <Modal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        title="Transfer Stock Between Warehouses"
        description="Relocate available units from a source facility to a destination warehouse."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsTransferOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="stock-transfer-form"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Confirm Transfer
            </button>
          </>
        }
      >
        <form id="stock-transfer-form" onSubmit={handleTransferSubmit} noValidate className="space-y-4">
          {Object.keys(transferErrors).length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Please resolve the highlighted transfer fields.</span>
            </div>
          )}

          <div>
            <label htmlFor="tr-product" className="block text-xs font-medium text-slate-700">
              Select Product <span className="text-rose-500">*</span>
            </label>
            <select
              id="tr-product"
              value={transferForm.sku}
              onChange={(e) =>
                setTransferForm((prev) => ({ ...prev, sku: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {uniqueProducts.map((product) => (
                <option key={product.sku} value={product.sku}>
                  {product.productName} ({product.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-source" className="block text-xs font-medium text-slate-700">
                Source Warehouse <span className="text-rose-500">*</span>
              </label>
              <select
                id="tr-source"
                value={transferForm.sourceWarehouseId}
                onChange={(e) =>
                  setTransferForm((prev) => ({ ...prev, sourceWarehouseId: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              >
                {INVENTORY_WAREHOUSES.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Available at source:{' '}
                <span className="font-semibold text-slate-800">
                  {sourceInventoryRow ? sourceInventoryRow.availableQuantity : 0} units
                </span>
              </p>
            </div>

            <div>
              <label htmlFor="tr-dest" className="block text-xs font-medium text-slate-700">
                Destination Warehouse <span className="text-rose-500">*</span>
              </label>
              <select
                id="tr-dest"
                value={transferForm.destinationWarehouseId}
                onChange={(e) =>
                  setTransferForm((prev) => ({
                    ...prev,
                    destinationWarehouseId: e.target.value,
                  }))
                }
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  transferErrors.destinationWarehouseId
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              >
                {INVENTORY_WAREHOUSES.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
              {transferErrors.destinationWarehouseId && (
                <p className="mt-1 text-xs text-rose-600">
                  {transferErrors.destinationWarehouseId}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="tr-qty" className="block text-xs font-medium text-slate-700">
              Quantity to Transfer <span className="text-rose-500">*</span>
            </label>
            <input
              id="tr-qty"
              type="number"
              min="1"
              step="1"
              value={transferForm.quantity}
              onChange={(e) =>
                setTransferForm((prev) => ({ ...prev, quantity: e.target.value }))
              }
              placeholder="Enter units to transfer"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                transferErrors.quantity
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
              }`}
            />
            {transferErrors.quantity && (
              <p className="mt-1 text-xs text-rose-600">{transferErrors.quantity}</p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
