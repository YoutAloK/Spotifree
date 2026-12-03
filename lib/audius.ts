// Серверный клиент публичного API Audius (бесплатная легальная музыка).
// Для чтения ключ не нужен; ответы кэшируются Next.js на 15 минут.
import { AUDIUS_API, APP_NAME, type Time } from './constants';
import type { Track } from './types';

type RawTrack = {
  id?: string;
  title?: string;
  genre?: string | null;
  duration?: number | null;
  is_streamable?: boolean;
  is_delete?: boolean;
  stream_conditions?: unknown;
  access?: { stream?: boolean } | null;
  artwork?: Record<string, string | undefined> | null;
  user?: { name?: string; handle?: string } | null;
};

export function toTrack(t: RawTrack | null | undefined): Track | null {
  if (!t || !t.id || !t.title) return null;
  // убираем удалённые и платные/закрытые треки — играем только то, что открыто всем
  if (t.is_streamable === false || t.is_delete) return null;
  if (t.stream_conditions) return null;
  if (t.access && t.access.stream === false) return null;
  const art = t.artwork?.['480x480'] || t.artwork?.['1000x1000'] || t.artwork?.['150x150'] || undefined;
  return {
    id: t.id,
    title: t.title,
    artist: t.user?.name || t.user?.handle || 'Неизвестный исполнитель',
    genre: t.genre || undefined,
    duration: typeof t.duration === 'number' ? t.duration : 0,
    art,
  };
}

async function get(path: string, query: Record<string, string | number>): Promise<RawTrack[]> {
  const params = new URLSearchParams({ app_name: APP_NAME });
  for (const [k, v] of Object.entries(query)) params.set(k, String(v));
  const res = await fetch(`${AUDIUS_API}${path}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new Error(`Audius responded ${res.status}`);
  const json = (await res.json()) as { data?: RawTrack[] };
  return Array.isArray(json.data) ? json.data : [];
}

const clean = (list: RawTrack[]) =>
  list.map((t) => toTrack(t)).filter((t): t is Track => t !== null);

export async function searchTracks(query: string, limit: number) {
  return clean(await get('/tracks/search', { query, limit }));
}

export async function trendingTracks(time: Time, genre: string | null, limit: number) {
  const q: Record<string, string | number> = { time, limit };
  if (genre) q.genre = genre;
  return clean(await get('/tracks/trending', q));
}
