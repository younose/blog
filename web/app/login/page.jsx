'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, saveSession } from '../../lib/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const data = await api(path, { method: 'POST', body: JSON.stringify(body) });
      saveSession(data.token, data.user);
      router.push('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-mark">Catatan Younose</div>
        <p className="login-sub">
          {mode === 'login' ? 'Masuk untuk mengelola tulisanmu.' : 'Buat akun untuk mulai menulis.'}
        </p>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={submit}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="name">Nama</label>
              <input id="name" value={form.name} onChange={set('name')} required placeholder="Nama kamu" />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={form.email} onChange={set('email')} required placeholder="kamu@email.com" />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={form.password} onChange={set('password')} required minLength={6} placeholder="Minimal 6 karakter" />
          </div>
          <button className="btn block" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}
          </button>
        </form>

        <div className="login-switch">
          {mode === 'login' ? (
            <>Belum punya akun? <button onClick={() => { setMode('register'); setError(''); }}>Daftar</button></>
          ) : (
            <>Sudah punya akun? <button onClick={() => { setMode('login'); setError(''); }}>Masuk</button></>
          )}
        </div>
      </div>
    </div>
  );
}
