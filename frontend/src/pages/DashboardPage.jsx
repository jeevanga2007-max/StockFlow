import { useEffect, useState } from 'react';
import { Package, Warehouse, Truck, IndianRupee, AlertTriangle, ClipboardList, ShoppingCart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading dashboard from PostgreSQL...</div>;
  if (error) return <div className="p-4 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>;

  const { stats, low_stock_products, warehouse_distribution, recent_movements } = data;

  const cards = [
    { label: 'Total Products', value: stats.total_products, icon: Package, color: 'text-blue-600 bg-blue-50' },
    { label: 'Warehouses', value: stats.total_warehouses, icon: Warehouse, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Suppliers', value: stats.total_suppliers, icon: Truck, color: 'text-emerald-600 bg-emerald-50' },
    {
      label: 'Inventory Value',
      value: `₹${Number(stats.total_inventory_value).toLocaleString()}`,
      icon: IndianRupee,
      color: 'text-sky-600 bg-sky-50',
    },
    { label: 'Pending POs', value: stats.pending_purchase_orders, icon: ClipboardList, color: 'text-amber-600 bg-amber-50' },
    { label: 'Pending SOs', value: stats.pending_sales_orders, icon: ShoppingCart, color: 'text-purple-600 bg-purple-50' },
    { label: 'Low-Stock Items', value: stats.low_stock_count, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50' },
  ];

  const chartData = warehouse_distribution.map((w) => ({
    name: w.code,
    value: Number(w.total_value),
    units: Number(w.total_units),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard Overview</h2>
        <p className="text-sm text-slate-500">Real-time inventory and supply chain summary from PostgreSQL</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center gap-4">
              <div className={`h-11 w-11 rounded-lg flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-xl font-bold text-slate-900">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Warehouse Inventory Value</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} name="Value (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Low-Stock Alerts</h3>
          {low_stock_products.length === 0 ? (
            <p className="text-sm text-slate-500">All products are above reorder levels.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-2">Product</th>
                    <th className="py-2">Warehouse</th>
                    <th className="py-2 text-right">Available</th>
                    <th className="py-2 text-right">Reorder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {low_stock_products.map((item, idx) => (
                    <tr key={`${item.product_id}-${idx}`}>
                      <td className="py-2.5 font-medium text-slate-900">{item.product_name}</td>
                      <td className="py-2.5 text-slate-600">{item.warehouse_name}</td>
                      <td className="py-2.5 text-right font-semibold text-rose-600">{item.quantity_available}</td>
                      <td className="py-2.5 text-right text-slate-500">{item.reorder_level}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Recent Stock Movements</h3>
        {recent_movements.length === 0 ? (
          <p className="text-sm text-slate-500">No stock movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <th className="py-2">Type</th>
                  <th className="py-2">Product</th>
                  <th className="py-2">Warehouse</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5">
                      <StatusBadge value={m.movement_type} />
                    </td>
                    <td className="py-2.5 font-medium text-slate-900">{m.product_name}</td>
                    <td className="py-2.5 text-slate-600">{m.warehouse_name}</td>
                    <td className="py-2.5 text-right font-semibold">{m.quantity}</td>
                    <td className="py-2.5 text-slate-500">{m.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
