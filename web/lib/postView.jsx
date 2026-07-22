import Link from 'next/link';
import { serverGet, SITE_URL, withLang } from './server';
import { t } from './i18n';
import CodeEnhancer from '../components/CodeEnhancer';

function formatDate(d, lang) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Selalu minta versi bahasa tertentu secara eksplisit (bukan hasil deteksi
// pengunjung) — /{slug} dan /en/{slug} masing-masing punya konten tetap
// supaya bisa diindeks terpisah dengan hreflang yang akurat.
export async function fetchLocalizedPost(slug, lang) {
  return serverGet(withLang(`/public/posts/${slug}`, lang));
}

export function buildPostMetadata(post, lang) {
  if (!post) return { title: lang === 'en' ? 'Not found' : 'Tidak ditemukan' };

  const path = lang === 'en' ? `/en/${post.slug}` : `/${post.slug}`;
  const url = `${SITE_URL}${path}`;
  const description = post.seo_description || post.excerpt || undefined;
  const keywords = (post.tags || []).map((tag) => tag.name);
  const images = post.cover_image
    ? [{ url: post.cover_image.startsWith('http') ? post.cover_image : `${SITE_URL}${post.cover_image}` }]
    : [];

  // hreflang: beri tahu Google kedua versi saling berkaitan supaya masing-masing
  // URL bisa terindeks & disajikan ke pencari sesuai bahasanya (bukan cuma satu
  // versi tertebak dari Accept-Language Googlebot).
  const languages = { id: `${SITE_URL}/${post.slug}`, 'x-default': `${SITE_URL}/${post.slug}` };
  if (post.has_en) languages.en = `${SITE_URL}/en/${post.slug}`;

  return {
    title: post.title,
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: { canonical: url, languages },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url,
      images,
      locale: lang === 'en' ? 'en_US' : 'id_ID',
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at || undefined,
      authors: post.author_name ? [post.author_name] : undefined,
      tags: keywords,
    },
    twitter: {
      card: images.length ? 'summary_large_image' : 'summary',
      title: post.title,
      description,
      images,
    },
  };
}

export function PostArticle({ post, lang }) {
  const s = t(lang);
  const url = `${SITE_URL}${lang === 'en' ? '/en' : ''}/${post.slug}`;
  const cover = post.cover_image
    ? (post.cover_image.startsWith('http') ? post.cover_image : `${SITE_URL}${post.cover_image}`)
    : undefined;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seo_description || post.excerpt || undefined,
    image: cover ? [cover] : undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at || undefined,
    keywords: (post.tags || []).map((tag) => tag.name).join(', ') || undefined,
    author: post.author_name ? { '@type': 'Person', name: post.author_name } : undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  const switchHref = lang === 'en' ? `/${post.slug}` : `/en/${post.slug}`;
  const switchLangCode = lang === 'en' ? 'id' : 'en';

  return (
    <article className="article">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link href="/" className="article-back">{s.back_all}</Link>

      {post.category_title && <div className="article-kicker">{post.category_title}</div>}
      <h1 className="article-title">{post.title}</h1>
      <div className="article-meta">
        {post.author_name && <span>{post.author_name}</span>}
        {post.author_name && <span className="dot" />}
        <span>{formatDate(post.published_at, lang)}</span>
        <span className="dot" />
        <span>{s.min_read(post.reading_minutes)}</span>
        {post.has_en && (
          <>
            <span className="dot" />
            <a
              className="lang-switch-inline"
              href={`/lang?lang=${switchLangCode}&next=${encodeURIComponent(switchHref)}`}
            >
              {lang === 'en' ? s.read_in_id : s.read_in_en}
            </a>
          </>
        )}
      </div>

      {cover && <img className="article-cover" src={cover} alt={post.title} />}

      <div
        id="article-body"
        className="prose"
        dangerouslySetInnerHTML={{ __html: post.content_html || '' }}
      />
      <CodeEnhancer target="article-body" />

      {post.tags?.length > 0 && (
        <div className="tag-row">
          {post.tags.map((tag) => (
            <Link key={tag.slug} href={`/tag/${tag.slug}`} className="tag-chip">#{tag.name}</Link>
          ))}
        </div>
      )}
    </article>
  );
}
