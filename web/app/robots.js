import { SITE_URL } from '../lib/server';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/dashboard', '/login', '/api/', '/search'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
