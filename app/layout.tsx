import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppChrome } from '@/components/AppChrome';
import './globals.css';

export const metadata: Metadata = {
  title: 'Spotifree',
  description: 'Бесплатная музыка без рекламы: импорт плейлистов из Spotify, рекомендации и плеер.',
  appleWebApp: { capable: true, title: 'Spotifree', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b0b10',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
