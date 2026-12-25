import { useCallback, useEffect, useState } from 'react';
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw new Error('Cannot reach the server. If it was idle, wait a few seconds and retry.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Load data on mount / when deps change; reload() refetches without flashing the spinner.
export function useLoad(fn, deps = []) {
  const [s, setS] = useState({ data: null, loading: true, error: '' });
  const run = useCallback((silent) => {
    if (!silent) setS((p) => ({ ...p, loading: true }));
    return fn().then((data) => setS({ data, loading: false, error: '' }))
      .catch((e) => setS({ data: null, loading: false, error: e.message }));
  }, deps); // eslint-disable-line
  useEffect(() => { run(); }, [run]);
  return { ...s, reload: () => run(true) };
}

export const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const toLocalInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
export function timeLeft(d) {
  const ms = new Date(d) - Date.now(), abs = Math.abs(ms);
  const days = Math.floor(abs / 864e5), hrs = Math.floor((abs % 864e5) / 36e5);
  const t = days ? `${days}d ${hrs}h` : `${hrs}h ${Math.floor((abs % 36e5) / 6e4)}m`;
  return ms < 0 ? `${t} overdue` : `${t} left`;
}
