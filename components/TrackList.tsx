'use client';
import { usePlayer } from '@/lib/player';
import type { Track } from '@/lib/types';
import { openTrackMenu, type SheetAction } from '@/lib/ui-store';
import { Cover } from './Cover';
import { MoreIcon } from './icons';

export function Equalizer({ paused }: { paused: boolean }) {
  return (
    <span className={`eq${paused ? ' paused' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export function TrackList({ tracks, extra }: { tracks: Track[]; extra?: (t: Track) => SheetAction[] }) {
  const player = usePlayer();
  return (
    <div className="tracks">
      {tracks.map((t, i) => {
        const now = player.current?.id === t.id;
        return (
          <div key={`${t.id}-${i}`} className={`row${now ? ' now' : ''}`}>
            <button className="row-main" onClick={() => player.playList(tracks, i)}>
              <Cover src={t.art} size={48} />
              <span className="meta">
                <b>
                  {now && <Equalizer paused={!player.playing} />}
                  {t.title}
                </b>
                <span>{t.artist}</span>
              </span>
            </button>
            <button className="icon-btn" aria-label="Ещё" onClick={() => openTrackMenu(t, extra?.(t))}>
              <MoreIcon size={20} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function TrackRail({ tracks }: { tracks: Track[] }) {
  const player = usePlayer();
  return (
    <div className="rail">
      {tracks.map((t, i) => (
        <button
          key={`${t.id}-${i}`}
          className={`card${player.current?.id === t.id ? ' now' : ''}`}
          onClick={() => player.playList(tracks, i)}
        >
          <Cover src={t.art} size={140} />
          <b>{t.title}</b>
          <span>{t.artist}</span>
        </button>
      ))}
    </div>
  );
}
