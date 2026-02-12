import type { Metadata } from 'next';
import { Inter, Bricolage_Grotesque } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Analytics } from '@/components/analytics';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
});

const metadata: Metadata = {
  metadataBase: new URL('https://cardaroo.shop'),
  title: {
    template: '%s | Cardaroo',
    default: 'Cardaroo - AI Greeting Cards',
  },
  description:
    'Create unique AI-generated greeting cards from your photos. Send as a free e-card or order a printed card.',
  icons: {
    icon: [
      {
        url: '/cardaroo-light.ico',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/cardaroo-dark.ico',
        media: '(prefers-color-scheme: dark)',
      },
    ],
  },
  openGraph: {
    siteName: 'Cardaroo',
    type: 'website',
    url: 'https://cardaroo.shop',
  },
};

const schemaOrg = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'Cardaroo',
      url: 'https://cardaroo.shop',
    },
    {
      '@type': 'OnlineStore',
      name: 'Cardaroo',
      url: 'https://cardaroo.shop',
    },
  ],
};

function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${bricolage.variable} font-sans antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
        />
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}

export { metadata };
export { RootLayout as default };
