import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['PENDING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'DELAYED'];

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ sales_order_id: '', carrier: 'StockFlow Express', notes: '' });

  async function loadAll() {
    try {
      const [shRes, soRes] = await Promise.all([api.get('/shipments'), api.get('/sales-orders?limit=50')]);
      setShipments(shRes.data.data);
      setSalesOrders(soRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shipments');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/shipments', form);
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create shipment');
    }
  }

  async function handleStatusChange(id, status) {
    setError('');
    try {
      await api.patch(`/shipments/${id}/status`, { status });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Shipments</h2>
          <p className="text-sm text-slate-500">Track dispatches, carriers, and delivery status</p>
        </div>
        <button
          onClick={() => {
            setForm({ sales_order_id: salesOrders[0]?.id || '', carrier: 'StockFlow Express', notes: '' });
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="h-4 w-4" /> New Shipment
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Tracking #</th>
              <th className="px-4 py-3">Sales Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Carrier</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Update Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shipments.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs font-semibold">{s.tracking_number}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.so_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{s.customer_name}</td>
                <td className="px-4 py-3 text-slate-600">{s.carrier}</td>
                <td className="px-4 py-3"><StatusBadge value={s.status} /></td>
                <td className="px-4 py-3">
                  <select
                    value={s.status}
                    onChange={(e) => handleStatusChange(s.id, e.target.value)}
                    className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                  >
                    {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Create Shipment</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <select required value={form.sales_order_id} onChange={(e) => setForm({ ...form, sales_order_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {salesOrders.map((so) => <option key={so.id} value={so.id}>{so.so_number} — {so.customer_name}</option>)}
              </select>
              <input required placeholder="Carrier" value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
