'use client';
import type { Track } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';
import { TrackRail } from './TrackList';

export function RailSkeleton() {
  return (
    <div className="rail" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="card">
          <div className="skel" style={{ width: 140, height: 140 }} />
          <div className="skel" style={{ height: 12, width: 100, marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="tracks" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="row">
          <div className="skel" style={{ width: 48, height: 48 }} />
          <div style={{ flex: 1 }}>
            <div className="skel" style={{ height: 12, width: '60%' }} />
            <div className="skel" style={{ height: 10, width: '35%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ onRetry, text = 'Не удалось загрузить. Проверь интернет.' }: { onRetry?: () => void; text?: string }) {
  return (
    <div className="panel center">
      <p className="muted" style={{ margin: '0 0 12px' }}>{text}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  );
}

/** Раздел главной: загружает треки по адресу и показывает карусель */
export function FetchSection({ title, url, required = false }: { title: string; url: string; required?: boolean }) {
  const { data, loading, error, reload } = useFetch<Track[]>(url);
  if (!required && (error || (data && !data.length))) return null;
  return (
    <section>
      <h2 className="h2">{title}</h2>
      {loading ? <RailSkeleton /> : error ? <ErrorBox onRetry={reload} /> : data ? <TrackRail tracks={data.slice(0, 20)} /> : null}
    </section>
  );
}
