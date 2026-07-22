'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { api, getToken, getUser, clearSession } from '../../lib/client';

const Editor = dynamic(() => import('../../components/Editor'), { ssr: false });

export default function Dashboard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [tree, setTree] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('');   // '', 'saving', 'saved'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeLang, setActiveLang] = useState('id');   // tab bahasa yang sedang diedit

  const fieldsRef = useRef({});
  const saveTimer = useRef(null);

  // Auth gate
  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    setUser(getUser());
    setReady(true);
  }, [router]);

  const loadTree = useCallback(async () => {
    const t = await api('/tree');
    setTree(t);
    return t;
  }, []);

  useEffect(() => { if (ready) loadTree().catch(() => {}); }, [ready, loadTree]);

  const realCategories = tree.filter((c) => c.id != null);

  async function selectPost(id) {
    if (saveTimer.current) { clearTimeout(saveTimer.current); flush(); }
    setSidebarOpen(false);
    setActiveLang('id');
    const p = await api(`/posts/${id}`);
    const tagNames = (p.tags || []).map((t) => t.name);
    setActiveId(id);
    setPost({ ...p, tags: tagNames });
    fieldsRef.current = {
      title: p.title, content_html: p.content_html, category_id: p.category_id,
      is_public: p.is_public, cover_image: p.cover_image, slug: p.slug,
      seo_description: p.seo_description || '', tags: tagNames,
      title_en: p.title_en || '', content_html_en: p.content_html_en || '',
      seo_description_en: p.seo_description_en || '',
    };
    setStatus('');
  }

  function scheduleSave(patch) {
    fieldsRef.current = { ...fieldsRef.current, ...patch };
    setStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 900);
  }

  async function flush() {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    const id = activeId;
    if (!id) return;
    const f = fieldsRef.current;
    try {
      const updated = await api(`/posts/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: f.title, content_html: f.content_html, category_id: f.category_id,
          is_public: f.is_public, cover_image: f.cover_image,
          seo_description: f.seo_description, tags: f.tags,
          title_en: f.title_en, content_html_en: f.content_html_en,
          seo_description_en: f.seo_description_en,
        }),
      });
      fieldsRef.current.slug = updated.slug;
      setPost((prev) => (prev ? { ...prev, slug: updated.slug, is_public: updated.is_public } : prev));
      setTree((prev) => prev.map((c) => ({
        ...c,
        posts: c.posts.map((p) => (p.id === id ? { ...p, title: f.title, is_public: f.is_public } : p)),
      })));
      setStatus('saved');
    } catch (e) {
      setStatus('');
      alert(e.message);
    }
  }

  async function newPost() {
    const category_id = realCategories[0]?.id || null;
    const p = await api('/posts', { method: 'POST', body: JSON.stringify({ title: 'Tanpa judul', category_id }) });
    await loadTree();
    selectPost(p.id);
  }

  async function addCategory() {
    const title = prompt('Nama kategori (mis. "JavaScript"):');
    if (!title?.trim()) return;
    await api('/categories', { method: 'POST', body: JSON.stringify({ title }) });
    loadTree();
  }
  async function renameCategory(cat) {
    const title = prompt('Nama baru:', cat.title);
    if (!title?.trim()) return;
    await api(`/categories/${cat.id}`, { method: 'PUT', body: JSON.stringify({ title }) });
    loadTree();
  }
  async function deleteCategory(cat) {
    if (!confirm(`Hapus kategori "${cat.title}"? Tulisan di dalamnya menjadi tanpa kategori.`)) return;
    await api(`/categories/${cat.id}`, { method: 'DELETE' });
    loadTree();
  }
  async function deletePost() {
    if (!confirm(`Hapus tulisan "${fieldsRef.current.title}"?`)) return;
    await api(`/posts/${activeId}`, { method: 'DELETE' });
    setActiveId(null); setPost(null);
    loadTree();
  }

  async function uploadCover(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const { url } = await api('/upload', { method: 'POST', body: fd });
    setPost((p) => ({ ...p, cover_image: url }));
    scheduleSave({ cover_image: url });
  }

  const [tagDraft, setTagDraft] = useState('');
  function commitTag() {
    const name = tagDraft.trim().replace(/,$/, '').trim();
    setTagDraft('');
    if (!name) return;
    const current = post.tags || [];
    if (current.some((t) => t.toLowerCase() === name.toLowerCase())) return;
    const next = [...current, name].slice(0, 15);
    setPost({ ...post, tags: next });
    scheduleSave({ tags: next });
  }
  function removeTag(name) {
    const next = (post.tags || []).filter((t) => t !== name);
    setPost({ ...post, tags: next });
    scheduleSave({ tags: next });
  }
  function onTagKey(e) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commitTag(); }
    else if (e.key === 'Backspace' && !tagDraft && post.tags?.length) removeTag(post.tags[post.tags.length - 1]);
  }
  function setSeo(v) {
    const key = activeLang === 'en' ? 'seo_description_en' : 'seo_description';
    setPost({ ...post, [key]: v });
    scheduleSave({ [key]: v });
  }

  function logout() { clearSession(); router.replace('/login'); }

  if (!ready) return null;

  const titleKey = activeLang === 'en' ? 'title_en' : 'title';
  const contentKey = activeLang === 'en' ? 'content_html_en' : 'content_html';
  const seoKey = activeLang === 'en' ? 'seo_description_en' : 'seo_description';

  return (
    <div className="shell">
      <button className="menu-toggle" onClick={() => setSidebarOpen(true)}>☰</button>
      <div className={'scrim' + (sidebarOpen ? ' show' : '')} onClick={() => setSidebarOpen(false)} />

      <aside className={'sidebar' + (sidebarOpen ? ' open' : '')}>
        <div className="dash-sidebar-head brand">
          <span className="mark">Dasbor</span>
          <span className="tag">{user?.name}</span>
        </div>
        <button className="dash-newbtn" onClick={newPost}>+ Tulisan baru</button>

        <nav className="nav">
          {tree.map((cat) => (
            <div key={cat.id ?? 'none'}>
              <div className="dash-cat">
                <span className="label">{cat.title}</span>
                {cat.id != null && (
                  <>
                    <button className="mini" title="Ganti nama" onClick={() => renameCategory(cat)}>✎</button>
                    <button className="mini" title="Hapus" onClick={() => deleteCategory(cat)}>🗑</button>
                  </>
                )}
              </div>
              {cat.posts.length === 0 && cat.id != null && (
                <div style={{ padding: '2px 20px 6px', fontSize: 12.5, color: 'var(--sidebar-muted)' }}>—</div>
              )}
              {cat.posts.map((p) => (
                <button
                  key={p.id}
                  className={'dash-post' + (p.id === activeId ? ' active' : '')}
                  onClick={() => selectPost(p.id)}
                >
                  <span className="title">{p.title}</span>
                  <span className={'pill ' + (p.is_public ? 'public' : 'draft')}>
                    {p.is_public ? 'Publik' : 'Draf'}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <button className="dash-cat-add" onClick={addCategory}>+ Kategori</button>
        </nav>

        <div className="sidebar-foot">
          <Link href="/">Lihat blog</Link>
          <span className="sep">·</span>
          <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--sidebar-muted)', padding: 0 }}>Keluar</button>
        </div>
      </aside>

      <main className="main">
        {!post ? (
          <div style={{ display: 'grid', placeItems: 'center', height: '100vh', textAlign: 'center', padding: 40 }}>
            <div>
              <h2 style={{ fontFamily: 'var(--display)', fontSize: 28, margin: '0 0 8px' }}>Halo, {user?.name} 👋</h2>
              <p style={{ color: 'var(--muted)', fontFamily: 'var(--serif)', fontSize: 18 }}>
                Pilih tulisan di kiri, atau buat yang baru untuk mulai menulis.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="editor-bar">
              <span className="editor-status">
                {status === 'saving' ? 'Menyimpan…' : status === 'saved' ? 'Tersimpan ✓' : ' '}
              </span>
              <div className="spacer" />
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={!!post.is_public}
                  onChange={(e) => { setPost({ ...post, is_public: e.target.checked }); scheduleSave({ is_public: e.target.checked }); }}
                />
                Publikasikan
              </label>
              {post.is_public && post.slug && (
                <a className="btn ghost small" href={`/${post.slug}`} target="_blank" rel="noreferrer">Lihat publik ↗</a>
              )}
              <button className="btn danger small" onClick={deletePost}>Hapus</button>
            </div>

            <div className="editor-wrap">
              <div className="lang-tabs">
                <button type="button" className={activeLang === 'id' ? 'active' : ''} onClick={() => setActiveLang('id')}>🇮🇩 Indonesia</button>
                <button type="button" className={activeLang === 'en' ? 'active' : ''} onClick={() => setActiveLang('en')}>🇬🇧 English</button>
              </div>
              {activeLang === 'en' && (
                <p className="lang-tab-hint">
                  Opsional — kosongkan agar pengunjung berbahasa Inggris tetap melihat versi Indonesia.
                </p>
              )}

              <input
                className="title-input"
                value={post[titleKey] || ''}
                placeholder={activeLang === 'en' ? 'Post title (English)' : 'Judul tulisan'}
                onChange={(e) => { setPost({ ...post, [titleKey]: e.target.value }); scheduleSave({ [titleKey]: e.target.value }); }}
              />

              <div className="meta-row">
                <select
                  value={post.category_id ?? ''}
                  onChange={(e) => { const v = e.target.value ? Number(e.target.value) : null; setPost({ ...post, category_id: v }); scheduleSave({ category_id: v }); }}
                >
                  <option value="">Tanpa kategori</option>
                  {realCategories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>

                <label className="btn ghost small cover-btn">
                  {post.cover_image ? 'Ganti sampul' : '+ Gambar sampul'}
                  <input type="file" accept="image/*" hidden onChange={uploadCover} />
                </label>
              </div>

              {post.cover_image && (
                <div className="cover-preview">
                  <img src={post.cover_image} alt="Sampul" />
                  <button className="rm" onClick={() => { setPost({ ...post, cover_image: null }); scheduleSave({ cover_image: null }); }}>Hapus sampul</button>
                </div>
              )}

              <div className="tag-input">
                {(post.tags || []).map((t) => (
                  <span key={t} className="tag-token">
                    #{t}
                    <button type="button" onClick={() => removeTag(t)} aria-label={`Hapus ${t}`}>×</button>
                  </span>
                ))}
                <input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={onTagKey}
                  onBlur={commitTag}
                  placeholder={(post.tags?.length ? 'tambah tag…' : 'Tambah tag (Enter untuk memisah)')}
                />
              </div>

              <Editor
                key={activeId + ':' + activeLang}
                initialHtml={post[contentKey] || ''}
                onChange={(html) => scheduleSave({ [contentKey]: html })}
              />

              <details className="seo-box">
                <summary>Pengaturan SEO {activeLang === 'en' ? '(English)' : '(Indonesia)'}</summary>
                <label className="seo-label" htmlFor="seo">Deskripsi meta (untuk Google &amp; media sosial)</label>
                <textarea
                  id="seo"
                  className="seo-textarea"
                  maxLength={300}
                  value={post[seoKey] || ''}
                  onChange={(e) => setSeo(e.target.value)}
                  placeholder="Kosongkan untuk memakai ringkasan otomatis dari isi tulisan."
                />
                <div className="seo-count">{(post[seoKey] || '').length}/300 · ideal 150–160 karakter</div>
              </details>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
