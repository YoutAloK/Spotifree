export type Genre = { slug: string; name: string; label: string; color: string };

/** name — точное название жанра в Audius, slug — для адреса страницы */
export const GENRES: Genre[] = [
  { slug: 'electronic', name: 'Electronic', label: 'Электроника', color: '#7c3aed' },
  { slug: 'hiphop', name: 'Hip-Hop/Rap', label: 'Хип-хоп', color: '#ea580c' },
  { slug: 'lofi', name: 'Lo-Fi', label: 'Лоу-фай', color: '#0891b2' },
  { slug: 'pop', name: 'Pop', label: 'Поп', color: '#db2777' },
  { slug: 'house', name: 'House', label: 'Хаус', color: '#2563eb' },
  { slug: 'rnb', name: 'R&B/Soul', label: 'R&B и соул', color: '#9333ea' },
  { slug: 'alternative', name: 'Alternative', label: 'Альтернатива', color: '#16a34a' },
  { slug: 'rock', name: 'Rock', label: 'Рок', color: '#dc2626' },
  { slug: 'trap', name: 'Trap', label: 'Трэп', color: '#b45309' },
  { slug: 'techno', name: 'Techno', label: 'Техно', color: '#475569' },
  { slug: 'deephouse', name: 'Deep House', label: 'Дип-хаус', color: '#1d4ed8' },
  { slug: 'ambient', name: 'Ambient', label: 'Эмбиент', color: '#0d9488' },
  { slug: 'dnb', name: 'Drum & Bass', label: 'Драм-н-бейс', color: '#4f46e5' },
  { slug: 'dubstep', name: 'Dubstep', label: 'Дабстеп', color: '#65a30d' },
  { slug: 'jazz', name: 'Jazz', label: 'Джаз', color: '#a16207' },
  { slug: 'acoustic', name: 'Acoustic', label: 'Акустика', color: '#c2410c' },
  { slug: 'latin', name: 'Latin', label: 'Латино', color: '#e11d48' },
  { slug: 'classical', name: 'Classical', label: 'Классика', color: '#57534e' },
];

export const genreLabel = (name: string) => GENRES.find((g) => g.name === name)?.label ?? name;
