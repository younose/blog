import Link from 'next/link';
import { serverGet, SITE_URL, resolveLocale, withLang } from '../../../../lib/server';
import { t } from '../../../../lib/i18n';

export const dynamic = 'force-dynamic';

function formatDate(d, lang) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export async function generateMetadata({ params }) {
  const lang = resolveLocale();
  const data = await serverGet(withLang(`/public/tags/${params.slug}`, lang));
  const name = data?.tag?.name || params.slug;
  return {
    title: `Tag: ${name}`,
    description: lang === 'en' ? `Posts tagged “${name}”.` : `Kumpulan tulisan dengan label “${name}”.`,
    alternates: { canonical: `${SITE_URL}/tag/${params.slug}` },
  };
}

export default async function TagPage({ params }) {
  const lang = resolveLocale();
  const s = t(lang);
  const data = await serverGet(withLang(`/public/tags/${params.slug}`, lang));
  const tag = data?.tag || { name: params.slug };
  const posts = data?.posts || [];

  return (
    <>
      <header className="home-head">
        <div className="post-card-kicker">{s.tag_kicker}</div>
        <h1>#{tag.name}</h1>
        <p>{s.tag_count(posts.length)}</p>
      </header>

      <div className="post-list">
        {posts.length === 0 && (
          <p style={{ fontFamily: 'var(--serif)', color: 'var(--muted)', fontSize: 18 }}>
            {s.tag_none} <Link href="/" style={{ color: 'var(--accent)' }}>{s.back_home}</Link>.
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
