import { notFound, redirect } from 'next/navigation';
import { resolveLocale } from '../../../lib/server';
import { fetchLocalizedPost, buildPostMetadata, PostArticle } from '../../../lib/postView';

export const dynamic = 'force-dynamic';

// /{slug} adalah URL kanonis versi Indonesia — selalu menyajikan konten ID
// apa pun preferensi bahasa pengunjung, supaya isinya stabil untuk diindeks.
export async function generateMetadata({ params }) {
  const post = await fetchLocalizedPost(params.slug, 'id');
  return buildPostMetadata(post, 'id');
}

export default async function PostPage({ params }) {
  const post = await fetchLocalizedPost(params.slug, 'id');
  if (!post) notFound();

  // Pengunjung yang browser/cookie-nya berbahasa Inggris diarahkan ke URL
  // Inggris tersendiri (kalau tulisan ini sudah punya versi Inggris) —
  // dua URL nyata + redirect, bukan konten yang berubah di URL yang sama.
  if (resolveLocale() === 'en' && post.has_en) {
    redirect(`/en/${post.slug}`);
  }

  return <PostArticle post={post} lang="id" />;
}
