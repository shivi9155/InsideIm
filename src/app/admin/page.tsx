"use client";

import React from 'react';

export default function AdminPage() {
  const [history, setHistory] = React.useState<any[]>([]);
  const [subs, setSubs] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [hRes, sRes] = await Promise.all([fetch('/api/history'), fetch('/api/subscriptions')]);
        const hJson = await hRes.json();
        const sJson = await sRes.json();
        setHistory(hJson.data || []);
        setSubs(sJson.data || []);
      } catch (e) {
        console.warn('Failed to load admin data', e);
      } finally {
        setLoading(false);
      }
    };
    void fetchAll();
  }, []);

  const refresh = async () => {
    setLoading(true);
    try {
      const [hRes, sRes] = await Promise.all([fetch('/api/history'), fetch('/api/subscriptions')]);
      const hJson = await hRes.json();
      const sJson = await sRes.json();
      setHistory(hJson.data || []);
      setSubs(sJson.data || []);
    } catch (e) {
      console.warn('Failed to refresh admin data', e);
    } finally {
      setLoading(false);
    }
  };

  const updateSubscription = async (id: string, active: boolean) => {
    try {
      await fetch(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
      await refresh();
    } catch (e) {
      console.warn('Failed to update subscription', e);
    }
  };

  const deleteSubscription = async (id: string) => {
    try {
      await fetch(`/api/subscriptions/${id}`, { method: 'DELETE' });
      await refresh();
    } catch (e) {
      console.warn('Failed to delete subscription', e);
    }
  };

  const deleteHistory = async (id: string) => {
    try {
      await fetch(`/api/history/${id}`, { method: 'DELETE' });
      await refresh();
    } catch (e) {
      console.warn('Failed to delete history item', e);
    }
  };

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      {loading && <div>Loading...</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h2 className="font-semibold mb-3">Subscriptions</h2>
          {subs.length === 0 ? (
            <div className="text-zinc-400">No subscriptions found.</div>
          ) : (
            <div className="space-y-3">
              {subs.map((s) => (
                <div key={s.id} className="p-3 rounded-md border border-zinc-800 bg-zinc-950">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="text-sm text-zinc-400">Session</div>
                      <div className="font-semibold">{s.session_id}</div>
                    </div>
                    <div className="text-sm text-zinc-400">{s.active ? 'Active' : 'Inactive'}</div>
                  </div>
                  <div className="mt-2 text-xs text-zinc-400">{s.created_at}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => updateSubscription(s.id, !s.active)} className="rounded-md bg-cyan-500 px-3 py-1 text-xs font-semibold text-zinc-900">
                      {s.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => deleteSubscription(s.id)} className="rounded-md bg-rose-500 px-3 py-1 text-xs font-semibold text-white">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h2 className="font-semibold mb-3">Research History</h2>
          {history.length === 0 ? (
            <div className="text-zinc-400">No history found.</div>
          ) : (
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h.id} className="p-3 rounded-md border border-zinc-800 bg-zinc-950">
                  <div className="flex justify-between">
                    <div>
                      <div className="text-sm text-zinc-400">{h.company_name}</div>
                      <div className="font-semibold">{h.decision}</div>
                    </div>
                    <div className="text-sm text-zinc-400">{new Date(h.created_at).toLocaleString()}</div>
                  </div>
                  <div className="mt-2 text-xs text-zinc-400">{h.reasoning ? h.reasoning.substring(0, 200) + '...' : ''}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => deleteHistory(h.id)} className="rounded-md bg-rose-500 px-3 py-1 text-xs font-semibold text-white">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
