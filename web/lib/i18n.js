// Teks UI halaman publik (bukan konten tulisan) dalam dua bahasa.
// Dasbor & login sengaja tetap berbahasa Indonesia — hanya dipakai pemilik blog.
const dict = {
  id: {
    tagline_h1: 'Catatan belajar & tulisan pribadi.',
    tagline_p: 'Kumpulan artikel seputar pemrograman, teknologi, dan hal-hal yang saya pelajari sepanjang jalan.',
    no_posts: 'Belum ada tulisan. Masuk ke dasbor untuk menulis yang pertama.',
    min_read: (n) => `${n} menit baca`,
    back_all: '← Semua tulisan',
    search_kicker: 'Pencarian',
    search_placeholder: 'Cari tulisan…',
    search_title_empty: 'Cari tulisan',
    search_hint: 'Ketik kata kunci di kotak pencarian pada sidebar.',
    search_results: (n) => `${n} hasil ditemukan.`,
    search_none: 'Tidak ada tulisan yang cocok. Coba kata kunci lain.',
    tag_kicker: 'Tag',
    tag_count: (n) => `${n} tulisan dengan label ini.`,
    tag_none: 'Belum ada tulisan dengan tag ini.',
    back_home: 'Kembali ke beranda',
    nav_empty: 'Belum ada tulisan yang dipublikasikan.',
    footer_home: 'Beranda',
    footer_login: 'Masuk',
    sidebar_tagline: 'blog & catatan belajar',
    read_in_en: 'Read this in English',
    read_in_id: 'Baca dalam Bahasa Indonesia',
  },
  en: {
    tagline_h1: 'Learning notes & personal writing.',
    tagline_p: "A collection of articles on programming, technology, and things I've picked up along the way.",
    no_posts: 'No posts yet. Sign in to the dashboard to write the first one.',
    min_read: (n) => `${n} min read`,
    back_all: '← All posts',
    search_kicker: 'Search',
    search_placeholder: 'Search posts…',
    search_title_empty: 'Search posts',
    search_hint: 'Type a keyword in the search box on the sidebar.',
    search_results: (n) => `${n} result(s) found.`,
    search_none: 'No matching posts. Try another keyword.',
    tag_kicker: 'Tag',
    tag_count: (n) => `${n} post(s) with this tag.`,
    tag_none: 'No posts with this tag yet.',
    back_home: 'Back to home',
    nav_empty: 'No posts published yet.',
    footer_home: 'Home',
    footer_login: 'Sign in',
    sidebar_tagline: 'blog & learning notes',
    read_in_en: 'Read this in English',
    read_in_id: 'Baca dalam Bahasa Indonesia',
  },
};

export function t(lang) {
  return dict[lang === 'en' ? 'en' : 'id'];
}
