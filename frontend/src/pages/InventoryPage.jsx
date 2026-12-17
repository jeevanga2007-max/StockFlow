import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [tab, setTab] = useState('stock');
  const [error, setError] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'stock-in' | 'stock-out' | 'adjust' | 'damaged'
  const [form, setForm] = useState({ product_id: '', warehouse_id: '', quantity: 1, new_quantity: 0, notes: '' });

  async function loadAll() {
    setError('');
    try {
      const [invRes, movRes] = await Promise.all([
        api.get('/inventory', {
          params: {
            limit: 100,
            warehouse_id: warehouseFilter || undefined,
            low_stock: lowStockOnly ? 'true' : undefined,
          },
        }),
        api.get('/inventory/movements?limit=25'),
      ]);
      setInventory(invRes.data.data);
      setMovements(movRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory');
    }
  }

  useEffect(() => {
    Promise.all([api.get('/products?limit=100'), api.get('/warehouses?limit=100')]).then(([pRes, wRes]) => {
      setProducts(pRes.data.data);
      setWarehouses(wRes.data.data);
    });
  }, []);

  useEffect(() => {
    loadAll();
  }, [warehouseFilter, lowStockOnly]);

  function openAction(mode) {
    setModalMode(mode);
    setForm({
      product_id: products[0]?.id || '',
      warehouse_id: warehouses[0]?.id || '',
      quantity: 1,
      new_quantity: 0,
      notes: '',
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const payload =
        modalMode === 'adjust'
          ? { product_id: form.product_id, warehouse_id: form.warehouse_id, new_quantity: form.new_quantity, notes: form.notes }
          : { product_id: form.product_id, warehouse_id: form.warehouse_id, quantity: form.quantity, notes: form.notes };

      await api.post(`/inventory/${modalMode}`, payload);
      setModalMode(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Stock operation failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Inventory &amp; Stock Movements</h2>
          <p className="text-sm text-slate-500">Track real-time stock, reservations, damaged items, and movements</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => openAction('stock-in')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer">
            <ArrowDownToLine className="h-4 w-4" /> Stock In
          </button>
          <button onClick={() => openAction('stock-out')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer">
            <ArrowUpFromLine className="h-4 w-4" /> Stock Out
          </button>
          <button onClick={() => openAction('adjust')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer">
            <SlidersHorizontal className="h-4 w-4" /> Adjust
          </button>
          <button onClick={() => openAction('damaged')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer">
            <AlertTriangle className="h-4 w-4" /> Damaged
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('stock')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${tab === 'stock' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
          >
            Current Stock
          </button>
          <button
            onClick={() => setTab('movements')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${tab === 'movements' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
          >
            Movement History
          </button>
        </div>

        {tab === 'stock' && (
          <div className="flex items-center gap-3">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Warehouses</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} />
              Low Stock Only
            </label>
          </div>
        )}
      </div>

      {tab === 'stock' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">Reserved</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3 text-right">Damaged</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.sku}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.product_name}</td>
                  <td className="px-4 py-3 text-slate-600">{row.warehouse_name}</td>
                  <td className="px-4 py-3 text-right font-semibold">{row.quantity_on_hand}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{row.quantity_reserved}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{row.quantity_available}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{row.damaged_quantity}</td>
                  <td className="px-4 py-3">
                    {row.is_low_stock ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-700">Low Stock</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Healthy</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3"><StatusBadge value={m.movement_type} /></td>
                  <td className="px-4 py-3 font-medium text-slate-900">{m.product_name}</td>
                  <td className="px-4 py-3 text-slate-600">{m.warehouse_name}</td>
                  <td className="px-4 py-3 text-right font-semibold">{m.quantity}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{m.reference_type || 'MANUAL'}</td>
                  <td className="px-4 py-3 text-slate-600">{m.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 capitalize">{modalMode.replace('-', ' ')} Operation</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                <option value="">Select Product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </select>
              <select required value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                <option value="">Select Warehouse</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              {modalMode === 'adjust' ? (
                <input required type="number" min="0" placeholder="New On-Hand Quantity" value={form.new_quantity} onChange={(e) => setForm({ ...form, new_quantity: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              ) : (
                <input required type="number" min="1" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              )}
              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalMode(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
