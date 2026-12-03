import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page">
      <h1 className="h1">Страница не найдена</h1>
      <Link href="/" className="btn primary">
        На главную
      </Link>
    </div>
  );
}
