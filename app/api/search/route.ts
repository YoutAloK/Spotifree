import { NextResponse, type NextRequest } from 'next/server';
import { searchTracks } from '@/lib/audius';

const CACHE = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=86400' };

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim().slice(0, 200);
  const limit = Math.min(Math.max(Number(sp.get('limit')) || 20, 1), 50);
  if (!q) return NextResponse.json([]);
  try {
    return NextResponse.json(await searchTracks(q, limit), { headers: CACHE });
  } catch {
    return NextResponse.json({ error: 'Каталог временно недоступен' }, { status: 502 });
  }
}
