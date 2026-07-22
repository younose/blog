import Link from 'next/link';
import { serverGet, resolveLocale, withLang } from '../../lib/server';
import { t } from '../../lib/i18n';

export const dynamic = 'force-dynamic';

function formatDate(d, lang) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default async function Home() {
  const lang = resolveLocale();
  const s = t(lang);
  const posts = (await serverGet(withLang('/public/posts', lang))) || [];

  return (
    <>
      <header className="home-head">
        <h1>{s.tagline_h1}</h1>
        <p>{s.tagline_p}</p>
      </header>

      <div className="post-list">
        {posts.length === 0 && (
          <p style={{ fontFamily: 'var(--serif)', color: 'var(--muted)', fontSize: 18 }}>
            {s.no_posts}
          </p>
        )}
        {posts.map((p) => (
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
