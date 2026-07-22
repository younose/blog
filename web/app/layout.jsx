import './globals.css';
import 'highlight.js/styles/atom-one-dark.css';
import { SITE_URL, resolveLocale } from '../lib/server';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Catatan Younose — Blog Pribadi',
    template: '%s · Catatan Younose',
  },
  description: 'Catatan pribadi seputar pemrograman, teknologi, dan hal-hal yang dipelajari.',
  openGraph: {
    type: 'website',
    siteName: 'Catatan Younose',
    locale: 'id_ID',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  const lang = resolveLocale();
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Newsreader:ital,opsz@0,6..72;1,6..72&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
