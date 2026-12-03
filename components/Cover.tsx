'use client';
import { useState } from 'react';
import type { Track } from '@/lib/types';
import { NoteIcon } from './icons';

export function Cover({ src, size, className = '' }: { src?: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const style = size ? { width: size, height: size } : undefined;
  return (
    <span className={`cover ${className}`} style={style}>
      {src && src !== failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- обложки приходят с разных серверов Audius
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} />
      ) : (
        <NoteIcon size={size ? Math.max(16, Math.round(size * 0.36)) : 56} />
      )}
    </span>
  );
}

/** Обложка плейлиста: коллаж из 4 обложек, если они есть */
export function PlaylistCover({ tracks, size }: { tracks: Track[]; size: number }) {
  const arts = Array.from(new Set(tracks.map((t) => t.art).filter((a): a is string => !!a))).slice(0, 4);
  if (arts.length < 4) return <Cover src={arts[0]} size={size} />;
  return (
    <span className="cover collage" style={{ width: size, height: size }}>
      {arts.map((a) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={a} src={a} alt="" loading="lazy" decoding="async" />
      ))}
    </span>
  );
}
