import { useEffect, useState } from 'react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function ReportsPage() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reports/summary')
      .then((res) => setSummary(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports'));
  }, []);

  if (error) return <div className="p-4 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>;
  if (!summary) return <div className="text-sm text-slate-500">Loading reports...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Reports &amp; Analytics</h2>
        <p className="text-sm text-slate-500">SQL aggregate reports generated directly from PostgreSQL</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Inventory Valuation by Category</h3>
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Category</th>
                <th className="py-2 text-right">Products</th>
                <th className="py-2 text-right">Units</th>
                <th className="py-2 text-right">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.inventory_by_category.map((row) => (
                <tr key={row.category_name}>
                  <td className="py-2.5 font-medium text-slate-900">{row.category_name}</td>
                  <td className="py-2.5 text-right">{row.product_count}</td>
                  <td className="py-2.5 text-right">{row.total_units}</td>
                  <td className="py-2.5 text-right font-semibold">₹{Number(row.total_value).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Top-Selling Products</h3>
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">SKU</th>
                <th className="py-2">Product</th>
                <th className="py-2 text-right">Units Sold</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.top_products.map((row) => (
                <tr key={row.sku}>
                  <td className="py-2.5 font-mono text-xs text-slate-600">{row.sku}</td>
                  <td className="py-2.5 font-medium text-slate-900">{row.product_name}</td>
                  <td className="py-2.5 text-right">{row.units_sold}</td>
                  <td className="py-2.5 text-right font-semibold">₹{Number(row.revenue).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Sales Orders by Status</h3>
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Orders</th>
                <th className="py-2 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.sales_by_status.map((row) => (
                <tr key={row.status}>
                  <td className="py-2.5"><StatusBadge value={row.status} /></td>
                  <td className="py-2.5 text-right">{row.order_count}</td>
                  <td className="py-2.5 text-right font-semibold">₹{Number(row.total_amount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Purchase Orders by Status</h3>
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Orders</th>
                <th className="py-2 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.purchases_by_status.map((row) => (
                <tr key={row.status}>
                  <td className="py-2.5"><StatusBadge value={row.status} /></td>
                  <td className="py-2.5 text-right">{row.order_count}</td>
                  <td className="py-2.5 text-right font-semibold">₹{Number(row.total_amount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
