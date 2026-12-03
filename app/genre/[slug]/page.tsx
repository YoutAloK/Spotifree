'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ChevronLeftIcon, PlayIcon, ShuffleIcon } from '@/components/icons';
import { ErrorBox, ListSkeleton } from '@/components/States';
import { TrackList } from '@/components/TrackList';
import { trendingUrl, type Time } from '@/lib/constants';
import { GENRES } from '@/lib/genres';
import { usePlayer } from '@/lib/player';
import type { Track } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

const PERIODS: { id: Time; label: string }[] = [
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'allTime', label: 'Всё время' },
];

export default function GenrePage() {
  const params = useParams<{ slug: string }>();
  const genre = GENRES.find((g) => g.slug === params?.slug);
  const [time, setTime] = useState<Time>('week');
  const player = usePlayer();
  const { data, loading, error, reload } = useFetch<Track[]>(genre ? trendingUrl({ genre: genre.name, time }) : null);

  if (!genre) {
    return (
      <div className="page">
        <p>Такого жанра нет.</p>
        <Link href="/search" className="btn">
          К жанрам
        </Link>
      </div>
    );
  }

  return (
    <div className="page">
      <Link href="/search" className="back">
        <ChevronLeftIcon size={20} /> Жанры
      </Link>
      <div className="genre-hero" style={{ background: `linear-gradient(135deg, ${genre.color}, transparent 80%)` }}>
        <h1 className="h1">{genre.label}</h1>
      </div>

      <div className="chips">
        {PERIODS.map((p) => (
          <button key={p.id} className={`chip${time === p.id ? ' on' : ''}`} onClick={() => setTime(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      {data && data.length > 0 && (
        <div className="pl-actions">
          <button className="play-fab" onClick={() => player.playList(data, 0)} aria-label="Играть">
            <PlayIcon size={26} />
          </button>
          <button className="ctrl" onClick={() => player.playShuffled(data)} aria-label="Перемешать">
            <ShuffleIcon size={22} />
          </button>
        </div>
      )}

      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorBox onRetry={reload} />
      ) : data && data.length ? (
        <TrackList tracks={data} />
      ) : (
        <p className="muted">В этом жанре за выбранный период пусто.</p>
      )}
    </div>
  );
}
