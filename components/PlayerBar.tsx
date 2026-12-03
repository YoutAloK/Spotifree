'use client';
import { useEffect, useState } from 'react';
import { fmtTime } from '@/lib/format';
import { toggleLike, useLibrary } from '@/lib/library';
import { usePlayer, useProgress } from '@/lib/player';
import { openTrackMenu } from '@/lib/ui-store';
import { Cover } from './Cover';
import {
  ChevronDownIcon,
  HeartIcon,
  MoreIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  RepeatIcon,
  ShuffleIcon,
} from './icons';

function PlayGlyph({ size }: { size: number }) {
  const p = usePlayer();
  if (p.playing && p.buffering) return <span className="spin" style={{ width: size * 0.8, height: size * 0.8 }} />;
  return p.playing ? <PauseIcon size={size} /> : <PlayIcon size={size} />;
}

/** Мини-плеер над нижним меню + полноэкранный плеер */
export function PlayerBar() {
  const p = usePlayer();
  const { time, duration } = useProgress();
  const lib = useLibrary();
  const [open, setOpen] = useState(false);
  const t = p.current;
  if (!t) return null;

  const liked = lib.liked.some((x) => x.id === t.id);
  const total = duration || t.duration;
  const pct = total ? Math.min(100, (time / total) * 100) : 0;

  return (
    <>
      <div className="mini">
        <button className="mini-main" onClick={() => setOpen(true)} aria-label="Открыть плеер">
          <Cover src={t.art} size={40} />
          <span className="meta">
            <b>{t.title}</b>
            <span>{t.artist}</span>
          </span>
        </button>
        <button className={`icon-btn${liked ? ' on' : ''}`} onClick={() => toggleLike(t)} aria-label="Нравится">
          <HeartIcon size={22} filled={liked} />
        </button>
        <button className="icon-btn strong" onClick={p.toggle} aria-label={p.playing ? 'Пауза' : 'Играть'}>
          <PlayGlyph size={26} />
        </button>
        <div className="mini-progress">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
      <FullPlayer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function FullPlayer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = usePlayer();
  const { time, duration } = useProgress();
  const lib = useLibrary();
  const [drag, setDrag] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const t = p.current;
  if (!t) return null;
  const liked = lib.liked.some((x) => x.id === t.id);
  const max = Math.max(1, Math.round(duration || t.duration || 0));
  const shown = Math.min(drag ?? time, max);
  const upNext = p.queue[p.index + 1];
  const commit = () => {
    if (drag !== null) {
      p.seek(drag);
      setDrag(null);
    }
  };

  return (
    <div className={`full${open ? ' open' : ''}`} aria-hidden={!open}>
      <div className="full-inner">
        <div className="full-top">
          <button className="ctrl" onClick={onClose} aria-label="Свернуть">
            <ChevronDownIcon size={28} />
          </button>
          <span className="small muted">Сейчас играет</span>
          <button className="ctrl" onClick={() => openTrackMenu(t)} aria-label="Ещё">
            <MoreIcon size={24} />
          </button>
        </div>

        <Cover src={t.art} className="full-art" />

        <div className="full-info">
          <span className="meta">
            <b className="full-title">{t.title}</b>
            <span>{t.artist}</span>
          </span>
          <button className={`ctrl${liked ? ' on' : ''}`} onClick={() => toggleLike(t)} aria-label="Нравится">
            <HeartIcon size={26} filled={liked} />
          </button>
        </div>

        <input
          className="seek"
          type="range"
          min={0}
          max={max}
          step={1}
          value={shown}
          aria-label="Перемотка"
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={commit}
          onTouchEnd={commit}
          onKeyUp={commit}
          onBlur={commit}
        />
        <div className="times">
          <span>{fmtTime(shown)}</span>
          <span>{fmtTime(max)}</span>
        </div>

        <div className="controls">
          <button className={`ctrl${p.shuffle ? ' on' : ' dim'}`} onClick={p.toggleShuffle} aria-label="Перемешать">
            <ShuffleIcon size={22} />
          </button>
          <button className="ctrl" onClick={p.prev} aria-label="Предыдущий">
            <PrevIcon size={34} />
          </button>
          <button className="big-play" onClick={p.toggle} aria-label={p.playing ? 'Пауза' : 'Играть'}>
            <PlayGlyph size={30} />
          </button>
          <button className="ctrl" onClick={p.next} aria-label="Следующий">
            <NextIcon size={34} />
          </button>
          <button
            className={`ctrl repeat${p.repeat !== 'off' ? ' on' : ' dim'}`}
            onClick={p.cycleRepeat}
            aria-label="Повтор"
          >
            <RepeatIcon size={22} />
            {p.repeat === 'one' && <span className="badge">1</span>}
          </button>
        </div>

        <p className="up-next small muted">{upNext ? `Далее: ${upNext.title} · ${upNext.artist}` : ' '}</p>
        <p className="credit small muted">Музыка из открытого каталога Audius — бесплатно и легально</p>
      </div>
    </div>
  );
}
