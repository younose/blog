const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const auth = require('../middleware/auth');
const { slugify, makeExcerpt, readingMinutes } = require('../lib/text');

router.use(auth);

/* ---------------- Upload gambar ---------------- */
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, Date.now() + '-' + safe);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    cb(null, /^image\//.test(file.mimetype) ? true : new Error('Hanya gambar')),
});

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File tidak ada' });
  res.json({ url: '/uploads/' + req.file.filename });
});

/* ---------------- Helper slug unik ---------------- */
async function uniqueSlug(base, table, excludeId = null) {
  let slug = slugify(base);
  let i = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const q =
      table === 'posts'
        ? 'SELECT id FROM posts WHERE slug=$1 AND ($2::int IS NULL OR id<>$2)'
        : 'SELECT id FROM categories WHERE slug=$1 AND ($2::int IS NULL OR id<>$2)';
    const { rows } = await db.query(q, [slug, excludeId]);
    if (!rows.length) return slug;
    i += 1;
    slug = `${slugify(base)}-${i}`;
  }
}

/* ---------------- Tag ---------------- */
async function tagsForPost(postId) {
  const { rows } = await db.query(
    `SELECT t.name, t.slug FROM tags t
     JOIN post_tags pt ON pt.tag_id = t.id
     WHERE pt.post_id = $1 ORDER BY t.name`,
    [postId]
  );
  return rows;
}

async function syncTags(userId, postId, names) {
  const clean = [...new Set(
    (names || [])
      .map((n) => String(n).trim())
      .filter(Boolean)
      .map((n) => n.slice(0, 60))
  )].slice(0, 15);

  const ids = [];
  for (const name of clean) {
    const slug = slugify(name);
    const { rows } = await db.query(
      `INSERT INTO tags (user_id, name, slug) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [userId, name, slug]
    );
    ids.push(rows[0].id);
  }

  await db.query('DELETE FROM post_tags WHERE post_id = $1', [postId]);
  for (const tagId of ids) {
    await db.query(
      'INSERT INTO post_tags (post_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [postId, tagId]
    );
  }
}

// Daftar tag milik user (untuk saran di editor)
router.get('/tags', async (req, res) => {
  const { rows } = await db.query(
    'SELECT name, slug FROM tags WHERE user_id=$1 ORDER BY name',
    [req.user.id]
  );
  res.json(rows);
});

/* ---------------- Sidebar dashboard (semua post) ---------------- */
router.get('/tree', async (req, res) => {
  const { rows: cats } = await db.query(
    'SELECT id, title, slug, position FROM categories WHERE user_id=$1 ORDER BY position, title',
    [req.user.id]
  );
  const { rows: posts } = await db.query(
    `SELECT id, category_id, title, slug, is_public, updated_at
     FROM posts WHERE user_id=$1 ORDER BY updated_at DESC`,
    [req.user.id]
  );
  const tree = cats.map((c) => ({ ...c, posts: posts.filter((p) => p.category_id === c.id) }));
  const uncategorized = posts.filter((p) => !p.category_id);
  tree.push({ id: null, title: 'Tanpa kategori', slug: null, posts: uncategorized });
  res.json(tree);
});

/* ---------------- Kategori ---------------- */
router.post('/categories', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Judul wajib diisi' });
  const slug = await uniqueSlug(title, 'categories');
  const { rows } = await db.query(
    'INSERT INTO categories (user_id, title, slug) VALUES ($1,$2,$3) RETURNING id, title, slug, position',
    [req.user.id, title, slug]
  );
  res.json({ ...rows[0], posts: [] });
});

router.put('/categories/:id', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Judul wajib diisi' });
  const { rowCount } = await db.query(
    'UPDATE categories SET title=$1 WHERE id=$2 AND user_id=$3',
    [title, req.params.id, req.user.id]
  );
  if (!rowCount) return res.status(404).json({ error: 'Tidak ditemukan' });
  res.json({ ok: true });
});

router.delete('/categories/:id', async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM categories WHERE id=$1 AND user_id=$2', [
    req.params.id,
    req.user.id,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'Tidak ditemukan' });
  res.json({ ok: true });
});

/* ---------------- Post ---------------- */
router.post('/posts', async (req, res) => {
  const title = (req.body.title || 'Tanpa judul').trim() || 'Tanpa judul';
  const category_id = req.body.category_id || null;
  const slug = await uniqueSlug(title, 'posts');
  const { rows } = await db.query(
    `INSERT INTO posts (user_id, category_id, title, slug, content_html, excerpt, reading_minutes)
     VALUES ($1,$2,$3,$4,'','',1) RETURNING *`,
    [req.user.id, category_id, title, slug]
  );
  res.json(rows[0]);
});

router.get('/posts/:id', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM posts WHERE id=$1 AND user_id=$2', [
    req.params.id,
    req.user.id,
  ]);
  if (!rows[0]) return res.status(404).json({ error: 'Tidak ditemukan' });
  const tags = await tagsForPost(rows[0].id);
  res.json({ ...rows[0], tags });
});

router.put('/posts/:id', async (req, res) => {
  const { rows: existRows } = await db.query('SELECT * FROM posts WHERE id=$1 AND user_id=$2', [
    req.params.id,
    req.user.id,
  ]);
  const post = existRows[0];
  if (!post) return res.status(404).json({ error: 'Tidak ditemukan' });

  const title = (req.body.title ?? post.title).trim() || 'Tanpa judul';
  const content_html = req.body.content_html ?? post.content_html;
  const cover_image = req.body.cover_image ?? post.cover_image;
  const category_id =
    req.body.category_id === undefined ? post.category_id : req.body.category_id || null;
  const is_public = req.body.is_public ?? post.is_public;

  // Slug: pakai kiriman user, atau regenerasi dari judul jika judul berubah & slug tidak dikirim
  let slug = post.slug;
  if (req.body.slug) {
    slug = await uniqueSlug(req.body.slug, 'posts', post.id);
  } else if (title !== post.title) {
    slug = await uniqueSlug(title, 'posts', post.id);
  }

  const excerpt = req.body.excerpt?.trim() || makeExcerpt(content_html);
  const seo_description =
    req.body.seo_description === undefined
      ? post.seo_description
      : (req.body.seo_description?.trim() || null);
  const minutes = readingMinutes(content_html);
  // Set published_at saat pertama kali dipublikasikan
  const published_at =
    is_public && !post.published_at ? new Date() : post.published_at;

  // Versi Inggris — opsional; kosong berarti pengunjung berbahasa Inggris tetap
  // melihat versi Indonesia (fallback ditangani saat menyajikan konten publik).
  const title_en =
    req.body.title_en === undefined ? post.title_en : (req.body.title_en?.trim() || null);
  const content_html_en = req.body.content_html_en ?? post.content_html_en;
  const excerpt_en = req.body.excerpt_en?.trim() || (content_html_en ? makeExcerpt(content_html_en) : null);
  const seo_description_en =
    req.body.seo_description_en === undefined
      ? post.seo_description_en
      : (req.body.seo_description_en?.trim() || null);
  const minutes_en = content_html_en ? readingMinutes(content_html_en) : null;

  const { rows } = await db.query(
    `UPDATE posts SET title=$1, slug=$2, content_html=$3, excerpt=$4, cover_image=$5,
            category_id=$6, is_public=$7, reading_minutes=$8, published_at=$9,
            seo_description=$10, title_en=$11, content_html_en=$12, excerpt_en=$13,
            seo_description_en=$14, reading_minutes_en=$15, updated_at=now()
     WHERE id=$16 RETURNING *`,
    [title, slug, content_html, excerpt, cover_image, category_id, is_public, minutes, published_at,
     seo_description, title_en, content_html_en, excerpt_en, seo_description_en, minutes_en, post.id]
  );

  if (req.body.tags !== undefined) {
    await syncTags(req.user.id, post.id, req.body.tags);
  }
  const tags = await tagsForPost(post.id);
  res.json({ ...rows[0], tags });
});

router.delete('/posts/:id', async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM posts WHERE id=$1 AND user_id=$2', [
    req.params.id,
    req.user.id,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'Tidak ditemukan' });
  res.json({ ok: true });
});

module.exports = router;
