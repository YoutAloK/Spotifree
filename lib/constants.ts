export const AUDIUS_API = 'https://api.audius.co/v1';
export const APP_NAME = 'spotifree';

/** Прямая ссылка на поток: браузер идёт в Audius сам, наш сервер не нагружается */
export const streamUrl = (id: string) =>
  `${AUDIUS_API}/tracks/${encodeURIComponent(id)}/stream?app_name=${APP_NAME}`;

export const TIMES = ['week', 'month', 'year', 'allTime'] as const;
export type Time = (typeof TIMES)[number];

export const searchUrl = (q: string, limit = 20) =>
  `/api/search?q=${encodeURIComponent(q)}&limit=${limit}`;

export const trendingUrl = (opts: { genre?: string; time?: Time; limit?: number } = {}) => {
  const p = new URLSearchParams({ time: opts.time ?? 'week', limit: String(opts.limit ?? 30) });
  if (opts.genre) p.set('genre', opts.genre);
  return `/api/trending?${p.toString()}`;
};
