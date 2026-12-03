'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { PlaylistCover } from '@/components/Cover';
import { ChevronLeftIcon, EditIcon, HeartIcon, PauseIcon, PlayIcon, ShuffleIcon, TrashIcon } from '@/components/icons';
import { TrackList } from '@/components/TrackList';
import { fmtTotal, tracksWord } from '@/lib/format';
import {
  addTracksToPlaylist,
  deletePlaylist,
  removeFromPlaylist,
  renamePlaylist,
  setMissing,
  useLibrary,
  useMounted,
} from '@/lib/library';
import { matchAll } from '@/lib/match';
import { usePlayer } from '@/lib/player';
import type { Playlist } from '@/lib/types';
import { toast } from '@/lib/ui-store';

export default function PlaylistPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const router = useRouter();
  const lib = useLibrary();
  const mounted = useMounted();
  const player = usePlayer();
  const [mode, setMode] = useState<'none' | 'rename' | 'delete'>('none');
  const [name, setName] = useState('');
  const [retry, setRetry] = useState<{ done: number; total: number } | null>(null);

  const isLiked = id === 'liked';
  const pl: Playlist | undefined = isLiked
    ? { id: 'liked', name: 'Любимые треки', tracks: lib.liked, createdAt: 0 }
    : lib.playlists.find((p) => p.id === id);

  if (!mounted) return <div className="page" />;
  if (!pl) {
    return (
      <div className="page">
        <p>Плейлист не найден — возможно, он удалён.</p>
        <Link href="/library" className="btn">
          В медиатеку
        </Link>
      </div>
    );
  }

  const tracks = pl.tracks;
  const ids = new Set(tracks.map((t) => t.id));
  const fromHere = !!player.current && ids.has(player.current.id);
  const total = tracks.reduce((s, t) => s + (t.duration || 0), 0);
  const missing = pl.missing ?? [];

  async function retryMissing(p: Playlist) {
    const items = p.missing ?? [];
    if (!items.length) return;
    let done = 0;
    setRetry({ done, total: items.length });
    const res = await matchAll(items, {
      onResult: () => {
        done += 1;
        setRetry({ done, total: items.length });
      },
    });
    addTracksToPlaylist(p.id, res.found);
    setMissing(p.id, res.missing);
    setRetry(null);
    toast(res.found.length ? `Нашлось ещё: ${tracksWord(res.found.length)}` : 'Пока ничего нового не нашлось');
  }

  return (
    <div className="page">
      <Link href="/library" className="back">
        <ChevronLeftIcon size={20} /> Медиатека
      </Link>

      <div className="pl-head">
        {isLiked ? (
          <span className="cover liked-cover" style={{ width: 200, height: 200 }}>
            <HeartIcon size={80} filled />
          </span>
        ) : (
          <PlaylistCover tracks={tracks} size={200} />
        )}
        {mode === 'rename' ? (
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              renamePlaylist(pl.id, name);
              setMode('none');
            }}
          >
            <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn primary" type="submit" disabled={!name.trim()}>
              ОК
            </button>
          </form>
        ) : (
          <h1 className="pl-title">{pl.name}</h1>
        )}
        <p className="small muted">
          {pl.source === 'spotify' ? 'Из Spotify · ' : ''}
          {tracksWord(tracks.length)}
          {total > 0 ? ` · ${fmtTotal(total)}` : ''}
        </p>
      </div>

      <div className="pl-actions">
        <button
          className="play-fab"
          disabled={!tracks.length}
          onClick={() => (fromHere ? player.toggle() : player.playList(tracks, 0))}
          aria-label={fromHere && player.playing ? 'Пауза' : 'Играть'}
        >
          {fromHere && player.playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
        </button>
        <button className="ctrl" disabled={!tracks.length} onClick={() => player.playShuffled(tracks)} aria-label="Перемешать">
          <ShuffleIcon size={22} />
        </button>
        <span className="spacer" />
        {!isLiked && (
          <>
            <button
              className="ctrl dim"
              aria-label="Переименовать"
              onClick={() => {
                setName(pl.name);
                setMode(mode === 'rename' ? 'none' : 'rename');
              }}
            >
              <EditIcon size={20} />
            </button>
            <button className="ctrl dim" aria-label="Удалить" onClick={() => setMode(mode === 'delete' ? 'none' : 'delete')}>
              <TrashIcon size={20} />
            </button>
          </>
        )}
      </div>

      {mode === 'delete' && (
        <div className="panel">
          <p style={{ margin: '0 0 12px' }}>Удалить «{pl.name}»? Это нельзя отменить.</p>
          <div className="btn-row">
            <button className="btn" onClick={() => setMode('none')}>
              Отмена
            </button>
            <button
              className="btn danger"
              onClick={() => {
                deletePlaylist(pl.id);
                toast('Плейлист удалён');
                router.push('/library');
              }}
            >
              Удалить
            </button>
          </div>
        </div>
      )}

      {tracks.length ? (
        <TrackList
          tracks={tracks}
          extra={
            isLiked
              ? undefined
              : (t) => [{ label: 'Убрать из этого плейлиста', danger: true, run: () => removeFromPlaylist(pl.id, t.id) }]
          }
        />
      ) : (
        <p className="muted">
          {isLiked ? 'Нажимай ♥ у треков — они появятся здесь.' : 'Пока пусто. Добавляй треки через «⋯» → «Добавить в плейлист».'}
        </p>
      )}

      {missing.length > 0 && (
        <details className="missing">
          <summary>
            Не нашлось в бесплатном каталоге: {tracksWord(missing.length)}
          </summary>
          <p className="small muted">
            В открытом каталоге в основном независимые артисты, поэтому часть треков из Spotify может отсутствовать. Каталог
            пополняется — можно поискать снова.
          </p>
          {retry ? (
            <div className="progress-wrap">
              <div className="progress">
                <i style={{ width: `${(retry.done / retry.total) * 100}%` }} />
              </div>
              <span className="small muted">
                {retry.done} из {retry.total}
              </span>
            </div>
          ) : (
            <button className="btn" onClick={() => retryMissing(pl)}>
              Поискать снова
            </button>
          )}
          <ul className="missing-list">
            {missing.slice(0, 200).map((m, i) => (
              <li key={`${m.artist}-${m.title}-${i}`}>
                {m.artist ? `${m.artist} — ` : ''}
                {m.title}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
