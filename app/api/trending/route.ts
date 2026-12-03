import { NextResponse, type NextRequest } from 'next/server';
import { trendingTracks } from '@/lib/audius';
import { TIMES, type Time } from '@/lib/constants';

const CACHE = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=86400' };

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const rawTime = sp.get('time') ?? 'week';
  const time: Time = (TIMES as readonly string[]).includes(rawTime) ? (rawTime as Time) : 'week';
  const genre = (sp.get('genre') ?? '').trim().slice(0, 40) || null;
  const limit = Math.min(Math.max(Number(sp.get('limit')) || 30, 1), 50);
  try {
    return NextResponse.json(await trendingTracks(time, genre, limit), { headers: CACHE });
  } catch {
    return NextResponse.json({ error: 'Каталог временно недоступен' }, { status: 502 });
  }
}
