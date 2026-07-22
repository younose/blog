'use client';

const TOKEN = 'blog_token';
const USER = 'blog_user';

export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN));
export const getUser = () => {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem(USER)); } catch { return null; }
};
export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USER, JSON.stringify(user));
};
export const clearSession = () => {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
};

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch('/api' + path, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch { /* kosong */ }

  if (res.status === 401 && typeof window !== 'undefined') {
    clearSession();
    if (!location.pathname.startsWith('/login')) location.href = '/login';
    throw new Error('Sesi berakhir');
  }
  if (!res.ok) throw new Error(data?.error || 'Terjadi kesalahan');
  return data;
}
