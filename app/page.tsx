'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { PlaylistCover } from '@/components/Cover';
import { GenreGrid } from '@/components/GenreGrid';
import { FetchSection } from '@/components/States';
import { TrackRail } from '@/components/TrackList';
import { trendingUrl, searchUrl } from '@/lib/constants';
import { genreLabel } from '@/lib/genres';
import { useLibrary, useMounted } from '@/lib/library';
import { tasteProfile } from '@/lib/taste';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export default function HomePage() {
  const lib = useLibrary();
  const mounted = useMounted();
  const taste = useMemo(() => tasteProfile(lib), [lib]);

  const sections = useMemo(() => {
    const s: { key: string; title: string; url: string }[] = [];
    for (const g of taste.genres)
      s.push({ key: `g:${g}`, title: `${genreLabel(g)}: в тренде`, url: trendingUrl({ genre: g, time: 'month' }) });
    for (const a of taste.artists)
      s.push({ key: `a:${a}`, title: `Похоже на ${a}`, url: searchUrl(a, 15) });
    return s;
  }, [taste]);

  const empty = !lib.playlists.length && !lib.liked.length && !lib.history.length;

  return (
    <div className="page">
      <h1 className="h1">{mounted ? greeting() : ' '}</h1>

      {mounted && empty && (
        <div className="promo">
          <h3>Перенеси свою музыку из Spotify</h3>
          <p>Загрузи плейлисты — найдём треки в бесплатном каталоге и подстроим рекомендации под тебя.</p>
          <Link href="/import" className="btn light">
            Импортировать
          </Link>
        </div>
      )}

      {mounted && lib.playlists.length > 0 && (
        <div className="tiles">
          {[{ id: 'liked', name: 'Любимые треки', tracks: lib.liked }, ...lib.playlists]
            .filter((p) => p.id !== 'liked' || p.tracks.length)
            .slice(0, 6)
            .map((p) => (
              <Link key={p.id} href={`/playlist/${p.id}`} className="tile">
                <PlaylistCover tracks={p.tracks} size={56} />
                <span>{p.name}</span>
              </Link>
            ))}
        </div>
      )}

      {mounted && lib.history.length > 0 && (
        <section>
          <h2 className="h2">Недавно слушал</h2>
          <TrackRail tracks={lib.history.slice(0, 15)} />
        </section>
      )}

      {mounted && sections.map((s) => <FetchSection key={s.key} title={s.title} url={s.url} />)}

      <FetchSection title="Популярное за неделю" url={trendingUrl({ time: 'week' })} required />
      <FetchSection title="Хиты месяца" url={trendingUrl({ time: 'month' })} />

      <h2 className="h2">Жанры</h2>
      <GenreGrid />
    </div>
  );
}
