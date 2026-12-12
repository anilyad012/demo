'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../components/api';

export default function AdminPage() {
  const [state, setState] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [message, setMessage] = useState('');

  async function refresh() {
    try {
      const [stateData, roundsData] = await Promise.all([
        apiFetch('/api/state', { cache: 'no-store' }),
        apiFetch('/api/rounds', { cache: 'no-store' })
      ]);
      setState(stateData);
      setRounds(roundsData);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function startRounds() {
    try {
      const data = await apiFetch('/api/admin/start', { method: 'POST' });
      setMessage(data.message);
      refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function stopRounds() {
    try {
      const data = await apiFetch('/api/admin/stop', { method: 'POST' });
      setMessage(data.message);
      refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Controls</h1>
      <p className="text-slate-300">Start or stop 60-second rounds.</p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={startRounds}
          className="rounded bg-emerald-600 px-4 py-2 font-semibold"
        >
          Start Rounds
        </button>
        <button
          type="button"
          onClick={stopRounds}
          className="rounded bg-rose-600 px-4 py-2 font-semibold"
        >
          Stop Rounds
        </button>
        <span className="rounded bg-slate-800 px-3 py-1 text-sm">
          Status: {state?.gameActive ? 'Running' : 'Stopped'}
        </span>
      </div>

      {message ? <p className="text-amber-300">{message}</p> : null}

      <section>
        <h2 className="mb-3 text-xl font-semibold">Recent Rounds</h2>
        <div className="overflow-hidden rounded-xl border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900">
              <tr>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Predictions</th>
              </tr>
            </thead>
            <tbody>
              {rounds.map((round) => (
                <tr key={round.id} className="border-t border-slate-800">
                  <td className="px-4 py-3">#{round.id}</td>
                  <td className="px-4 py-3 capitalize">{round.status}</td>
                  <td className="px-4 py-3 capitalize">{round.result || '-'}</td>
                  <td className="px-4 py-3">{round.predictions_count}</td>
                </tr>
              ))}
              {rounds.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-6 text-center text-slate-400">
                    No rounds yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
