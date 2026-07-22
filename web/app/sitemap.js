import { serverGet, SITE_URL } from '../lib/server';

export const revalidate = 600;

export default async function sitemap() {
  const posts = (await serverGet('/public/posts')) || [];
  const tags = (await serverGet('/public/tags')) || [];
  const postEntries = posts.flatMap((p) => {
    const lastModified = p.updated_at ? new Date(p.updated_at) : new Date();
    const entries = [{
      url: `${SITE_URL}/${p.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    }];
    // Tulisan yang punya versi Inggris dapat URL sendiri juga, supaya
    // Google mengindeks dan menyajikan dua-duanya secara terpisah.
    if (p.has_en) {
      entries.push({
        url: `${SITE_URL}/en/${p.slug}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
    return entries;
  });
  const tagEntries = tags.map((t) => ({
    url: `${SITE_URL}/tag/${t.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.5,
  }));
  return [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    ...postEntries,
    ...tagEntries,
  ];
}
