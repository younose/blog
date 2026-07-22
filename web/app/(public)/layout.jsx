import PublicShell from '../../components/PublicShell';
import { serverGet, resolveLocale, withLang } from '../../lib/server';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }) {
  const lang = resolveLocale();
  const tree = (await serverGet(withLang('/public/tree', lang))) || [];
  return <PublicShell tree={tree} lang={lang}>{children}</PublicShell>;
}
