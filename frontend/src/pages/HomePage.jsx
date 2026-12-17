import { useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ClipboardList,
  Package,
  Warehouse,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  DASHBOARD_STATS,
  INVENTORY_OVERVIEW_DATA,
  LOW_STOCK_ALERTS,
  MONTHLY_SALES_DATA,
  QUICK_ACTIONS,
  RECENT_PURCHASE_ORDERS,
  RECENT_SALES_ORDERS,
} from '../data/dashboardData.js';

const STAT_ICON_MAP = {
  'total-products': Package,
  'active-warehouses': Warehouse,
  'pending-orders': ClipboardList,
  'low-stock-items': AlertTriangle,
};

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US')}`;
}

function ChartTooltip({ active, payload, label, mode = 'inventory' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-slate-900">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-slate-900 tabular-nums">
              {mode === 'sales' ? formatCurrency(entry.value) : `${entry.value} units`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};
  const [alertSearch, setAlertSearch] = useState('');
  const [activeAction, setActiveAction] = useState(null);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const globalQuery = (outletContext.globalSearch || '').trim().toLowerCase();
  const alertQuery = (alertSearch || globalQuery).trim().toLowerCase();

  const filteredAlerts = useMemo(() => {
    if (!alertQuery) return LOW_STOCK_ALERTS;
    return LOW_STOCK_ALERTS.filter(
      (item) =>
        item.name.toLowerCase().includes(alertQuery) ||
        item.sku.toLowerCase().includes(alertQuery) ||
        item.warehouse.toLowerCase().includes(alertQuery)
    );
  }, [alertQuery]);

  const filteredPurchaseOrders = useMemo(() => {
    if (!globalQuery) return RECENT_PURCHASE_ORDERS;
    return RECENT_PURCHASE_ORDERS.filter(
      (order) =>
        order.id.toLowerCase().includes(globalQuery) ||
        order.supplier.toLowerCase().includes(globalQuery)
    );
  }, [globalQuery]);

  const filteredSalesOrders = useMemo(() => {
    if (!globalQuery) return RECENT_SALES_ORDERS;
    return RECENT_SALES_ORDERS.filter(
      (order) =>
        order.id.toLowerCase().includes(globalQuery) ||
        order.customer.toLowerCase().includes(globalQuery)
    );
  }, [globalQuery]);

  const alertColumns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">{row.warehouse}</p>
        </div>
      ),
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
      key: 'available',
      header: 'Available Qty',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {row.available}{' '}
          <span className="text-xs font-normal text-slate-400">/ {row.reorderPoint} min</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const purchaseOrderColumns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (row) => <span className="font-medium text-slate-900">{row.id}</span>,
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (row) => (
        <div>
          <p className="text-slate-800">{row.supplier}</p>
          <p className="text-xs text-slate-400">
            {row.items} · ETA {row.eta}
          </p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Amount',
      align: 'right',
      render: (row) => <span className="font-medium text-slate-900 tabular-nums">{row.total}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const salesOrderColumns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (row) => <span className="font-medium text-slate-900">{row.id}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="text-slate-800">{row.customer}</p>
          <p className="text-xs text-slate-400">
            {row.items} · {row.date}
          </p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Amount',
      align: 'right',
      render: (row) => <span className="font-medium text-slate-900 tabular-nums">{row.total}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Welcome Section */}
      <PageHeader
        title="Good morning, welcome to StockFlow"
        description="Inventory and supply chain overview."
        className="mb-0"
        actions={
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>{formattedDate}</span>
          </div>
        }
      />

      {/* 6. Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => setActiveAction(action)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-left shadow-xs transition-all hover:border-indigo-200 hover:bg-indigo-50/30 hover:shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="truncate text-sm font-medium text-slate-800 group-hover:text-slate-900">
                  {action.label}
                </span>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </section>

      {/* 2. Four Summary Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {DASHBOARD_STATS.map((stat) => (
          <StatCard
            key={stat.id}
            label={stat.label}
            value={stat.value}
            icon={STAT_ICON_MAP[stat.id]}
            trend={stat.trend}
            trendDirection={stat.trendDirection}
            subtitle={stat.subtitle}
          />
        ))}
      </section>

      {/* 3. Analytics Section */}
      <section aria-label="Analytics" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Inventory Overview</h2>
              <p className="text-xs text-slate-500">Available vs. reserved units by category</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
                In Stock
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-200" />
                Reserved
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={INVENTORY_OVERVIEW_DATA} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <Tooltip content={<ChartTooltip mode="inventory" />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="inStock" name="In Stock" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="reserved" name="Reserved" fill="#C7D2FE" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Sales</h2>
              <p className="text-xs text-slate-500">Order revenue performance (last 6 months)</p>
            </div>
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 tabular-nums">
              +14.3% MoM
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={MONTHLY_SALES_DATA} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  tickFormatter={(val) => `$${Math.round(val / 1000)}k`}
                />
                <Tooltip content={<ChartTooltip mode="sales" />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#4F46E5"
                  strokeWidth={2}
                  fill="#EEF2FF"
                  fillOpacity={0.85}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 4. Inventory Alerts */}
      <section aria-label="Inventory alerts" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Inventory Alerts</h2>
            <p className="text-xs text-slate-500">
              Products running low or depleted against warehouse reorder thresholds.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <SearchBar
              value={alertSearch}
              onChange={setAlertSearch}
              placeholder="Filter SKU or product..."
              size="sm"
              className="w-full sm:w-56"
            />
            <Link
              to="/inventory"
              className="shrink-0 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              View inventory
            </Link>
          </div>
        </div>

        <DataTable
          columns={alertColumns}
          data={filteredAlerts}
          emptyTitle="No low stock alerts match"
          emptyDescription="All matching SKUs are currently above reorder thresholds."
        />
      </section>

      {/* 5. Recent Activity */}
      <section aria-label="Recent activity" className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Purchase Orders</h2>
              <p className="text-xs text-slate-500">Latest inbound supplier replenishments</p>
            </div>
            <Link
              to="/purchase-orders"
              className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              View all
            </Link>
          </div>
          <DataTable columns={purchaseOrderColumns} data={filteredPurchaseOrders} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Sales Orders</h2>
              <p className="text-xs text-slate-500">Latest outbound customer shipments</p>
            </div>
            <Link
              to="/sales-orders"
              className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              View all
            </Link>
          </div>
          <DataTable columns={salesOrderColumns} data={filteredSalesOrders} />
        </div>
      </section>

      {/* Quick Action Preview Modal */}
      <Modal
        isOpen={Boolean(activeAction)}
        onClose={() => setActiveAction(null)}
        title={activeAction?.label || ''}
        description={activeAction?.description}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActiveAction(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            {activeAction && (
              <button
                type="button"
                onClick={() => {
                  const target = activeAction.route;
                  setActiveAction(null);
                  navigate(target);
                }}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
              >
                {activeAction.routeLabel}
              </button>
            )}
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          This quick workflow will connect directly to the{' '}
          <span className="font-medium text-slate-900">{activeAction?.label}</span> module form.
          You can navigate to the module route now to inspect the shell layout.
        </p>
      </Modal>
    </div>
  );
}
