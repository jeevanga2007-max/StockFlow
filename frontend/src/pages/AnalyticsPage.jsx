import { useMemo, useState } from 'react';
import { Boxes, DollarSign, Download, PackageCheck, ShoppingBag } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DataTable from '../components/DataTable.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  DATE_RANGE_OPTIONS,
  INVENTORY_BY_CATEGORY,
  MONTHLY_SALES_SERIES,
  ORDER_STATUS_BREAKDOWN_BY_RANGE,
  PERFORMANCE_SUMMARY_ROWS,
  WAREHOUSE_UTILIZATION,
} from '../data/analyticsData.js';

function formatCurrency(value) {
  return `$${Number(value).toLocaleString('en-US')}`;
}

function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-slate-900">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="text-slate-600">{entry.name}</span>
          <span className="font-medium text-slate-900 tabular-nums">
            {unit === '$'
              ? formatCurrency(entry.value)
              : `${Number(entry.value).toLocaleString('en-US')}${unit}`}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState('6m');

  const rangeConfig = useMemo(
    () => DATE_RANGE_OPTIONS.find((opt) => opt.value === dateRange) || DATE_RANGE_OPTIONS[1],
    [dateRange]
  );

  const salesSeries = useMemo(
    () => MONTHLY_SALES_SERIES.slice(-rangeConfig.months),
    [rangeConfig]
  );

  const statusBreakdown = useMemo(
    () => ORDER_STATUS_BREAKDOWN_BY_RANGE[dateRange] || ORDER_STATUS_BREAKDOWN_BY_RANGE['6m'],
    [dateRange]
  );

  const summary = useMemo(() => {
    const totalRevenue = salesSeries.reduce((sum, m) => sum + m.revenue, 0);
    const productsSold = salesSeries.reduce((sum, m) => sum + m.unitsSold, 0);
    const totalOrders = salesSeries.reduce((sum, m) => sum + m.orders, 0);
    const inventoryValue = INVENTORY_BY_CATEGORY.reduce((sum, c) => sum + c.value, 0);

    return { totalRevenue, productsSold, totalOrders, inventoryValue };
  }, [salesSeries]);

  const totalBreakdownOrders = useMemo(
    () => statusBreakdown.reduce((sum, item) => sum + item.count, 0),
    [statusBreakdown]
  );

  const handleDownloadCsv = () => {
    const rows = [
      ['StockFlow Analytics Report', rangeConfig.label],
      [],
      ['Summary Metric', 'Value'],
      ['Total Revenue', summary.totalRevenue],
      ['Products Sold', summary.productsSold],
      ['Total Orders', summary.totalOrders],
      ['Inventory Value', summary.inventoryValue],
      [],
      ['Month', 'Revenue (USD)', 'Orders', 'Units Sold'],
      ...salesSeries.map((m) => [m.month, m.revenue, m.orders, m.unitsSold]),
      [],
      ['Category', 'Units', 'Inventory Value (USD)'],
      ...INVENTORY_BY_CATEGORY.map((c) => [c.category, c.units, c.value]),
      [],
      ['Warehouse', 'Used Capacity', 'Available Capacity', 'Utilization (%)'],
      ...WAREHOUSE_UTILIZATION.map((w) => [w.warehouse, w.used, w.available, w.utilization]),
    ];

    const csvContent = rows.map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `stockflow-report-${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const performanceColumns = [
    {
      key: 'metric',
      header: 'KPI Metric',
      render: (row) => <span className="font-medium text-slate-900">{row.metric}</span>,
    },
    {
      key: 'value',
      header: 'Current',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">{row.value}</span>
      ),
    },
    {
      key: 'benchmark',
      header: 'Target',
      align: 'right',
      render: (row) => <span className="text-slate-500 tabular-nums">{row.benchmark}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status}
          label={row.status === 'approved' ? 'On Target' : 'Monitor'}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Reports"
        description="Analyze inventory turnover, warehouse capacity, and sales performance."
        breadcrumbs={[
          { label: 'StockFlow', to: '/' },
          { label: 'Insights' },
          { label: 'Analytics & Reports' },
        ]}
        className="mb-0"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              aria-label="Select analytics date range"
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {DATE_RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Report
            </button>
          </div>
        }
      />

      {/* Summary Cards */}
      <section aria-label="Analytics summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          icon={DollarSign}
          subtitle={rangeConfig.label.toLowerCase()}
        />
        <StatCard
          label="Products Sold"
          value={summary.productsSold.toLocaleString('en-US')}
          icon={PackageCheck}
          subtitle="units fulfilled"
        />
        <StatCard
          label="Total Orders"
          value={summary.totalOrders.toLocaleString('en-US')}
          icon={ShoppingBag}
          subtitle="processed sales orders"
        />
        <StatCard
          label="Inventory Value"
          value={formatCurrency(summary.inventoryValue)}
          icon={Boxes}
          subtitle="current stock valuation"
        />
      </section>

      {/* Primary Charts */}
      <section aria-label="Sales and category analytics" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Monthly Sales</h2>
            <p className="text-xs text-slate-500">Revenue trend ({rangeConfig.label})</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={salesSeries} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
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
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<ChartTooltip unit="$" />} />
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

        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Inventory by Category</h2>
            <p className="text-xs text-slate-500">On-hand stock units across categories</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={INVENTORY_BY_CATEGORY}
                margin={{ top: 4, right: 8, left: -12, bottom: 0 }}
              >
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
                <Tooltip content={<ChartTooltip unit=" units" />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="units" name="Units" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Secondary Charts */}
      <section aria-label="Warehouse utilization and order breakdown" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Warehouse Utilization</h2>
              <p className="text-xs text-slate-500">Occupied vs. available storage capacity</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
                Used
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-200" />
                Available
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={WAREHOUSE_UTILIZATION}
                margin={{ top: 4, right: 8, left: -4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="warehouse"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<ChartTooltip unit=" units" />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="used" name="Used" stackId="cap" fill="#4F46E5" barSize={28} />
                <Bar
                  dataKey="available"
                  name="Available"
                  stackId="cap"
                  fill="#E2E8F0"
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Order Status Breakdown</h2>
            <p className="text-xs text-slate-500">
              Distribution across {totalBreakdownOrders.toLocaleString('en-US')} orders (
              {rangeConfig.label})
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={statusBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="status"
                  axisLine={false}
                  tickLine={false}
                  width={82}
                  tick={{ fill: '#475569', fontSize: 12 }}
                />
                <Tooltip content={<ChartTooltip unit=" orders" />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="count" name="Orders" radius={[0, 4, 4, 0]} barSize={18}>
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Performance Summary */}
      <section aria-label="Recent performance summary" className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Recent Performance Summary</h2>
          <p className="text-xs text-slate-500">
            Operational SLA and fulfillment benchmarks for {rangeConfig.label.toLowerCase()}.
          </p>
        </div>
        <DataTable columns={performanceColumns} data={PERFORMANCE_SUMMARY_ROWS} />
      </section>
    </div>
  );
}
