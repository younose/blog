# Catatan — Blog Pribadi (Next.js + Express + PostgreSQL)

Blog pribadi bergaya **Medium** dengan layout **sidebar kiri (daftar tulisan) + konten di kanan**. Kamu bisa menulis, mengedit, dan menghapus tulisan; setiap tulisan bisa di-set **publik** dengan **SEO** yang rapi, dan kamu bisa menulis **kode dengan format yang indah**.

## Fitur

- **Editor ala Medium** (TipTap): judul, sub-judul, tebal/miring, kutipan, daftar, tautan, sisipkan gambar, garis pemisah.
- **Sisipkan media**: gambar (upload atau dari URL online), video (YouTube, Vimeo, Google Drive) yang tampil responsif, dan file (Google Drive atau tautan lain) sebagai kartu unduhan.
- **Blok kode indah** dengan syntax highlighting otomatis + tombol salin.
- **Autosave** — perubahan tersimpan sendiri saat mengetik.
- **Publik / Draf** per tulisan. Hanya yang publik yang tampil ke pengunjung & mesin pencari.
- **SEO kuat** berkat Next.js (server-side rendering):
  - Setiap tulisan punya URL bersih `/{slug}`, `<title>` & meta description, **Open Graph** + **Twitter Card**, **canonical**, dan **JSON-LD** (schema BlogPosting).
  - `/sitemap.xml` dan `/robots.txt` otomatis.
- **Login** aman (password di-hash bcrypt, sesi JWT).
- Sidebar mengelompokkan tulisan per **kategori**. Responsif sampai layar HP.
- **Pencarian** tulisan (judul, ringkasan, isi) lewat kotak cari di sidebar → halaman `/search`.
- **Tag / label**: tambahkan tag per tulisan; setiap tag punya halaman arsip ber-SEO di `/tag/{slug}` (masuk sitemap).
- **Deskripsi meta manual** per tulisan (bagian "Pengaturan SEO" di editor) untuk kontrol penuh atas cuplikan Google & media sosial; kosong = ringkasan otomatis.
- **Dwibahasa (Indonesia/English)**: tulis versi Inggris opsional lewat tab bahasa di editor. Pengunjung otomatis melihat versi sesuai bahasa browser mereka (deteksi dari header `Accept-Language`), dengan fallback ke versi Indonesia bila belum diterjemahkan, dan penukar bahasa manual (ID/EN) di sidebar & tiap tulisan. Lihat bagian **Dwibahasa** di bawah untuk detail & batasannya.

## Teknologi

- **web/** — Next.js 14 (App Router) untuk tampilan publik ber-SEO + dasbor.
- **server/** — Express + PostgreSQL (`pg`) untuk API, auth, dan upload gambar.

Browser hanya berkomunikasi dengan Next.js (satu origin). Next.js meneruskan `/api` dan `/uploads` ke Express secara internal, jadi Express tidak perlu diekspos ke publik.

```
Pengunjung ──▶ Next.js (port 3000, di balik domain)
                 │  render server-side (SEO)
                 ├─ /api/*   ─▶ Express (127.0.0.1:3001) ─▶ PostgreSQL
                 └─ /uploads/* ─▶ Express (gambar)
```

---

## Menjalankan di lokal (development)

Prasyarat: Node.js 18+ dan PostgreSQL.

1. **Database**
   ```bash
   createdb blog                       # atau buat lewat pgAdmin
   ```
2. **Backend**
   ```bash
   cd server
   cp .env.example .env                # isi PG* dan JWT_SECRET
   npm install
   npm run migrate                     # buat tabel dari schema.sql
   npm run dev                         # http://localhost:3001
   ```
3. **Frontend**
   ```bash
   cd web
   cp .env.example .env.local          # API_INTERNAL_URL & NEXT_PUBLIC_SITE_URL
   npm install
   npm run dev                         # http://localhost:3000
   ```
4. Buka `http://localhost:3000/login`, klik **Daftar** untuk membuat akun pertama, lalu tulis di `/dashboard`. Set toggle **Publikasikan** agar muncul di beranda.

---

## Deploy ke aaPanel

Kita menjalankan **dua Node project**: `server` (API) dan `web` (Next.js).

### 1. Database PostgreSQL
1. aaPanel → **App Store** → pasang **PostgreSQL Manager** (lalu install PostgreSQL, mis. 14/15).
2. Buka **Databases → PostgreSQL** → **Add database**. Catat nama DB, user, dan password.

### 2. Upload project

**Opsi A — lewat File Manager aaPanel (tanpa Git):**
1. Di komputermu, kompres folder project jadi `.zip`. **Kecualikan** folder-folder ini dulu supaya upload cepat dan tidak membawa file lokal yang tidak relevan: `server/node_modules`, `web/node_modules`, `web/.next`, `server/.env`, `web/.env.local`, `.git`.
2. aaPanel → menu **Files** → masuk ke `/www/wwwroot` → buat folder baru, mis. `blog`.
3. Masuk ke folder `blog` tsb → tombol **Upload** (pojok kanan atas) → pilih file `.zip` → tunggu sampai selesai.
4. Klik kanan file `.zip` yang sudah terupload → **Decompress / Ekstrak** → pilih ekstrak ke folder saat ini.
5. Hasil akhir harus berbentuk `/www/wwwroot/blog/server` dan `/www/wwwroot/blog/web` (bukan tersarang lagi, mis. `/www/wwwroot/blog/blog-medium/server`). Kalau tersarang, pindahkan isinya naik satu level lewat File Manager.

**Opsi B — lewat Git (kalau project ada di GitHub/GitLab):**
1. aaPanel → **Terminal** (atau SSH biasa) → masuk ke `/www/wwwroot`.
2. ```bash
   git clone <url-repo-kamu> blog
   ```
   Ini otomatis membuat `/www/wwwroot/blog` berisi `server/` dan `web/`.
3. Untuk update kode di kemudian hari, cukup `cd /www/wwwroot/blog && git pull`, lalu ulangi `npm install`/`npm run build` sesuai bagian di bawah dan restart project-nya lewat aaPanel.

> Folder `server/uploads` dipakai untuk menyimpan gambar/sampul yang di-upload dari dasbor. Pastikan folder ini ada (`mkdir -p server/uploads` kalau belum) dan bisa ditulis oleh user yang menjalankan proses Node (biasanya otomatis sudah benar di aaPanel).

### 3. Backend (Express)
1. Buka terminal aaPanel di `/www/wwwroot/blog/server`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```
   PORT=3001
   PGHOST=127.0.0.1
   PGPORT=5432
   PGUSER=(user dari langkah 1)
   PGPASSWORD=(password)
   PGDATABASE=(nama db)
   JWT_SECRET=(string acak panjang)
   ALLOW_REGISTER=true
   ```
   Lalu:
   ```bash
   npm install
   npm run migrate
   ```
2. aaPanel → **App Store** → pasang **Node.js Version Manager** (Node 18/20).
3. **Website → Node project → Add Node project**:
   - Project path: `/www/wwwroot/blog/server`
   - Startup file: `index.js`
   - Port: `3001`
   - Start. (Berjalan di PM2.)

### 4. Frontend (Next.js)
1. Terminal di `/www/wwwroot/blog/web`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```
   API_INTERNAL_URL=http://127.0.0.1:3001
   NEXT_PUBLIC_SITE_URL=https://blog.domainku.com
   ```
   Lalu build:
   ```bash
   npm install
   npm run build
   ```
2. **Website → Node project → Add Node project**:
   - Project path: `/www/wwwroot/blog/web`
   - **Run command / Startup**: `npm start`  (menjalankan `next start` di port 3000)
   - Port: `3000`
   - Start.

   > Setiap kali kamu mengubah kode `web/`, jalankan `npm run build` lagi lalu restart project ini.

### 5. Domain + HTTPS
1. **Website → Add site**, masukkan domainmu.
2. Buka site → **Reverse Proxy** → target **`http://127.0.0.1:3000`** (Next.js).
3. Tab **SSL** → aktifkan **Let's Encrypt**.

Selesai. Buka domainmu → daftar akun di `/login` → tulis di `/dashboard`.

### 6. Setelah akun jadi
Ubah `ALLOW_REGISTER=false` di `server/.env` lalu restart project `server` agar orang lain tidak bisa mendaftar.

---

## CI/CD: auto-deploy dari GitHub ke aaPanel

Setelah deploy manual pertama (bagian di atas) berhasil dan project sudah berjalan lewat aaPanel (dan berbentuk git repo hasil `git clone`, lihat **Opsi B** di langkah 2), kamu bisa membuat setiap `git push` ke `main` otomatis ter-deploy ke server lewat **GitHub Actions** yang SSH ke aaPanel.

### 1. Siapkan SSH key khusus deploy
Di komputermu (atau lewat Terminal aaPanel):
```bash
ssh-keygen -t ed25519 -C "deploy-blog" -f deploy_key   # jangan kasih passphrase
```
Ini menghasilkan dua file: `deploy_key` (privat) dan `deploy_key.pub` (publik).

Di server (Terminal aaPanel, sebagai user yang menjalankan project):
```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
echo "isi deploy_key.pub" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

### 2. Simpan secrets di GitHub
Repo GitHub → **Settings → Secrets and variables → Actions → New repository secret**, tambahkan:
- `SSH_HOST` — IP/domain server aaPanel.
- `SSH_USER` — user SSH di server (mis. `root` atau user khusus deploy).
- `SSH_KEY` — isi file `deploy_key` (privat, seluruh isinya termasuk baris `BEGIN`/`END`).
- `SSH_PORT` — port SSH server (default `22`, sesuaikan kalau aaPanel memakainya beda).

### 3. Buat script deploy di server
`/www/wwwroot/blog/deploy.sh`:
```bash
#!/bin/bash
set -e
cd /www/wwwroot/blog
git pull origin main

cd server
npm install --omit=dev
pm2 restart blog-server || pm2 restart server   # sesuaikan nama proses, cek dengan `pm2 list`

cd ../web
npm install
npm run build
pm2 restart blog-web || pm2 restart web         # sesuaikan nama proses, cek dengan `pm2 list`
```
```bash
chmod +x /www/wwwroot/blog/deploy.sh
```
> Nama proses PM2 dibuat otomatis oleh **Node project manager** aaPanel saat kamu klik **Add Node project** (langkah 3 & 4 di atas). Jalankan `pm2 list` di Terminal aaPanel untuk melihat nama/ID persisnya, lalu sesuaikan `deploy.sh`.

### 4. Buat workflow GitHub Actions
Di repo, buat file `.github/workflows/deploy.yml`:
```yaml
name: Deploy to aaPanel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: SSH dan jalankan deploy.sh
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.SSH_HOST }}
          username: ${{ secrets.SSH_USER }}
          key: ${{ secrets.SSH_KEY }}
          port: ${{ secrets.SSH_PORT }}
          script: bash /www/wwwroot/blog/deploy.sh
```

Setelah ini, setiap `git push origin main` akan otomatis: `git pull` di server → `npm install` → rebuild `web` → restart kedua proses PM2. Untuk melihat progres/gagalnya, cek tab **Actions** di repo GitHub.

### Catatan keamanan
- Idealnya pakai user SSH khusus deploy (bukan `root`) yang hanya punya akses ke folder project ini.
- `SSH_KEY` di GitHub Secrets tidak pernah terlihat di log Actions, tapi tetap perlakukan seperti password — jangan commit ke repo.
- Kalau server pakai firewall/BT-Panel security, pastikan port SSH yang dipakai diizinkan untuk koneksi keluar dari runner GitHub Actions (secara default aaPanel/VPS sudah publik di internet lewat port SSH-nya, jadi biasanya tidak perlu whitelist IP khusus).

---

## Upgrade dari versi sebelumnya

Jika kamu sudah punya database dari versi tanpa fitur tag/SEO, cukup jalankan lagi:
```bash
cd server && npm run migrate
```
Skrip ini aman dijalankan berulang — ia hanya menambah kolom `seo_description` dan tabel `tags`/`post_tags` bila belum ada, tanpa menyentuh data lama. Kolom dwibahasa (`title_en`, `content_html_en`, dst — lihat bagian **Dwibahasa** di bawah) juga ditambahkan lewat perintah migrasi yang sama.

## Dwibahasa (Indonesia/English)

Setiap tulisan bisa punya **versi Inggris opsional**, disajikan lewat **dua URL terpisah** yang masing-masing bisa diindeks Google sendiri-sendiri:

- **`/{slug}`** — URL kanonis versi Indonesia. Selalu menyajikan konten ID, apa pun bahasa browser pengunjung.
- **`/en/{slug}`** — URL kanonis versi Inggris. Hanya "hidup" kalau tulisan tsb sudah punya terjemahan; kalau belum, otomatis redirect (307) ke `/{slug}` supaya tidak ada URL kosong/konten duplikat yang terindeks.
- **Redirect otomatis berdasarkan bahasa**: pengunjung yang membuka `/{slug}` dan browser/cookie-nya berbahasa Inggris akan di-redirect ke `/en/{slug}` (kalau tersedia). Ini dibaca dari header `Accept-Language` (bukan lokasi/IP) — kalau bahasa pertama browser diawali `id` → tetap di versi Indonesia; selain itu → dialihkan ke versi Inggris.
- **Tag `hreflang`**: kedua URL saling menautkan lewat `<link rel="alternate" hreflang="…">` (`id`, `en`, dan `x-default` ke versi Indonesia) di `<head>`, plus keduanya masuk `/sitemap.xml` bila terjemahan tersedia — jadi Google didorong mengindeks & menyajikan dua-duanya secara terpisah ke pencari yang sesuai, bukan menerka satu versi dari `Accept-Language` Googlebot.
- **Menulis versi Inggris**: di dasbor, tiap tulisan punya tab **🇮🇩 Indonesia | 🇬🇧 English** di atas judul. Isi tab Inggris untuk judul, isi, dan (opsional) deskripsi SEO-nya. Kategori, tag, gambar sampul, dan status publik/draf tetap satu (tidak per-bahasa).
- **Penukar manual**: tautan **ID/EN** di footer sidebar, dan tautan "Read this in English" / "Baca dalam Bahasa Indonesia" pada tulisan yang sudah punya kedua versi, langsung menuju URL bahasa yang bersangkutan (bukan cuma konten berubah di URL yang sama) sekaligus menyimpan preferensi di cookie `lang` untuk kunjungan berikutnya.
- **Yang ikut berubah per bahasa**: judul, isi tulisan, ringkasan, deskripsi meta SEO, dan estimasi waktu baca. **Yang tetap satu (tidak per-bahasa)**: nama kategori, nama tag, halaman `/tag/{slug}` & `/search`, dan seluruh antarmuka dasbor/login (hanya dipakai pemilik blog, jadi sengaja tidak diterjemahkan) — halaman-halaman ini tetap pakai deteksi `Accept-Language`/cookie di satu URL yang sama, bukan URL terpisah.

## Catatan SEO

- Pastikan `NEXT_PUBLIC_SITE_URL` di `web/.env` = URL final situsmu (dipakai untuk canonical, Open Graph, sitemap, **dan** untuk menyusun URL gambar sampul di halaman publik). Kalau nilainya salah/masih placeholder, sampul tulisan akan tampil sebagai ikon gambar patah di halaman publik walau muncul normal di dasbor — gejala ini murni karena env salah, bukan bug upload.
- Daftarkan `https://domainmu/sitemap.xml` ke **Google Search Console**.
- Judul tulisan menjadi `<title>` dan slug URL; ringkasan otomatis dari isi menjadi meta description (bisa kamu perbaiki nanti bila mau).

## Struktur

```
blog/
├── server/                 # Express + PostgreSQL
│   ├── index.js
│   ├── schema.sql
│   ├── db.js
│   ├── uploads/            # gambar/sampul hasil upload (harus ada & bisa ditulis)
│   ├── lib/{migrate,text}.js
│   ├── middleware/auth.js
│   └── routes/{auth,public,admin}.js
└── web/                    # Next.js (App Router)
    ├── app/
    │   ├── (public)/       # beranda, /{slug} (ID), /en/{slug} (EN), /tag, /search
    │   ├── lang/route.js   # set cookie preferensi bahasa + redirect
    │   ├── login/  dashboard/
    │   ├── sitemap.js  robots.js
    ├── components/{PublicShell,Editor,CodeEnhancer}.jsx  embedExtensions.js
    └── lib/{server,client,i18n}.js  postView.jsx
```

## Keamanan singkat

- Password: hash bcrypt. Sesi: JWT 30 hari.
- Ganti `JWT_SECRET` dengan nilai acak yang panjang.
- Setiap user hanya bisa mengubah tulisannya sendiri; API admin butuh token, endpoint publik hanya menampilkan tulisan yang `is_public = true`.
