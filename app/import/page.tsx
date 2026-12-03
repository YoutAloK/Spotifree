'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ImportIcon } from '@/components/icons';
import { tracksWord } from '@/lib/format';
import { emptyParsed, finalize, parseImportFile, parseText } from '@/lib/importers';
import { addTaste, addTracksToPlaylist, createPlaylist, setMissing } from '@/lib/library';
import { matchAll } from '@/lib/match';
import type { ImportGroup } from '@/lib/types';

type Stage = 'pick' | 'review' | 'run' | 'done';
type Group = ImportGroup & { selected: boolean };
type Result = { id: string; name: string; found: number; total: number };

export default function ImportPage() {
  const [stage, setStage] = useState<Stage>('pick');
  const [tab, setTab] = useState<'files' | 'text'>('files');
  const [groups, setGroups] = useState<Group[]>([]);
  const [taste, setTasteWeights] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [textName, setTextName] = useState('Мой плейлист');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, found: 0, group: '' });
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const chosen = groups.filter((g) => g.selected);
  const chosenCount = chosen.reduce((n, g) => n + g.items.length, 0);
  const tasteCount = Object.keys(taste).length;

  function reset() {
    setStage('pick');
    setGroups([]);
    setResults([]);
    setNotes([]);
    setError(null);
  }

  async function onFiles(list: FileList | null) {
    if (!list || !list.length) return;
    setBusy(true);
    setError(null);
    const out = emptyParsed();
    for (const f of Array.from(list)) {
      try {
        parseImportFile(f.name, await f.text(), out);
      } catch {
        out.skipped.push(f.name);
      }
    }
    const res = finalize(out);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';

    if (!res.groups.length) {
      if (Object.keys(res.taste).length) {
        addTaste(res.taste);
        setError('Плейлистов в файлах нет, но история прослушиваний учтена — рекомендации на главной обновятся.');
      } else {
        setError(
          res.skipped.length
            ? `Не удалось распознать: ${res.skipped.join(', ')}. Нужен CSV из Exportify или JSON из выгрузки Spotify.`
            : 'В файлах не нашлось треков.',
        );
      }
      return;
    }
    setGroups(res.groups.map((g) => ({ ...g, selected: true })));
    setTasteWeights(res.taste);
    setNotes(res.skipped.length ? [`Пропущены файлы: ${res.skipped.join(', ')}`] : []);
    setStage('review');
  }

  function onText() {
    const { items, skipped } = parseText(text);
    if (!items.length) {
      setError('Не нашёл ни одной строки с треком.');
      return;
    }
    setError(null);
    setGroups([{ name: textName.trim() || 'Мой плейлист', items, selected: true }]);
    setTasteWeights({});
    setNotes(skipped ? [`Пропущено ссылок: ${skipped}. Ссылки не распознаются — пиши «Исполнитель - Название».`] : []);
    setStage('review');
  }

  async function run() {
    if (!chosenCount) return;
    const weights: Record<string, number> = { ...taste };
    for (const g of chosen) for (const it of g.items) if (it.artist) weights[it.artist] = (weights[it.artist] ?? 0) + 1;
    addTaste(weights);

    setStage('run');
    let done = 0;
    let found = 0;
    const out: Result[] = [];
    for (const g of chosen) {
      setProgress({ done, total: chosenCount, found, group: g.name });
      const id = createPlaylist(g.name, [], { source: 'spotify' });
      const res = await matchAll(g.items, {
        concurrency: 4,
        onResult: (ok) => {
          done += 1;
          if (ok) found += 1;
          setProgress({ done, total: chosenCount, found, group: g.name });
        },
      });
      addTracksToPlaylist(id, res.found);
      setMissing(id, res.missing);
      out.push({ id, name: g.name, found: res.found.length, total: g.items.length });
    }
    setResults(out);
    setStage('done');
  }

  if (stage === 'review') {
    return (
      <div className="page">
        <h1 className="h1">Что импортируем</h1>
        <div className="panel">
          {groups.map((g, i) => (
            <label key={`${g.name}-${i}`} className="check-row">
              <input
                type="checkbox"
                checked={g.selected}
                onChange={() => setGroups((gs) => gs.map((x, k) => (k === i ? { ...x, selected: !x.selected } : x)))}
              />
              <span className="meta">
                <b>{g.name}</b>
                <span>{tracksWord(g.items.length)}</span>
              </span>
            </label>
          ))}
        </div>
        {tasteCount > 0 && (
          <p className="small muted">История прослушиваний учтена в рекомендациях: {tasteCount} исполнителей.</p>
        )}
        {notes.map((n) => (
          <p key={n} className="small muted">
            {n}
          </p>
        ))}
        {chosenCount > 400 && (
          <p className="small warn">Это займёт несколько минут. Не закрывай страницу и не блокируй телефон.</p>
        )}
        <div className="btn-row">
          <button className="btn" onClick={reset}>
            Назад
          </button>
          <button className="btn primary" disabled={!chosenCount} onClick={run}>
            Найти {tracksWord(chosenCount)}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'run') {
    const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
    return (
      <div className="page">
        <h1 className="h1">Ищем треки…</h1>
        <div className="panel">
          <p style={{ margin: '0 0 10px', fontWeight: 600 }}>{progress.group}</p>
          <div className="progress">
            <i style={{ width: `${pct}%` }} />
          </div>
          <p className="small muted">
            Проверено {progress.done} из {progress.total} · найдено {progress.found}
          </p>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Не блокируй телефон и не сворачивай Safari — иначе поиск приостановится.
          </p>
        </div>
      </div>
    );
  }

  if (stage === 'done') {
    return (
      <div className="page">
        <h1 className="h1">Готово 🎉</h1>
        {results.map((r) => (
          <Link key={r.id} href={`/playlist/${r.id}`} className="list-item">
            <span className="meta">
              <b>{r.name}</b>
              <span>
                Найдено {r.found} из {r.total}
              </span>
            </span>
          </Link>
        ))}
        <p className="small muted">
          Ненайденные треки сохранены в каждом плейлисте — позже их можно поискать снова: каталог пополняется.
        </p>
        <div className="btn-row">
          <Link href="/" className="btn primary">
            На главную
          </Link>
          <button className="btn" onClick={reset}>
            Импортировать ещё
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="h1">Импорт из Spotify</h1>
      <p className="muted small">
        Пароль и Premium не нужны: ты выгружаешь данные из Spotify и загружаешь их сюда, а мы ищем треки в бесплатном
        каталоге Audius.
      </p>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'files'} className={tab === 'files' ? 'on' : undefined} onClick={() => setTab('files')}>
          Файлы
        </button>
        <button role="tab" aria-selected={tab === 'text'} className={tab === 'text' ? 'on' : undefined} onClick={() => setTab('text')}>
          Текстом
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {tab === 'files' ? (
        <>
          <div className="panel">
            <h3 className="panel-title">Способ 1 — Exportify (быстро)</h3>
            <ol className="steps">
              <li>
                Открой{' '}
                <a href="https://exportify.net" target="_blank" rel="noreferrer">
                  exportify.net
                </a>{' '}
                и войди через Spotify.
              </li>
              <li>
                У нужного плейлиста нажми <b>Export</b> — CSV сохранится в «Файлы».
              </li>
              <li>Нажми «Выбрать файлы» ниже и отметь один или несколько CSV.</li>
            </ol>
          </div>
          <div className="panel">
            <h3 className="panel-title">Способ 2 — выгрузка данных Spotify (надёжно)</h3>
            <ol className="steps">
              <li>
                На spotify.com открой настройки аккаунта → раздел конфиденциальности → <b>«Скачать свои данные»</b> и
                отметь данные аккаунта.
              </li>
              <li>Подтверди запрос в письме. Архив придёт на почту, обычно через несколько дней.</li>
              <li>
                Распакуй архив в «Файлах» и выбери <b>Playlist1.json</b>, <b>YourLibrary.json</b> и{' '}
                <b>StreamingHistory…json</b> — история улучшит рекомендации.
              </li>
            </ol>
          </div>
          <label className={`file-drop${busy ? ' busy' : ''}`}>
            <input ref={fileRef} className="visually-hidden" type="file" multiple onChange={(e) => onFiles(e.target.files)} />
            <ImportIcon size={28} />
            <b>{busy ? 'Читаю файлы…' : 'Выбрать файлы'}</b>
            <span className="small muted">CSV или JSON, можно сразу несколько</span>
          </label>
        </>
      ) : (
        <div className="panel">
          <input
            className="input"
            placeholder="Название плейлиста"
            value={textName}
            onChange={(e) => setTextName(e.target.value)}
          />
          <textarea
            className="input"
            rows={8}
            placeholder={'По одному треку в строке:\nImagine Dragons - Believer\nThe Weeknd - Blinding Lights'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="btn primary block" disabled={!text.trim()} onClick={onText}>
            Дальше
          </button>
        </div>
      )}
    </div>
  );
}
