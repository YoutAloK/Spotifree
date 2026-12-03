'use client';
import { useEffect, useState } from 'react';
import { tracksWord } from '@/lib/format';
import { addToPlaylist, createPlaylist, toggleLike, useLibrary } from '@/lib/library';
import { usePlayer } from '@/lib/player';
import { closeTrackMenu, toast, useTrackMenu } from '@/lib/ui-store';
import { Cover } from './Cover';
import { HeartIcon, NextIcon, PlusIcon } from './icons';

/** Нижняя шторка с действиями над треком */
export function TrackMenu() {
  const menu = useTrackMenu();
  const lib = useLibrary();
  const player = usePlayer();
  const [view, setView] = useState<'main' | 'pick'>('main');
  const [name, setName] = useState('');

  useEffect(() => {
    if (!menu) {
      setView('main');
      setName('');
    }
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTrackMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  if (!menu) return null;
  const { track, extra } = menu;
  const liked = lib.liked.some((t) => t.id === track.id);
  const act = (fn: () => void) => () => {
    fn();
    closeTrackMenu();
  };

  return (
    <>
      <div className="backdrop" onClick={closeTrackMenu} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Действия с треком">
        <div className="sheet-grip" />
        <div className="sheet-head">
          <Cover src={track.art} size={48} />
          <span className="meta">
            <b>{track.title}</b>
            <span>{track.artist}</span>
          </span>
        </div>

        {view === 'main' ? (
          <>
            <button
              className="sheet-item"
              onClick={act(() => {
                player.playNext(track);
                toast('Сыграет следующим');
              })}
            >
              <NextIcon size={22} /> Играть следующим
            </button>
            <button
              className="sheet-item"
              onClick={act(() => toast(toggleLike(track) ? 'Добавлено в любимые' : 'Удалено из любимых'))}
            >
              <HeartIcon size={22} filled={liked} /> {liked ? 'Убрать из любимых' : 'Нравится'}
            </button>
            <button className="sheet-item" onClick={() => setView('pick')}>
              <PlusIcon size={22} /> Добавить в плейлист
            </button>
            {extra.map((a) => (
              <button key={a.label} className={`sheet-item${a.danger ? ' danger' : ''}`} onClick={act(a.run)}>
                {a.label}
              </button>
            ))}
          </>
        ) : (
          <>
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                const n = name.trim();
                if (!n) return;
                createPlaylist(n, [track], { source: 'user' });
                toast(`Создан плейлист «${n}»`);
                closeTrackMenu();
              }}
            >
              <input className="input" placeholder="Новый плейлист" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn primary" type="submit" disabled={!name.trim()}>
                Создать
              </button>
            </form>
            {lib.playlists.map((p) => (
              <button
                key={p.id}
                className="sheet-item"
                onClick={act(() =>
                  toast(addToPlaylist(p.id, track) ? `Добавлено в «${p.name}»` : 'Уже есть в этом плейлисте'),
                )}
              >
                <Cover src={p.tracks[0]?.art} size={40} />
                <span className="meta">
                  <b>{p.name}</b>
                  <span>{tracksWord(p.tracks.length)}</span>
                </span>
              </button>
            ))}
          </>
        )}
      </div>
    </>
  );
}
