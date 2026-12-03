'use client';
import { useEffect, useState } from 'react';
import { GenreGrid } from '@/components/GenreGrid';
import { SearchIcon, XIcon } from '@/components/icons';
import { ErrorBox, ListSkeleton } from '@/components/States';
import { TrackList } from '@/components/TrackList';
import { searchUrl } from '@/lib/constants';
import type { Track } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setTerm(q.trim()), 350);
    return () => clearTimeout(id);
  }, [q]);

  const { data, loading, error, reload } = useFetch<Track[]>(term ? searchUrl(term, 30) : null);

  return (
    <div className="page">
      <h1 className="h1">Поиск</h1>
      <form
        className="search-box"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setTerm(q.trim());
          e.currentTarget.querySelector('input')?.blur();
        }}
      >
        <SearchIcon size={20} className="search-ico" />
        <input
          className="input with-icon"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Трек, исполнитель или настроение"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && (
          <button type="button" className="search-clear" aria-label="Очистить" onClick={() => setQ('')}>
            <XIcon size={18} />
          </button>
        )}
      </form>

      {!term ? (
        <>
          <h2 className="h2">Жанры</h2>
          <GenreGrid />
        </>
      ) : loading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorBox onRetry={reload} />
      ) : data && data.length ? (
        <TrackList tracks={data} />
      ) : (
        <p className="muted">Ничего не нашлось по запросу «{term}». Попробуй иначе написать название.</p>
      )}
    </div>
  );
}
