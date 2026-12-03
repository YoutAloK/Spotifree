'use client';
// Плеер: очередь, перемешивание, повтор, управление с экрана блокировки (Media Session).
// Воспроизведение запускается прямо в обработчике нажатия — так iOS Safari разрешает звук.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { streamUrl } from './constants';
import { pushHistory } from './library';
import type { Track } from './types';
import { toast } from './ui-store';

export type Repeat = 'off' | 'all' | 'one';

export type PlayerApi = {
  current: Track | null;
  queue: Track[];
  index: number;
  playing: boolean;
  buffering: boolean;
  shuffle: boolean;
  repeat: Repeat;
  playList: (list: Track[], index?: number) => void;
  playShuffled: (list: Track[]) => void;
  playNext: (t: Track) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
};

type Progress = { time: number; duration: number };
type Core = { queue: Track[]; index: number; original: Track[] | null };

const PlayerCtx = createContext<PlayerApi | null>(null);
const ProgressCtx = createContext<Progress>({ time: 0, duration: 0 });

function shuffled<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function setMediaMetadata(t: Track) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist,
      album: 'Spotifree',
      artwork: t.art ? [{ src: t.art, sizes: '480x480', type: 'image/jpeg' }] : [],
    });
  } catch {
    /* старые браузеры */
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [core, setCore] = useState<Core>({ queue: [], index: -1, original: null });
  const coreRef = useRef(core);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const shuffleRef = useRef(false);
  const [repeat, setRepeat] = useState<Repeat>('off');
  const repeatRef = useRef<Repeat>('off');
  const [progress, setProgress] = useState<Progress>({ time: 0, duration: 0 });
  const errorsRef = useRef(0);
  const loggedRef = useRef<string | null>(null);

  const commit = useCallback((next: Core) => {
    coreRef.current = next;
    setCore(next);
  }, []);

  const start = useCallback((t: Track | undefined) => {
    const a = audioRef.current;
    if (!a || !t) return;
    a.src = streamUrl(t.id);
    setProgress({ time: 0, duration: t.duration || 0 });
    setBuffering(true);
    setMediaMetadata(t);
    a.play().catch(() => {
      setBuffering(false);
      setPlaying(false);
    });
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const c = coreRef.current;
      if (index < 0 || index >= c.queue.length) return;
      commit({ ...c, index });
      start(c.queue[index]);
    },
    [commit, start],
  );

  /** auto = трек закончился сам (учитываем «повтор одного») */
  const advance = useCallback(
    (auto: boolean) => {
      const c = coreRef.current;
      const a = audioRef.current;
      if (!c.queue.length) return;
      if (auto && repeatRef.current === 'one' && a) {
        a.currentTime = 0;
        a.play().catch(() => {});
        return;
      }
      if (c.index < c.queue.length - 1) goTo(c.index + 1);
      else if (repeatRef.current === 'all') goTo(0);
      else if (auto) setPlaying(false);
    },
    [goTo],
  );

  const back = useCallback(() => {
    const a = audioRef.current;
    const c = coreRef.current;
    if (a && a.currentTime > 3) {
      a.currentTime = 0;
      return;
    }
    if (c.index > 0) goTo(c.index - 1);
    else if (a) a.currentTime = 0;
  }, [goTo]);

  const playList = useCallback(
    (list: Track[], index = 0) => {
      if (!list.length) return;
      const i = Math.max(0, Math.min(index, list.length - 1));
      const c: Core = shuffleRef.current
        ? { queue: [list[i], ...shuffled(list.filter((_, k) => k !== i))], index: 0, original: list }
        : { queue: list, index: i, original: null };
      errorsRef.current = 0;
      commit(c);
      start(c.queue[c.index]);
    },
    [commit, start],
  );

  const playShuffled = useCallback(
    (list: Track[]) => {
      if (!list.length) return;
      shuffleRef.current = true;
      setShuffle(true);
      const c: Core = { queue: shuffled(list), index: 0, original: list };
      errorsRef.current = 0;
      commit(c);
      start(c.queue[0]);
    },
    [commit, start],
  );

  const playNext = useCallback(
    (t: Track) => {
      const c = coreRef.current;
      if (!c.queue.length) {
        playList([t], 0);
        return;
      }
      const queue = [...c.queue.slice(0, c.index + 1), t, ...c.queue.slice(c.index + 1)];
      commit({ ...c, queue, original: c.original ? [...c.original, t] : null });
    },
    [commit, playList],
  );

  const toggle = useCallback(() => {
    const a = audioRef.current;
    const c = coreRef.current;
    if (!a) return;
    if (!a.src && c.queue[c.index]) {
      start(c.queue[c.index]);
      return;
    }
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }, [start]);

  const seek = useCallback((sec: number) => {
    const a = audioRef.current;
    if (a && Number.isFinite(sec)) a.currentTime = Math.max(0, sec);
  }, []);

  const toggleShuffle = useCallback(() => {
    const on = !shuffleRef.current;
    shuffleRef.current = on;
    setShuffle(on);
    const c = coreRef.current;
    const cur = c.queue[c.index];
    if (!cur) return;
    if (on) {
      const rest = c.queue.filter((_, k) => k !== c.index);
      commit({ queue: [cur, ...shuffled(rest)], index: 0, original: c.queue });
    } else if (c.original) {
      const i = c.original.findIndex((t) => t.id === cur.id);
      commit({ queue: c.original, index: Math.max(0, i), original: null });
    }
  }, [commit]);

  const cycleRepeat = useCallback(() => {
    const next: Repeat = repeatRef.current === 'off' ? 'all' : repeatRef.current === 'all' ? 'one' : 'off';
    repeatRef.current = next;
    setRepeat(next);
  }, []);

  // события <audio> и Media Session
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const updatePosition = () => {
      if (!('mediaSession' in navigator) || !Number.isFinite(a.duration)) return;
      try {
        navigator.mediaSession.setPositionState({
          duration: a.duration,
          position: Math.min(a.currentTime, a.duration),
          playbackRate: a.playbackRate,
        });
      } catch {
        /* не поддерживается */
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => {
      setBuffering(false);
      errorsRef.current = 0;
      const c = coreRef.current;
      const t = c.queue[c.index];
      if (t && loggedRef.current !== t.id) {
        loggedRef.current = t.id;
        pushHistory(t);
      }
      updatePosition();
    };
    const onTime = () =>
      setProgress({ time: a.currentTime, duration: Number.isFinite(a.duration) ? a.duration : 0 });
    const onEnded = () => advance(true);
    const onError = () => {
      if (!a.getAttribute('src')) return;
      setBuffering(false);
      errorsRef.current += 1;
      if (errorsRef.current <= 3) {
        toast('Трек недоступен — включаю следующий');
        setTimeout(() => advance(false), 400);
      } else {
        toast('Не получается воспроизвести. Проверь интернет');
        setPlaying(false);
      }
    };

    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('waiting', onWaiting);
    a.addEventListener('playing', onPlaying);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onTime);
    a.addEventListener('seeked', updatePosition);
    a.addEventListener('ended', onEnded);
    a.addEventListener('error', onError);

    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
        try {
          ms.setActionHandler(action, handler);
        } catch {
          /* действие не поддерживается */
        }
      };
      set('play', () => {
        a.play().catch(() => {});
      });
      set('pause', () => a.pause());
      set('nexttrack', () => advance(false));
      set('previoustrack', () => back());
      set('seekto', (d) => {
        if (typeof d.seekTime === 'number') a.currentTime = d.seekTime;
      });
    }

    return () => {
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('waiting', onWaiting);
      a.removeEventListener('playing', onPlaying);
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onTime);
      a.removeEventListener('seeked', updatePosition);
      a.removeEventListener('ended', onEnded);
      a.removeEventListener('error', onError);
    };
  }, [advance, back]);

  const current = core.queue[core.index] ?? null;

  const api = useMemo<PlayerApi>(
    () => ({
      current,
      queue: core.queue,
      index: core.index,
      playing,
      buffering,
      shuffle,
      repeat,
      playList,
      playShuffled,
      playNext,
      toggle,
      next: () => advance(false),
      prev: back,
      seek,
      toggleShuffle,
      cycleRepeat,
    }),
    [current, core, playing, buffering, shuffle, repeat, playList, playShuffled, playNext, toggle, advance, back, seek, toggleShuffle, cycleRepeat],
  );

  return (
    <PlayerCtx.Provider value={api}>
      <ProgressCtx.Provider value={progress}>
        {children}
        <audio ref={audioRef} preload="auto" />
      </ProgressCtx.Provider>
    </PlayerCtx.Provider>
  );
}

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerCtx);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}

export const useProgress = () => useContext(ProgressCtx);
