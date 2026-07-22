import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', textAlign: 'center', padding: 40 }}>
      <div>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: 56, margin: '0 0 8px' }}>404</h1>
        <p style={{ color: 'var(--muted)', fontFamily: 'var(--serif)', fontSize: 20, margin: '0 0 20px' }}>
          Halaman ini tidak ditemukan.
        </p>
        <Link className="btn" href="/">Kembali ke beranda</Link>
      </div>
    </div>
  );
}
