import { useEffect, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function TransfersPage() {
  const [transfers, setTransfers] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    product_id: '',
    source_warehouse_id: '',
    destination_warehouse_id: '',
    quantity: 1,
    notes: '',
  });

  async function loadTransfers() {
    try {
      const res = await api.get('/transfers');
      setTransfers(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load transfers');
    }
  }

  useEffect(() => {
    loadTransfers();
    Promise.all([api.get('/products?limit=100'), api.get('/warehouses?limit=100')]).then(([pRes, wRes]) => {
      setProducts(pRes.data.data);
      setWarehouses(wRes.data.data);
    });
  }, []);

  async function handleTransfer(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/transfers', form);
      setShowModal(false);
      loadTransfers();
    } catch (err) {
      setError(err.response?.data?.message || 'Transfer failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Warehouse Transfers</h2>
          <p className="text-sm text-slate-500">Move stock atomically between warehouses</p>
        </div>
        <button
          onClick={() => {
            setForm({
              product_id: products[0]?.id || '',
              source_warehouse_id: warehouses[0]?.id || '',
              destination_warehouse_id: warehouses[1]?.id || warehouses[0]?.id || '',
              quantity: 1,
              notes: '',
            });
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
        >
          <ArrowLeftRight className="h-4 w-4" /> New Transfer
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Transfer #</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">From</th>
              <th className="px-4 py-3">To</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transfers.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{t.transfer_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{t.product_name}</td>
                <td className="px-4 py-3 text-slate-600">{t.source_warehouse_name}</td>
                <td className="px-4 py-3 text-slate-600">{t.destination_warehouse_name}</td>
                <td className="px-4 py-3 text-right font-semibold">{t.quantity}</td>
                <td className="px-4 py-3"><StatusBadge value={t.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Transfer Stock</h3>
            <form onSubmit={handleTransfer} className="space-y-3">
              <select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </select>
              <select required value={form.source_warehouse_id} onChange={(e) => setForm({ ...form, source_warehouse_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {warehouses.map((w) => <option key={w.id} value={w.id}>From: {w.name}</option>)}
              </select>
              <select required value={form.destination_warehouse_id} onChange={(e) => setForm({ ...form, destination_warehouse_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {warehouses.map((w) => <option key={w.id} value={w.id}>To: {w.name}</option>)}
              </select>
              <input required type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Quantity" />
              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
