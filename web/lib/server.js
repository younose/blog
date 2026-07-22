import { cookies, headers } from 'next/headers';

const API = process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Bahasa pengunjung: cookie manual (lewat penukar bahasa) menang atas deteksi
// otomatis dari header Accept-Language milik browser.
export function resolveLocale() {
  const cookieLang = cookies().get('lang')?.value;
  if (cookieLang === 'id' || cookieLang === 'en') return cookieLang;
  const accept = headers().get('accept-language') || '';
  const first = accept.split(',')[0]?.trim().toLowerCase() || '';
  return first.startsWith('id') ? 'id' : 'en';
}

// Menambahkan ?lang=xx (atau &lang=xx) ke path tanpa merusak query yang sudah ada.
export function withLang(path, lang) {
  return path + (path.includes('?') ? '&' : '?') + 'lang=' + lang;
}

// Dipanggil dari server component. Selalu no-store agar konten publik selalu segar.
export async function serverGet(path) {
  try {
    const res = await fetch(`${API}/api${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
