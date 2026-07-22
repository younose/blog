'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { t } from '../lib/i18n';

export default function PublicShell({ tree, children, lang }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const s = t(lang);

  function search(e) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <div className="shell">
      <button className="menu-toggle" aria-label="Menu" onClick={() => setOpen(true)}>☰</button>
      <div className={'scrim' + (open ? ' show' : '')} onClick={() => setOpen(false)} />

      <aside className={'sidebar' + (open ? ' open' : '')}>
        <div className="brand">
          <Link href="/" onClick={() => setOpen(false)}>
            <span className="mark">Catatan Younose</span>
            <span className="tag">{s.sidebar_tagline}</span>
          </Link>
        </div>

        <form className="search-box" onSubmit={search}>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={s.search_placeholder}
            aria-label={s.search_placeholder}
          />
          <button type="submit" aria-label={s.search_kicker}>⌕</button>
        </form>

        <nav className="nav">
          {(!tree || tree.length === 0) && (
            <div className="nav-empty">
              {s.nav_empty}
            </div>
          )}
          {tree?.map((cat) => (
            <div className="nav-cat" key={cat.slug || 'lainnya'}>
              <div className="label">{cat.title}</div>
              {cat.posts.map((p) => {
                // Kalau ini versi Inggris (fallback tidak berlaku, has_en true), arahkan ke
                // URL /en/{slug} tersendiri supaya konsisten dengan struktur dua-URL.
                const href = p.lang === 'en' ? `/en/${p.slug}` : `/${p.slug}`;
                return (
                  <Link
                    key={p.id}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={'nav-link' + (pathname === href ? ' active' : '')}
                  >
                    {p.title}
                    <span className="rt">{s.min_read(p.reading_minutes)}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <Link href="/">{s.footer_home}</Link>
          <span className="sep">·</span>
          <Link href="/login">{s.footer_login}</Link>
          <span className="sep">·</span>
          <span className="lang-switch">
            <a
              className={lang === 'id' ? 'active' : ''}
              href={`/lang?lang=id&next=${encodeURIComponent(pathname)}`}
            >ID</a>
            <a
              className={lang === 'en' ? 'active' : ''}
              href={`/lang?lang=en&next=${encodeURIComponent(pathname)}`}
            >EN</a>
          </span>
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}
