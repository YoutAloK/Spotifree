'use client';
import { useCallback, useEffect, useState } from 'react';

const TTL = 5 * 60 * 1000;
const cache = new Map<string, { t: number; v: unknown }>();

function fresh<T>(url: string | null): T | undefined {
  if (!url) return undefined;
  const hit = cache.get(url);
  return hit && Date.now() - hit.t < TTL ? (hit.v as T) : undefined;
}

/** GET JSON с кэшем в памяти: при возврате на страницу данные появляются мгновенно */
export function useFetch<T>(url: string | null) {
  const [res, setRes] = useState<{ url: string; data?: T; error?: boolean } | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!url || fresh<T>(url) !== undefined) return;
    const ac = new AbortController();
    fetch(url, { signal: ac.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<T>;
      })
      .then((v) => {
        cache.set(url, { t: Date.now(), v });
        setRes({ url, data: v });
      })
      .catch(() => {
        if (!ac.signal.aborted) setRes({ url, error: true });
      });
    return () => ac.abort();
  }, [url, nonce]);

  const reload = useCallback(() => {
    if (url) cache.delete(url);
    setRes(null);
    setNonce((n) => n + 1);
  }, [url]);

  const cur = res && res.url === url ? res : null;
  const data = cur?.data ?? fresh<T>(url);
  const error = !data && !!cur?.error;
  return { data, error, loading: !!url && !data && !error, reload };
}
