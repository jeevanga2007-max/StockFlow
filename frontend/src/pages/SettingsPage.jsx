import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function SettingsPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get('/health').then((res) => setHealth(res.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings &amp; System Info</h2>
        <p className="text-sm text-slate-500">Current account and database connection details</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-700 uppercase">Signed-In Account</h3>
        <p className="text-sm"><span className="text-slate-500">Name:</span> {user?.full_name}</p>
        <p className="text-sm"><span className="text-slate-500">Email:</span> {user?.email}</p>
        <p className="text-sm"><span className="text-slate-500">Role:</span> {user?.role}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-700 uppercase">Backend &amp; PostgreSQL Status</h3>
        <p className="text-sm"><span className="text-slate-500">Service:</span> {health?.service || 'StockFlow API'}</p>
        <p className="text-sm"><span className="text-slate-500">Database:</span> {health?.database || 'checking...'}</p>
        <p className="text-sm"><span className="text-slate-500">Environment:</span> {health?.environment || 'development'}</p>
      </div>
    </div>
  );
}
