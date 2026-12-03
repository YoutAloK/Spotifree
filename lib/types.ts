export type Track = {
  id: string;
  title: string;
  artist: string;
  genre?: string;
  /** длительность в секундах */
  duration: number;
  art?: string;
};

/** Трек из Spotify, который нужно найти в бесплатном каталоге */
export type ImportItem = { title: string; artist: string };

export type ImportGroup = { name: string; items: ImportItem[] };

export type Playlist = {
  id: string;
  name: string;
  tracks: Track[];
  createdAt: number;
  source?: 'spotify' | 'user';
  /** треки из Spotify, которых пока нет в каталоге */
  missing?: ImportItem[];
};
