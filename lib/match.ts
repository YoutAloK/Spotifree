// Поиск трека из Spotify в каталоге Audius: нестрогое сравнение названия и исполнителя.
import { searchUrl } from './constants';
import type { ImportItem, Track } from './types';

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\s(feat|ft|featuring|prod)\.?\s.*$/, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUFFIX = /\s[-–—]\s.*\b(remaster(ed)?|version|edit|mix|live|mono|stereo|demo|bonus|acoustic|instrumental)\b.*$/i;
/** «Song - Remastered 2011» → «Song» */
export const cleanTitle = (t: string) => t.replace(SUFFIX, '').trim();

function grams(s: string): Map<string, number> {
  const m = new Map<string, number>();
  const t = ` ${s} `;
  for (let i = 0; i < t.length - 1; i++) {
    const g = t.slice(i, i + 2);
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** Коэффициент Дайса по биграммам: 0…1 */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const A = grams(a);
  const B = grams(b);
  let inter = 0;
  let total = 0;
  for (const [g, n] of A) {
    inter += Math.min(n, B.get(g) ?? 0);
    total += n;
  }
  for (const n of B.values()) total += n;
  return total ? (2 * inter) / total : 0;
}

const containsWords = (hay: string, needle: string) => needle.length >= 3 && ` ${hay} `.includes(` ${needle} `);

export function score(item: ImportItem, t: Track): number {
  const it = norm(cleanTitle(item.title));
  const ia = norm(item.artist);
  const ct = norm(t.title);
  const ca = norm(t.artist);
  if (!it || !ct) return 0;

  let ts = similarity(it, ct);
  if (it.length >= 4 && containsWords(ct, it)) ts = Math.max(ts, 0.9);
  if (ts < 0.6) return 0;

  // без исполнителя доверяем только длинным/составным названиям — «Intro» совпадёт с чем угодно
  if (!ia) return it.length >= 8 || it.includes(' ') ? ts * 0.8 : 0;
  // на Audius исполнитель часто указан в названии: «Artist - Song (Remix)»
  const as = Math.max(similarity(ia, ca), containsWords(ct, ia) || containsWords(ca, ia) ? 0.9 : 0);
  if (as < 0.4) return 0;
  return 0.6 * ts + 0.4 * as;
}

export function pickBest(item: ImportItem, list: Track[], threshold = 0.65): Track | null {
  let best: Track | null = null;
  let bestScore = threshold;
  for (const t of list) {
    const s = score(item, t);
    if (s >= bestScore) {
      best = t;
      bestScore = s;
    }
  }
  return best;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function search(q: string): Promise<Track[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(searchUrl(q, 10));
      if (res.ok) return (await res.json()) as Track[];
    } catch {
      /* сеть моргнула — пробуем ещё раз */
    }
    await sleep(700 * (attempt + 1));
  }
  return [];
}

export async function findMatch(item: ImportItem): Promise<Track | null> {
  const title = cleanTitle(item.title);
  const queries = item.artist ? [`${item.artist} ${title}`, title] : [title];
  for (const q of queries) {
    const best = pickBest(item, await search(q));
    if (best) return best;
  }
  return null;
}

export async function matchAll(
  items: ImportItem[],
  opts: { concurrency?: number; onResult?: (found: boolean) => void } = {},
): Promise<{ found: Track[]; missing: ImportItem[] }> {
  const results: (Track | null)[] = items.map(() => null);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      const t = await findMatch(items[i]);
      results[i] = t;
      opts.onResult?.(t !== null);
    }
  };
  const n = Math.max(1, Math.min(opts.concurrency ?? 4, items.length));
  await Promise.all(Array.from({ length: n }, () => worker()));

  const found: Track[] = [];
  const missing: ImportItem[] = [];
  const seen = new Set<string>();
  items.forEach((it, i) => {
    const t = results[i];
    if (!t) missing.push(it);
    else if (!seen.has(t.id)) {
      seen.add(t.id);
      found.push(t);
    }
  });
  return { found, missing };
}
