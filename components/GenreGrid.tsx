import Link from 'next/link';
import { GENRES } from '@/lib/genres';

export function GenreGrid() {
  return (
    <div className="genres">
      {GENRES.map((g) => (
        <Link
          key={g.slug}
          href={`/genre/${g.slug}`}
          className="genre"
          style={{ background: `linear-gradient(135deg, ${g.color}, ${g.color}99)` }}
        >
          {g.label}
        </Link>
      ))}
    </div>
  );
}
