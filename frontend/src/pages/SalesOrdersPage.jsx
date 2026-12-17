import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, Truck, RotateCcw, X } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function SalesOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    customer_id: '',
    warehouse_id: '',
    notes: '',
    items: [{ product_id: '', quantity: 1 }],
  });

  async function loadOrders() {
    try {
      const res = await api.get('/sales-orders?limit=50');
      setOrders(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load sales orders');
    }
  }

  useEffect(() => {
    loadOrders();
    Promise.all([
      api.get('/customers?limit=100'),
      api.get('/warehouses?limit=100'),
      api.get('/products?limit=100'),
    ]).then(([cRes, wRes, pRes]) => {
      setCustomers(cRes.data.data);
      setWarehouses(wRes.data.data);
      setProducts(pRes.data.data);
    });
  }, []);

  function openCreate() {
    setForm({
      customer_id: customers[0]?.id || '',
      warehouse_id: warehouses[0]?.id || '',
      notes: '',
      items: [{ product_id: products[0]?.id || '', quantity: 1 }],
    });
    setShowModal(true);
  }

  function updateItem(idx, key, val) {
    const next = [...form.items];
    next[idx] = { ...next[idx], [key]: val };
    setForm({ ...form, items: next });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/sales-orders', form);
      setShowModal(false);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create sales order');
    }
  }

  async function handleAction(id, action) {
    setError('');
    try {
      await api.post(`/sales-orders/${id}/${action}`);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || `Action ${action} failed`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Sales Orders</h2>
          <p className="text-sm text-slate-500">Create customer orders, reserve stock, dispatch, and handle returns</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer">
          <Plus className="h-4 w-4" /> New Sales Order
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">SO Number</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((so) => (
              <tr key={so.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{so.so_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{so.customer_name}</td>
                <td className="px-4 py-3 text-slate-600">{so.warehouse_name}</td>
                <td className="px-4 py-3"><StatusBadge value={so.status} /></td>
                <td className="px-4 py-3 text-right font-semibold">₹{Number(so.total_amount).toLocaleString()}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  {so.status === 'PENDING' && (
                    <button onClick={() => handleAction(so.id, 'confirm')} className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 text-xs font-medium cursor-pointer">
                      <CheckCircle2 className="h-3.5 w-3.5 inline mr-1" />Confirm
                    </button>
                  )}
                  {so.status === 'CONFIRMED' && (
                    <button onClick={() => handleAction(so.id, 'dispatch')} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium cursor-pointer">
                      <Truck className="h-3.5 w-3.5 inline mr-1" />Dispatch
                    </button>
                  )}
                  {(so.status === 'PENDING' || so.status === 'CONFIRMED') && (
                    <button onClick={() => handleAction(so.id, 'cancel')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 text-xs font-medium cursor-pointer">
                      <X className="h-3.5 w-3.5 inline" />
                    </button>
                  )}
                  {(so.status === 'DISPATCHED' || so.status === 'DELIVERED') && (
                    <button onClick={() => handleAction(so.id, 'return')} className="px-2 py-1 rounded bg-amber-50 text-amber-700 text-xs font-medium cursor-pointer">
                      <RotateCcw className="h-3.5 w-3.5 inline mr-1" />Return
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Create Sales Order</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select required value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 uppercase">Order Items</span>
                  <button type="button" onClick={() => setForm({ ...form, items: [...form.items, { product_id: products[0]?.id || '', quantity: 1 }] })} className="text-xs text-blue-600 font-medium cursor-pointer">
                    + Add Item
                  </button>
                </div>
                {form.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <select value={item.product_id} onChange={(e) => updateItem(idx, 'product_id', e.target.value)} className="col-span-9 px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white">
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.unit_price})</option>)}
                    </select>
                    <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} className="col-span-3 px-2 py-1.5 border border-slate-300 rounded-lg text-sm" placeholder="Qty" />
                  </div>
                ))}
              </div>

              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Create SO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
