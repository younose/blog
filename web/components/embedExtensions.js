import { Node, mergeAttributes } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

// Hanya http/https yang boleh dipakai sebagai src/href embed — mencegah javascript:/data: URI.
export function isSafeHttpUrl(raw) {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Menebak apakah URL benar-benar menunjuk ke berkas gambar (bukan halaman seperti
// Google Sheets/Docs/Drive "view" yang akan tampil sebagai ikon patah jika dipakai sebagai <img src>).
export function looksLikeImageUrl(raw) {
  if (!isSafeHttpUrl(raw)) return false;
  const u = new URL(raw.trim());
  if (/\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i.test(u.pathname)) return true;
  const host = u.hostname.replace(/^www\./, '');
  const knownNonImageHosts = ['docs.google.com', 'drive.google.com', 'youtube.com', 'youtu.be', 'vimeo.com'];
  if (knownNonImageHosts.includes(host)) return false;
  // Host tak dikenal tanpa ekstensi gambar (mis. CDN dengan URL bertanda tangan) — anggap mungkin gambar.
  return true;
}

// Mengenali apakah URL adalah tautan video yang bisa di-embed (YouTube/Vimeo/Drive).
export function isEmbeddableVideoUrl(raw) {
  if (!isSafeHttpUrl(raw)) return false;
  const host = new URL(raw.trim()).hostname.replace(/^www\./, '');
  return (
    host === 'youtu.be' ||
    host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com' ||
    host === 'vimeo.com' || host === 'player.vimeo.com' ||
    host === 'drive.google.com'
  );
}

// Mengubah berbagai bentuk URL (YouTube, Vimeo, Google Drive) menjadi URL embed iframe.
// Mengembalikan null jika URL tidak valid/aman. URL yang tidak dikenali provider-nya
// tetap dikembalikan apa adanya (dianggap sudah berupa URL embed langsung).
export function toEmbedUrl(raw) {
  const url = raw.trim();
  if (!isSafeHttpUrl(url)) return null;

  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, '');

  if (host === 'youtu.be') {
    const id = u.pathname.slice(1);
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') {
      const id = u.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/live/')) {
      const id = u.pathname.split('/')[2];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.pathname.startsWith('/embed/')) return url;
  }
  if (host === 'vimeo.com') {
    const id = u.pathname.split('/').filter(Boolean).pop();
    if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
  }
  if (host === 'player.vimeo.com') return url;

  if (host === 'drive.google.com') {
    const m = u.pathname.match(/\/file\/d\/([^/]+)/);
    if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  }

  return url;
}

// Menebak nama file dari URL untuk ditampilkan di kartu file.
export function guessFileName(raw) {
  try {
    const u = new URL(raw.trim());
    const last = u.pathname.split('/').filter(Boolean).pop();
    if (last && last !== 'view' && last !== 'preview') return decodeURIComponent(last);
    if (u.hostname.includes('drive.google.com')) return 'Berkas Google Drive';
    return u.hostname.replace(/^www\./, '');
  } catch {
    return raw;
  }
}

export const VideoEmbed = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div.embed-video',
        getAttrs: (el) => {
          const src = el.querySelector('iframe')?.getAttribute('src') || null;
          return src && isSafeHttpUrl(src) ? { src } : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      { class: 'embed-video' },
      [
        'iframe',
        mergeAttributes({
          src: HTMLAttributes.src,
          frameborder: '0',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowfullscreen: 'true',
          loading: 'lazy',
          referrerpolicy: 'strict-origin-when-cross-origin',
        }),
      ],
    ];
  },

  // Mendukung "tempel tautan video pada baris kosong" ala Medium: paste URL YouTube/
  // Vimeo/Drive utuh di paragraf kosong akan langsung jadi embed, bukan teks tautan.
  addProseMirrorPlugins() {
    const type = this.type;
    return [
      new Plugin({
        key: new PluginKey('videoEmbedPaste'),
        props: {
          handlePaste(view, event) {
            const text = event.clipboardData?.getData('text/plain')?.trim();
            if (!text || /\s/.test(text) || !isEmbeddableVideoUrl(text)) return false;

            const { state } = view;
            const { $from, empty } = state.selection;
            if (!empty || $from.parent.type.name !== 'paragraph' || $from.parent.content.size !== 0) return false;

            const src = toEmbedUrl(text);
            if (!src) return false;

            const node = type.create({ src });
            const tr = state.tr.replaceRangeWith($from.before(), $from.after(), node);
            view.dispatch(tr);
            return true;
          },
        },
      }),
    ];
  },
});

export const FileEmbed = Node.create({
  name: 'fileEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      href: { default: null },
      name: { default: null },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'a.file-embed',
        getAttrs: (el) => {
          const href = el.getAttribute('href');
          return href && isSafeHttpUrl(href)
            ? { href, name: el.querySelector('.file-embed-name')?.textContent || null }
            : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'a',
      mergeAttributes({
        class: 'file-embed',
        href: HTMLAttributes.href,
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
      }),
      ['span', { class: 'file-embed-icon' }, '📎'],
      ['span', { class: 'file-embed-name' }, HTMLAttributes.name || HTMLAttributes.href],
    ];
  },
});
