-- Jalankan sekali. Bisa lewat: psql -d nama_db -f schema.sql
-- atau otomatis lewat: npm run migrate

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Kategori = grup di sidebar kiri (mis. "JavaScript", "DevOps")
CREATE TABLE IF NOT EXISTS categories (
  id        SERIAL PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title     VARCHAR(150) NOT NULL,
  slug      VARCHAR(180) NOT NULL,
  position  INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, slug)
);

-- Post / artikel
CREATE TABLE IF NOT EXISTS posts (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id      INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title            VARCHAR(255) NOT NULL DEFAULT 'Tanpa judul',
  slug             VARCHAR(300) NOT NULL UNIQUE,
  excerpt          VARCHAR(320),
  content_html     TEXT NOT NULL DEFAULT '',
  cover_image      VARCHAR(400),
  is_public        BOOLEAN NOT NULL DEFAULT false,
  reading_minutes  INTEGER NOT NULL DEFAULT 1,
  seo_description  VARCHAR(320),
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Untuk database yang sudah ada sebelumnya (upgrade aman):
ALTER TABLE posts ADD COLUMN IF NOT EXISTS seo_description VARCHAR(320);

-- Versi Inggris opsional per tulisan — dipakai untuk menyajikan konten sesuai bahasa pengunjung.
-- Kosong = pengunjung berbahasa Inggris tetap melihat versi Indonesia (fallback).
ALTER TABLE posts ADD COLUMN IF NOT EXISTS title_en            VARCHAR(255);
ALTER TABLE posts ADD COLUMN IF NOT EXISTS content_html_en     TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS excerpt_en          VARCHAR(320);
ALTER TABLE posts ADD COLUMN IF NOT EXISTS seo_description_en  VARCHAR(320);
ALTER TABLE posts ADD COLUMN IF NOT EXISTS reading_minutes_en  INTEGER;

-- Tag / label
CREATE TABLE IF NOT EXISTS tags (
  id       SERIAL PRIMARY KEY,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name     VARCHAR(60) NOT NULL,
  slug     VARCHAR(80) NOT NULL,
  UNIQUE (user_id, slug)
);

CREATE TABLE IF NOT EXISTS post_tags (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id  INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags (tag_id);

CREATE INDEX IF NOT EXISTS idx_posts_public   ON posts (is_public, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts (category_id);
CREATE INDEX IF NOT EXISTS idx_posts_slug     ON posts (slug);
