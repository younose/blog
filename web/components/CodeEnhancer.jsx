'use client';

import { useEffect } from 'react';
import hljs from 'highlight.js';

// Menyorot semua <pre><code> di dalam elemen ber-id target, lalu menambah tombol salin.
export default function CodeEnhancer({ target = 'article-body' }) {
  useEffect(() => {
    const root = document.getElementById(target);
    if (!root) return;
    root.querySelectorAll('pre code').forEach((block) => {
      if (block.dataset.highlighted) return;
      try { hljs.highlightElement(block); } catch { /* abaikan */ }
      block.dataset.highlighted = 'yes';
    });
    root.querySelectorAll('pre').forEach((pre) => {
      if (pre.querySelector('.code-copy')) return;
      const btn = document.createElement('button');
      btn.className = 'code-copy';
      btn.type = 'button';
      btn.textContent = 'Salin';
      btn.addEventListener('click', () => {
        const code = pre.querySelector('code')?.innerText || '';
        navigator.clipboard?.writeText(code);
        btn.textContent = 'Tersalin!';
        setTimeout(() => (btn.textContent = 'Salin'), 1500);
      });
      pre.appendChild(btn);
    });
  }, [target]);

  return null;
}
