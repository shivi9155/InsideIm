"use client";

import React from 'react';

export default function HistoryPage() {
  const [history, setHistory] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const sessionId = typeof window !== 'undefined' ? window.localStorage.getItem('investment-agent-session') : null;

  React.useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const url = `/api/history${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data?.data) setHistory(data.data);
      } catch (e) {
        console.warn('Failed to load history', e);
      } finally {
        setLoading(false);
      }
    };
    void fetchHistory();
  }, [sessionId]);

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-4">History</h1>
      {loading && <div>Loading...</div>}
      {!loading && history.length === 0 && <div className="text-zinc-400">No history available.</div>}
      <div className="mt-4 space-y-4">
        {history.map((item: any) => (
          <div key={item.id} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-zinc-400">{item.company_name}</div>
                <div className="font-semibold">{item.decision}</div>
              </div>
              <div className="text-xs text-zinc-500">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="mt-3 text-sm text-zinc-300">{item.reasoning ? item.reasoning.substring(0, 240) + '...' : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
