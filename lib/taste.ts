import type { LibraryState } from './library';

/** Простые рекомендации: самые частые жанры и исполнители из медиатеки, лайков, истории и Spotify */
export function tasteProfile(s: LibraryState) {
  const genres = new Map<string, number>();
  const artists = new Map<string, number>();
  const add = (m: Map<string, number>, k: string | undefined, w: number) => {
    if (k) m.set(k, (m.get(k) ?? 0) + w);
  };

  for (const p of s.playlists) for (const t of p.tracks) {
    add(genres, t.genre, 1);
    add(artists, t.artist, 1);
  }
  for (const t of s.liked) {
    add(genres, t.genre, 3);
    add(artists, t.artist, 3);
  }
  s.history.forEach((t, i) => {
    const w = Math.max(0.5, 3 - i * 0.1);
    add(genres, t.genre, w);
    add(artists, t.artist, w);
  });

  const taste = Object.entries(s.taste);
  const max = taste.reduce((m, [, v]) => Math.max(m, v), 1);
  for (const [k, v] of taste) add(artists, k, (v / max) * 10);

  const top = (m: Map<string, number>) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return { genres: top(genres).slice(0, 3), artists: top(artists).slice(0, 3) };
}
