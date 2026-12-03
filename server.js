// Бесплатный музыкальный сайт: Node без зависимостей.
// Отдаёт страницу и проксирует публичный API Audius (легальная бесплатная музыка).
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const APP = 'my-free-music';
const API = 'https://api.audius.co/v1';
const PUBLIC = path.join(__dirname, 'public');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const cache = new Map(); // простой кэш ответов API на 10 минут
async function audius(pathAndQuery) {
  const hit = cache.get(pathAndQuery);
  if (hit && Date.now() - hit.t < 600000) return hit.v;
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const res = await fetch(`${API}${pathAndQuery}${sep}app_name=${APP}`);
  if (!res.ok) throw new Error('Audius ' + res.status);
  const json = await res.json();
  cache.set(pathAndQuery, { t: Date.now(), v: json });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return json;
}

function slim(t) {
  return {
    id: t.id,
    title: t.title,
    artist: t.user && t.user.name,
    genre: t.genre,
    duration: t.duration,
    art: t.artwork && (t.artwork['480x480'] || t.artwork['150x150']),
    plays: t.play_count,
  };
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/search') {
      const q = (url.searchParams.get('q') || '').trim();
      if (!q) return send(res, 200, []);
      const j = await audius(`/tracks/search?query=${encodeURIComponent(q)}&limit=${Math.min(+url.searchParams.get('limit') || 10, 25)}`);
      return send(res, 200, (j.data || []).map(slim));
    }
    if (url.pathname === '/api/trending') {
      const g = url.searchParams.get('genre');
      const j = await audius(`/tracks/trending?time=week&limit=25${g ? '&genre=' + encodeURIComponent(g) : ''}`);
      return send(res, 200, (j.data || []).map(slim));
    }
    if (url.pathname === '/api/stream') {
      const id = (url.searchParams.get('id') || '').replace(/[^A-Za-z0-9]/g, '');
      res.writeHead(302, { Location: `${API}/tracks/${id}/stream?app_name=${APP}` });
      return res.end();
    }
    // статические файлы
    let file = url.pathname === '/' ? '/index.html' : url.pathname;
    file = path.normalize(file).replace(/^(\.\.[/\\])+/, '');
    const full = path.join(PUBLIC, file);
    if (!full.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
    fs.readFile(full, (err, data) => {
      if (err) return send(res, 404, 'Not found', 'text/plain');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream' });
      res.end(data);
    });
  } catch (e) {
    send(res, 502, { error: String(e.message || e) });
  }
});

server.listen(PORT, () => console.log(`Готово: http://localhost:${PORT}`));
