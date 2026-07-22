const router = require('express').Router();
const db = require('../db');

// Menyajikan field sesuai bahasa yang diminta, dengan fallback ke Indonesia
// bila tulisan belum punya versi Inggris.
function localize(row, lang) {
  const hasEn = !!(row.title_en || row.content_html_en);
  const useEn = lang === 'en' && hasEn;
  return {
    ...row,
    title: useEn ? row.title_en : row.title,
    content_html: useEn && row.content_html_en != null ? row.content_html_en : row.content_html,
    excerpt: useEn && row.excerpt_en ? row.excerpt_en : row.excerpt,
    seo_description: useEn ? (row.seo_description_en || row.seo_description) : row.seo_description,
    reading_minutes: useEn && row.reading_minutes_en ? row.reading_minutes_en : row.reading_minutes,
    lang: useEn ? 'en' : 'id',
    has_en: hasEn,
  };
}

function reqLang(req) {
  return req.query.lang === 'en' ? 'en' : 'id';
}

// Sidebar publik: kategori berisi post yang public saja + post publik tanpa kategori
router.get('/tree', async (req, res) => {
  try {
    const lang = reqLang(req);
    const { rows: cats } = await db.query(
      'SELECT id, title, slug, position FROM categories ORDER BY position, title'
    );
    const { rows: rawPosts } = await db.query(
      `SELECT id, category_id, title, title_en, slug, reading_minutes, reading_minutes_en, published_at
       FROM posts
       WHERE is_public = true
       ORDER BY published_at DESC NULLS LAST, id DESC`
    );
    const posts = rawPosts.map((p) => localize(p, lang));
    const tree = cats.map((c) => ({
      ...c,
      posts: posts.filter((p) => p.category_id === c.id),
    }));
    const uncategorized = posts.filter((p) => !p.category_id);
    if (uncategorized.length) {
      tree.push({ id: null, title: 'Lainnya', slug: 'lainnya', posts: uncategorized });
    }
    res.json(tree.filter((c) => c.posts.length > 0));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal memuat' });
  }
});

// Daftar post publik terbaru (home + sitemap). ?all=1 mengembalikan field minimal untuk sitemap.
router.get('/posts', async (req, res) => {
  try {
    const lang = reqLang(req);
    const { rows } = await db.query(
      `SELECT p.id, p.title, p.title_en, p.slug, p.excerpt, p.excerpt_en, p.cover_image,
              p.reading_minutes, p.reading_minutes_en,
              p.published_at, p.updated_at, c.title AS category_title, c.slug AS category_slug
       FROM posts p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_public = true
       ORDER BY p.published_at DESC NULLS LAST, p.id DESC`
    );
    res.json(rows.map((p) => localize(p, lang)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal memuat' });
  }
});

// Pencarian tulisan publik (judul, ringkasan, isi — termasuk versi Inggris)
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json([]);
  try {
    const lang = reqLang(req);
    const like = `%${q}%`;
    const { rows } = await db.query(
      `SELECT p.id, p.title, p.title_en, p.slug, p.excerpt, p.excerpt_en,
              p.reading_minutes, p.reading_minutes_en, p.published_at,
              c.title AS category_title
       FROM posts p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_public = true
         AND (p.title ILIKE $1 OR p.excerpt ILIKE $1 OR p.content_html ILIKE $1
              OR p.title_en ILIKE $1 OR p.excerpt_en ILIKE $1 OR p.content_html_en ILIKE $1)
       ORDER BY p.published_at DESC NULLS LAST
       LIMIT 50`,
      [like]
    );
    res.json(rows.map((p) => localize(p, lang)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal mencari' });
  }
});

// Semua tag yang punya tulisan publik (untuk sitemap / daftar)
router.get('/tags', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT t.name, t.slug, COUNT(*)::int AS count
       FROM tags t
       JOIN post_tags pt ON pt.tag_id = t.id
       JOIN posts p ON p.id = pt.post_id AND p.is_public = true
       GROUP BY t.name, t.slug ORDER BY count DESC, t.name`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal memuat' });
  }
});

// Tulisan publik dengan tag tertentu
router.get('/tags/:slug', async (req, res) => {
  try {
    const lang = reqLang(req);
    const { rows: tagRows } = await db.query('SELECT name, slug FROM tags WHERE slug=$1 LIMIT 1', [
      req.params.slug,
    ]);
    const { rows } = await db.query(
      `SELECT p.id, p.title, p.title_en, p.slug, p.excerpt, p.excerpt_en,
              p.reading_minutes, p.reading_minutes_en, p.published_at,
              c.title AS category_title
       FROM posts p
       JOIN post_tags pt ON pt.post_id = p.id
       JOIN tags t ON t.id = pt.tag_id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE t.slug = $1 AND p.is_public = true
       ORDER BY p.published_at DESC NULLS LAST`,
      [req.params.slug]
    );
    const posts = rows.map((p) => localize(p, lang));
    res.json({ tag: tagRows[0] || { name: req.params.slug, slug: req.params.slug }, posts });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal memuat' });
  }
});

// Satu post publik berdasarkan slug
router.get('/posts/:slug', async (req, res) => {
  try {
    const lang = reqLang(req);
    const { rows } = await db.query(
      `SELECT p.*, c.title AS category_title, c.slug AS category_slug,
              u.name AS author_name
       FROM posts p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN users u ON p.user_id = u.id
       WHERE p.slug = $1 AND p.is_public = true`,
      [req.params.slug]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Tidak ditemukan' });
    const { rows: tags } = await db.query(
      `SELECT t.name, t.slug FROM tags t
       JOIN post_tags pt ON pt.tag_id = t.id
       WHERE pt.post_id = $1 ORDER BY t.name`,
      [rows[0].id]
    );
    res.json({ ...localize(rows[0], lang), tags });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal memuat' });
  }
});

module.exports = router;
