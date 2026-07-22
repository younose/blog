'use client';

import { useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { api } from '../lib/client';
import { VideoEmbed, FileEmbed, toEmbedUrl, guessFileName, isSafeHttpUrl, looksLikeImageUrl } from './embedExtensions';

const lowlight = createLowlight(common);

function Btn({ onClick, active, title, children }) {
  return (
    <button type="button" title={title} className={active ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

export default function Editor({ initialHtml, onChange }) {
  const fileRef = useRef(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Placeholder.configure({ placeholder: 'Tulis ceritamu di sini…' }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image,
      VideoEmbed,
      FileEmbed,
    ],
    content: initialHtml || '',
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
  });

  if (!editor) return <div className="editor"><div className="ProseMirror" style={{ color: 'var(--faint)' }}>Memuat editor…</div></div>;

  const setLink = () => {
    const prev = editor.getAttributes('link').href;
    const url = window.prompt('URL tautan:', prev || 'https://');
    if (url === null) return;
    if (url === '') return editor.chain().focus().unsetLink().run();
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const pickImage = () => fileRef.current?.click();
  const onImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { url } = await api('/upload', { method: 'POST', body: fd });
      editor.chain().focus().setImage({ src: url }).run();
    } catch (err) {
      alert(err.message);
    }
  };

  const insertImageUrl = () => {
    const url = window.prompt('URL gambar (bisa dari mana saja):', 'https://');
    if (!url) return;
    const trimmed = url.trim();
    if (!isSafeHttpUrl(trimmed)) return alert('URL tidak valid. Gunakan tautan http:// atau https://.');
    if (!looksLikeImageUrl(trimmed)) {
      const proceed = window.confirm(
        'Tautan ini sepertinya bukan berkas gambar langsung (mis. halaman Google Docs/Sheets/Drive), dan akan tampil sebagai ikon patah.\n\nUntuk dokumen/spreadsheet/berkas, gunakan tombol 📎 "Sisipkan file" saja.\n\nTetap sisipkan sebagai gambar?'
      );
      if (!proceed) return;
    }
    editor.chain().focus().setImage({ src: trimmed }).run();
  };

  const insertVideo = () => {
    const url = window.prompt('Tautan video (YouTube, Vimeo, Google Drive, atau URL embed):', 'https://');
    if (!url) return;
    const src = toEmbedUrl(url);
    if (!src) return alert('URL tidak valid. Gunakan tautan http:// atau https://.');
    editor.chain().focus().insertContent({ type: 'videoEmbed', attrs: { src } }).run();
  };

  const insertFile = () => {
    const url = window.prompt('Tautan file (Google Drive, atau URL lain):', 'https://');
    if (!url) return;
    const trimmed = url.trim();
    if (!isSafeHttpUrl(trimmed)) return alert('URL tidak valid. Gunakan tautan http:// atau https://.');
    const label = window.prompt('Nama tampilan file:', guessFileName(trimmed)) || guessFileName(trimmed);
    editor.chain().focus().insertContent({ type: 'fileEmbed', attrs: { href: trimmed, name: label } }).run();
  };

  return (
    <div className="editor">
      <div className="tt-toolbar">
        <Btn title="Judul H2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</Btn>
        <Btn title="Judul H3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</Btn>
        <span className="divider" />
        <Btn title="Tebal" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><b>B</b></Btn>
        <Btn title="Miring" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><i>i</i></Btn>
        <Btn title="Kode sebaris" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>{'</>'}</Btn>
        <Btn title="Tautan" active={editor.isActive('link')} onClick={setLink}>🔗</Btn>
        <span className="divider" />
        <Btn title="Daftar" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>•</Btn>
        <Btn title="Daftar bernomor" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1.</Btn>
        <Btn title="Kutipan" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>"</Btn>
        <Btn title="Blok kode" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>{ }</Btn>
        <Btn title="Garis pemisah" onClick={() => editor.chain().focus().setHorizontalRule().run()}>—</Btn>
        <span className="divider" />
        <Btn title="Sisipkan gambar (upload)" onClick={pickImage}>🖼</Btn>
        <Btn title="Sisipkan gambar dari URL" onClick={insertImageUrl}>🌐</Btn>
        <Btn title="Sisipkan video (YouTube/Vimeo/Drive)" onClick={insertVideo}>🎬</Btn>
        <Btn title="Sisipkan file (Drive/URL)" onClick={insertFile}>📎</Btn>
      </div>

      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onImage} />
      <EditorContent editor={editor} />
    </div>
  );
}
