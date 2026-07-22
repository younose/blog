import Link from 'next/link';
import { serverGet, resolveLocale, withLang } from '../../../lib/server';
import { t } from '../../../lib/i18n';

export const dynamic = 'force-dynamic';

// Halaman hasil pencarian tidak perlu diindeks mesin pencari
export const metadata = {
  title: 'Pencarian',
  robots: { index: false, follow: true },
};

function formatDate(d, lang) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default async function SearchPage({ searchParams }) {
  const lang = resolveLocale();
  const s = t(lang);
  const q = (searchParams?.q || '').trim();
  const results = q ? (await serverGet(withLang(`/public/search?q=${encodeURIComponent(q)}`, lang))) || [] : [];

  return (
    <>
      <header className="home-head">
        <div className="post-card-kicker">{s.search_kicker}</div>
        <h1>{q ? `“${q}”` : s.search_title_empty}</h1>
        <p>{q ? s.search_results(results.length) : s.search_hint}</p>
      </header>

      <div className="post-list">
        {q && results.length === 0 && (
          <p style={{ fontFamily: 'var(--serif)', color: 'var(--muted)', fontSize: 18 }}>
            {s.search_none}
          </p>
        )}
        {results.map((p) => (
          <Link key={p.id} href={p.lang === 'en' ? `/en/${p.slug}` : `/${p.slug}`} className="post-card">
            {p.category_title && <div className="post-card-kicker">{p.category_title}</div>}
            <h2 className="post-card-title">{p.title}</h2>
            {p.excerpt && <p className="post-card-excerpt">{p.excerpt}</p>}
            <div className="post-card-meta">
              {formatDate(p.published_at, lang)} · {s.min_read(p.reading_minutes)}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
