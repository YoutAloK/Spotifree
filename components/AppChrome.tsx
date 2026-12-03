'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { PlayerProvider, usePlayer } from '@/lib/player';
import { useToast } from '@/lib/ui-store';
import { HomeIcon, ImportIcon, LibraryIcon, SearchIcon } from './icons';
import { PlayerBar } from './PlayerBar';
import { TrackMenu } from './TrackMenu';

type NavItem = { href: string; label: string; Icon: typeof HomeIcon; match: (path: string) => boolean };

const NAV: NavItem[] = [
  { href: '/', label: 'Главная', Icon: HomeIcon, match: (p) => p === '/' },
  { href: '/search', label: 'Поиск', Icon: SearchIcon, match: (p) => p.startsWith('/search') || p.startsWith('/genre') },
  { href: '/library', label: 'Медиатека', Icon: LibraryIcon, match: (p) => p.startsWith('/library') || p.startsWith('/playlist') },
  { href: '/import', label: 'Импорт', Icon: ImportIcon, match: (p) => p.startsWith('/import') },
];

function BottomNav() {
  const path = usePathname() ?? '/';
  return (
    <nav className="nav">
      <div className="nav-inner">
        {NAV.map(({ href, label, Icon, match }) => {
          const on = match(path);
          return (
            <Link key={href} href={href} className={on ? 'on' : undefined} aria-current={on ? 'page' : undefined}>
              <Icon size={24} filled={on && href === '/'} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Toaster() {
  const t = useToast();
  if (!t) return null;
  return (
    <div key={t.id} className="toast" role="status">
      {t.text}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const { current } = usePlayer();
  return (
    <>
      <div className={`app${current ? ' with-player' : ''}`}>{children}</div>
      <PlayerBar />
      <BottomNav />
      <TrackMenu />
      <Toaster />
    </>
  );
}

export function AppChrome({ children }: { children: ReactNode }) {
  return (
    <PlayerProvider>
      <Shell>{children}</Shell>
    </PlayerProvider>
  );
}
