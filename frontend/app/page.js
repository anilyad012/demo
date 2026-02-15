'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../components/api';

const COLORS = ['red', 'green', 'violet'];

export default function HomePage() {
  const [state, setState] = useState(null);
  const [username, setUsername] = useState('');
  const [selectedColor, setSelectedColor] = useState('red');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadState() {
    try {
      const data = await apiFetch('/api/state', { cache: 'no-store' });
      setState(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadState();
    const interval = setInterval(loadState, 1000);
    return () => clearInterval(interval);
  }, []);

  const countdown = useMemo(() => {
    if (!state?.currentRound?.end_time) {
      return 0;
    }
    return Math.max(0, Math.ceil((state.currentRound.end_time - Date.now()) / 1000));
  }, [state]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setIsSubmitting(true);
    try {
      const data = await apiFetch('/api/predict', {
        method: 'POST',
        body: JSON.stringify({ username, color: selectedColor })
      });
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Points-Only Color Prediction</h1>
      <p className="text-slate-300">
        Pick a color each 60-second round. Correct picks earn 10 points. No real money.
      </p>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="rounded bg-slate-800 px-3 py-1 text-sm">
            Rounds: {state?.gameActive ? 'Running' : 'Stopped'}
          </span>
          <span className="rounded bg-slate-800 px-3 py-1 text-sm">
            Time left: {countdown}s
          </span>
          <span className="rounded bg-slate-800 px-3 py-1 text-sm">
            Last result: {state?.latestRound?.result || 'N/A'}
          </span>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <input
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2"
            placeholder="Enter username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />

          <div className="flex gap-3">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setSelectedColor(color)}
                className={`rounded px-4 py-2 text-sm font-semibold capitalize transition ${
                  selectedColor === color
                    ? 'ring-2 ring-white bg-slate-700'
                    : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                {color}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !state?.gameActive}
            className="rounded bg-indigo-600 px-4 py-2 font-semibold disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Prediction'}
          </button>
        </form>

        {message ? <p className="mt-4 text-sm text-amber-300">{message}</p> : null}
      </section>
    </div>
  );
}
