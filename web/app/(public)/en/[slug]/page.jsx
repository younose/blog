import { notFound, redirect } from 'next/navigation';
import { fetchLocalizedPost, buildPostMetadata, PostArticle } from '../../../../lib/postView';

export const dynamic = 'force-dynamic';

// /en/{slug} adalah URL kanonis versi Inggris. Kalau tulisan ini belum
// punya terjemahan, tidak ada gunanya URL ini ada (isinya akan sama persis
// dengan /{slug} → dianggap konten duplikat oleh mesin pencari), jadi
// langsung redirect ke versi Indonesia.
export async function generateMetadata({ params }) {
  const post = await fetchLocalizedPost(params.slug, 'en');
  return buildPostMetadata(post, 'en');
}

export default async function PostPageEn({ params }) {
  const post = await fetchLocalizedPost(params.slug, 'en');
  if (!post) notFound();
  if (!post.has_en) redirect(`/${post.slug}`);

  return <PostArticle post={post} lang="en" />;
}
