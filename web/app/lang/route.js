import { NextResponse } from 'next/server';

// Mengganti bahasa tampilan secara manual (menimpa deteksi otomatis dari
// Accept-Language) lewat cookie, lalu kembali ke halaman asal.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'id';
  const next = searchParams.get('next') || '/';
  const safeNext = next.startsWith('/') ? next : '/';

  const res = NextResponse.redirect(new URL(safeNext, request.url));
  res.cookies.set('lang', lang, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  return res;
}
