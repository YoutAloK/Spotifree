'use client';
import Link from 'next/link';
import { useState } from 'react';
import { PlaylistCover } from '@/components/Cover';
import { HeartIcon, PlusIcon } from '@/components/icons';
import { tracksWord } from '@/lib/format';
import { createPlaylist, useLibrary, useMounted } from '@/lib/library';
import { toast } from '@/lib/ui-store';

export default function LibraryPage() {
  const lib = useLibrary();
  const mounted = useMounted();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  return (
    <div className="page">
      <div className="title-row">
        <h1 className="h1">Медиатека</h1>
        <button className="icon-btn" onClick={() => setCreating((v) => !v)} aria-label="Новый плейлист">
          <PlusIcon size={26} />
        </button>
      </div>

      {creating && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            createPlaylist(name, [], { source: 'user' });
            toast(`Создан плейлист «${name.trim()}»`);
            setName('');
            setCreating(false);
          }}
        >
          <input className="input" autoFocus placeholder="Название плейлиста" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn primary" type="submit" disabled={!name.trim()}>
            Создать
          </button>
        </form>
      )}

      <Link href="/playlist/liked" className="list-item">
        <span className="cover liked-cover" style={{ width: 56, height: 56 }}>
          <HeartIcon size={24} filled />
        </span>
        <span className="meta">
          <b>Любимые треки</b>
          <span>{mounted ? tracksWord(lib.liked.length) : ' '}</span>
        </span>
      </Link>

      {mounted &&
        lib.playlists.map((p) => (
          <Link key={p.id} href={`/playlist/${p.id}`} className="list-item">
            <PlaylistCover tracks={p.tracks} size={56} />
            <span className="meta">
              <b>{p.name}</b>
              <span>
                {p.source === 'spotify' ? 'Из Spotify · ' : 'Плейлист · '}
                {tracksWord(p.tracks.length)}
              </span>
            </span>
          </Link>
        ))}

      {mounted && !lib.playlists.length && (
        <div className="panel" style={{ marginTop: 16 }}>
          <p style={{ margin: '0 0 12px' }}>Плейлистов пока нет. Перенеси их из Spotify или создай свой кнопкой «+».</p>
          <Link href="/import" className="btn primary">
            Импорт из Spotify
          </Link>
        </div>
      )}
    </div>
  );
}
