/** @type {import('next').NextConfig} */
const API = process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';

const nextConfig = {
  reactStrictMode: true,
  // Browser memanggil /api dan /uploads → diteruskan ke Express (satu origin, aman)
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      { source: '/uploads/:path*', destination: `${API}/uploads/:path*` },
    ];
  },
};

module.exports = nextConfig;
