// Разбор того, что можно вытащить из Spotify без Premium и без API:
//  • CSV из exportify.net (по файлу на плейлист);
//  • официальная выгрузка «Скачать свои данные»: Playlist1.json, YourLibrary.json,
//    StreamingHistory_music_*.json и расширенная история Streaming_History_Audio_*.json;
//  • обычный текст «Исполнитель - Название» построчно.
import type { ImportGroup, ImportItem } from './types';

export type Play = { title: string; artist: string; ms: number };
export type Parsed = { groups: ImportGroup[]; plays: Record<string, Play>; skipped: string[] };
export type ImportResult = { groups: ImportGroup[]; taste: Record<string, number>; skipped: string[] };

export const emptyParsed = (): Parsed => ({ groups: [], plays: {}, skipped: [] });

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function dedupeItems(items: ImportItem[]): ImportItem[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    const k = `${i.artist.toLowerCase()}|${i.title.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function parseCSV(text: string): string[][] {
  const s = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

const firstArtist = (s: string) => (s.split(/\s*[,;]\s*/)[0] ?? '').trim();

export function csvGroup(name: string, text: string): ImportGroup | null {
  const rows = parseCSV(text);
  const header = rows.shift();
  if (!header) return null;
  const h = header.map((x) => x.trim().toLowerCase());
  const ti = h.findIndex((x) => ['track name', 'name', 'title', 'song', 'track'].includes(x));
  let ai = h.findIndex((x) => x.startsWith('artist name'));
  if (ai < 0) ai = h.findIndex((x) => x.includes('artist') && !x.includes('uri') && !x.includes(' id'));
  if (ti < 0) return null;
  const items = rows
    .map((r) => ({ title: (r[ti] ?? '').trim(), artist: ai >= 0 ? firstArtist(r[ai] ?? '') : '' }))
    .filter((i) => i.title);
  return { name, items: dedupeItems(items) };
}

function fromJSON(data: unknown, out: Parsed): boolean {
  let hit = false;

  // Playlist1.json: { playlists: [{ name, items: [{ track: { trackName, artistName } }] }] }
  if (isObj(data) && Array.isArray(data.playlists)) {
    for (const p of data.playlists) {
      if (!isObj(p)) continue;
      const items: ImportItem[] = [];
      for (const it of Array.isArray(p.items) ? p.items : []) {
        if (!isObj(it)) continue;
        const tr = it.track;
        if (!isObj(tr)) continue;
        const title = str(tr.trackName);
        if (title) items.push({ title, artist: str(tr.artistName) });
      }
      if (items.length) {
        out.groups.push({ name: str(p.name) || 'Плейлист Spotify', items: dedupeItems(items) });
        hit = true;
      }
    }
  }

  // YourLibrary.json: { tracks: [{ artist, album, track, uri }] }
  if (isObj(data) && Array.isArray(data.tracks)) {
    const items: ImportItem[] = [];
    for (const t of data.tracks) {
      if (!isObj(t)) continue;
      const title = str(t.track);
      if (title) items.push({ title, artist: str(t.artist) });
    }
    if (items.length) {
      out.groups.push({ name: 'Сохранённые в Spotify', items: dedupeItems(items) });
      hit = true;
    }
  }

  // История прослушиваний (обычная и расширенная) — для рекомендаций и «Топа»
  if (Array.isArray(data)) {
    for (const e of data) {
      if (!isObj(e)) continue;
      const title = str(e.trackName) || str(e.master_metadata_track_name);
      const artist = str(e.artistName) || str(e.master_metadata_album_artist_name);
      const ms = num(e.msPlayed) || num(e.ms_played);
      if (!title || !artist) continue;
      const key = `${artist.toLowerCase()}\u0000${title.toLowerCase()}`;
      const prev = out.plays[key];
      out.plays[key] = { title, artist, ms: (prev ? prev.ms : 0) + ms };
      hit = true;
    }
  }
  return hit;
}

export function parseImportFile(fileName: string, text: string, out: Parsed): void {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || 'Плейлист';
  const t = text.trim();
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      if (fromJSON(JSON.parse(t), out)) return;
    } catch {
      /* не JSON — пробуем как CSV */
    }
  }
  const g = csvGroup(base, text);
  if (g && g.items.length) out.groups.push(g);
  else out.skipped.push(fileName);
}

export function parseText(text: string): { items: ImportItem[]; skipped: number } {
  let skipped = 0;
  const items: ImportItem[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*\d+[.)]\s*/, '').trim();
    if (!line) continue;
    if (/^https?:\/\//i.test(line)) {
      skipped++;
      continue;
    }
    const parts = line.split(/\s+[-–—]\s+/);
    if (parts.length >= 2) items.push({ artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() });
    else items.push({ artist: '', title: line });
  }
  return { items: dedupeItems(items.filter((i) => i.title)), skipped };
}

/** Собирает итог: плейлисты + «Топ из истории» + веса исполнителей для рекомендаций */
export function finalize(p: Parsed): ImportResult {
  const plays = Object.values(p.plays);
  const groups = [...p.groups];
  const taste: Record<string, number> = {};
  for (const pl of plays) taste[pl.artist] = (taste[pl.artist] ?? 0) + pl.ms / 60000;
  const top = plays
    .filter((x) => x.ms >= 60000)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 100)
    .map(({ title, artist }) => ({ title, artist }));
  if (top.length) groups.unshift({ name: 'Топ из истории Spotify', items: top });
  const trimmed = Object.fromEntries(
    Object.entries(taste)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 200),
  );
  return { groups, taste: trimmed, skipped: p.skipped };
}
