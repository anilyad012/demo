'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../components/api';

export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch('/api/leaderboard', { cache: 'no-store' });
        setRows(data);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    load();
  }, []);

  return (
    <div>
      <h1 className="mb-4 text-3xl font-bold">Leaderboard</h1>
      {error ? <p className="mb-4 text-amber-300">{error}</p> : null}
      <div className="overflow-hidden rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Predictions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.username} className="border-t border-slate-800">
                <td className="px-4 py-3">{index + 1}</td>
                <td className="px-4 py-3">{row.username}</td>
                <td className="px-4 py-3">{row.total_points}</td>
                <td className="px-4 py-3">{row.total_predictions}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-4 py-6 text-center text-slate-400">
                  No predictions yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
