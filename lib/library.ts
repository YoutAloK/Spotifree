'use client';
// Медиатека хранится в браузере (localStorage): плейлисты, любимые, история, «вкус».
import { useSyncExternalStore } from 'react';
import type { ImportItem, Playlist, Track } from './types';

export type LibraryState = {
  playlists: Playlist[];
  liked: Track[];
  history: Track[];
  /** исполнитель → вес, из истории Spotify и импортированных плейлистов */
  taste: Record<string, number>;
};

const KEY = 'spotifree:library:v1';
const EMPTY: LibraryState = { playlists: [], liked: [], history: [], taste: {} };

let state: LibraryState = EMPTY;
let loaded = false;
let storageHooked = false;
const listeners = new Set<() => void>();

function read(): LibraryState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<LibraryState>;
    return {
      playlists: Array.isArray(v.playlists) ? v.playlists : [],
      liked: Array.isArray(v.liked) ? v.liked : [],
      history: Array.isArray(v.history) ? v.history : [],
      taste: v.taste && typeof v.taste === 'object' ? v.taste : {},
    };
  } catch {
    return EMPTY;
  }
}

function ensure() {
  if (!loaded && typeof window !== 'undefined') {
    loaded = true;
    state = read();
  }
}

const emit = () => listeners.forEach((l) => l());

function update(fn: (s: LibraryState) => LibraryState) {
  ensure();
  state = fn(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* хранилище переполнено или запрещено — в памяти всё равно работает */
  }
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!storageHooked && typeof window !== 'undefined') {
    storageHooked = true;
    // синхронизация между вкладками
    window.addEventListener('storage', (e) => {
      if (e.key === KEY) {
        state = read();
        emit();
      }
    });
  }
  return () => {
    listeners.delete(l);
  };
}

export function useLibrary(): LibraryState {
  return useSyncExternalStore(
    subscribe,
    () => {
      ensure();
      return state;
    },
    () => EMPTY,
  );
}

const noopSubscribe = () => () => {};
/** false на сервере и при гидратации, true после — чтобы не мигали пустые списки */
export function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

const uid = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

function uniq(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}

export function createPlaylist(name: string, tracks: Track[] = [], extra: Partial<Playlist> = {}): string {
  const id = uid();
  const playlist: Playlist = {
    ...extra,
    id,
    name: name.trim() || 'Без названия',
    tracks: uniq(tracks),
    createdAt: Date.now(),
  };
  update((s) => ({ ...s, playlists: [playlist, ...s.playlists] }));
  return id;
}

export function addToPlaylist(id: string, track: Track): boolean {
  let added = false;
  update((s) => ({
    ...s,
    playlists: s.playlists.map((p) => {
      if (p.id !== id || p.tracks.some((t) => t.id === track.id)) return p;
      added = true;
      return { ...p, tracks: [...p.tracks, track] };
    }),
  }));
  return added;
}

export function addTracksToPlaylist(id: string, tracks: Track[]) {
  update((s) => ({
    ...s,
    playlists: s.playlists.map((p) => (p.id === id ? { ...p, tracks: uniq([...p.tracks, ...tracks]) } : p)),
  }));
}

export function removeFromPlaylist(id: string, trackId: string) {
  update((s) => ({
    ...s,
    playlists: s.playlists.map((p) => (p.id === id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p)),
  }));
}

export function setMissing(id: string, missing: ImportItem[]) {
  update((s) => ({
    ...s,
    playlists: s.playlists.map((p) => (p.id === id ? { ...p, missing } : p)),
  }));
}

export function renamePlaylist(id: string, name: string) {
  const n = name.trim();
  if (!n) return;
  update((s) => ({ ...s, playlists: s.playlists.map((p) => (p.id === id ? { ...p, name: n } : p)) }));
}

export function deletePlaylist(id: string) {
  update((s) => ({ ...s, playlists: s.playlists.filter((p) => p.id !== id) }));
}

/** возвращает true, если трек теперь в любимых */
export function toggleLike(track: Track): boolean {
  let liked = false;
  update((s) => {
    const has = s.liked.some((t) => t.id === track.id);
    liked = !has;
    return { ...s, liked: has ? s.liked.filter((t) => t.id !== track.id) : [track, ...s.liked] };
  });
  return liked;
}

export function pushHistory(track: Track) {
  update((s) => ({ ...s, history: [track, ...s.history.filter((t) => t.id !== track.id)].slice(0, 60) }));
}

export function addTaste(weights: Record<string, number>) {
  update((s) => {
    const merged: Record<string, number> = { ...s.taste };
    for (const [k, v] of Object.entries(weights)) if (k) merged[k] = (merged[k] ?? 0) + v;
    const top = Object.entries(merged)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 300);
    return { ...s, taste: Object.fromEntries(top) };
  });
}
