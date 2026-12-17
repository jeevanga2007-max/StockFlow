import { useEffect, useState } from 'react';
import { Plus, Check, PackageCheck, X } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    supplier_id: '',
    warehouse_id: '',
    notes: '',
    items: [{ product_id: '', quantity: 1, unit_cost: 0 }],
  });

  async function loadOrders() {
    try {
      const res = await api.get('/purchase-orders?limit=50');
      setOrders(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load purchase orders');
    }
  }

  useEffect(() => {
    loadOrders();
    Promise.all([
      api.get('/suppliers?limit=100'),
      api.get('/warehouses?limit=100'),
      api.get('/products?limit=100'),
    ]).then(([sRes, wRes, pRes]) => {
      setSuppliers(sRes.data.data);
      setWarehouses(wRes.data.data);
      setProducts(pRes.data.data);
    });
  }, []);

  function openCreate() {
    setForm({
      supplier_id: suppliers[0]?.id || '',
      warehouse_id: warehouses[0]?.id || '',
      notes: '',
      items: [{ product_id: products[0]?.id || '', quantity: 1, unit_cost: products[0]?.unit_price || 0 }],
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
      await api.post('/purchase-orders', form);
      setShowModal(false);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create purchase order');
    }
  }

  async function handleAction(id, action) {
    setError('');
    try {
      if (action === 'approve' || action === 'cancel') {
        await api.patch(`/purchase-orders/${id}/${action}`);
      } else {
        await api.post(`/purchase-orders/${id}/${action}`);
      }
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || `Action ${action} failed`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Purchase Orders</h2>
          <p className="text-sm text-slate-500">Create, approve, and receive supplier purchase orders</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer">
          <Plus className="h-4 w-4" /> New Purchase Order
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">PO Number</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((po) => (
              <tr key={po.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{po.po_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{po.supplier_name}</td>
                <td className="px-4 py-3 text-slate-600">{po.warehouse_name}</td>
                <td className="px-4 py-3"><StatusBadge value={po.status} /></td>
                <td className="px-4 py-3 text-right font-semibold">₹{Number(po.total_amount).toLocaleString()}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  {po.status === 'PENDING' && (
                    <button onClick={() => handleAction(po.id, 'approve')} title="Approve" className="px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-medium cursor-pointer">
                      <Check className="h-3.5 w-3.5 inline mr-1" />Approve
                    </button>
                  )}
                  {(po.status === 'PENDING' || po.status === 'APPROVED') && (
                    <>
                      <button onClick={() => handleAction(po.id, 'receive')} title="Receive Goods" className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium cursor-pointer">
                        <PackageCheck className="h-3.5 w-3.5 inline mr-1" />Receive
                      </button>
                      <button onClick={() => handleAction(po.id, 'cancel')} title="Cancel" className="px-2 py-1 rounded bg-rose-50 text-rose-700 text-xs font-medium cursor-pointer">
                        <X className="h-3.5 w-3.5 inline" />
                      </button>
                    </>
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
            <h3 className="text-lg font-bold text-slate-900">Create Purchase Order</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select required value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 uppercase">Order Items</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, items: [...form.items, { product_id: products[0]?.id || '', quantity: 1, unit_cost: 0 }] })}
                    className="text-xs text-blue-600 font-medium cursor-pointer"
                  >
                    + Add Item
                  </button>
                </div>
                {form.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <select value={item.product_id} onChange={(e) => updateItem(idx, 'product_id', e.target.value)} className="col-span-6 px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white">
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} className="col-span-3 px-2 py-1.5 border border-slate-300 rounded-lg text-sm" placeholder="Qty" />
                    <input type="number" step="0.01" min="0" value={item.unit_cost} onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)} className="col-span-3 px-2 py-1.5 border border-slate-300 rounded-lg text-sm" placeholder="Cost" />
                  </div>
                ))}
              </div>

              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Create PO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
