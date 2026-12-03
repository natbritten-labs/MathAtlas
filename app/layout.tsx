import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#3b82f6',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://mathatlas.app'),
  title: "MathAtlas - Interactive Math Learning",
  description: "Learn advanced mathematics through interactive visualizations. Explore Group Theory, Galois Theory, and more with 40+ hands-on demos and comprehensive learning paths.",
  keywords: [
    'mathematics',
    'interactive learning',
    'group theory',
    'galois theory',
    'abstract algebra',
    'math education',
    'rubiks cube',
    'field theory',
    'polynomial equations',
    'educational platform',
  ],
  authors: [{ name: 'MathAtlas' }],
  creator: 'MathAtlas',
  publisher: 'MathAtlas',

  // Icons
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-72.png', sizes: '72x72', type: 'image/png' },
      { url: '/icon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-144.png', sizes: '144x144', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },

  // Open Graph
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://mathatlas.app',
    title: "MathAtlas - Interactive Math Learning",
    description: "Learn advanced mathematics through interactive visualizations. Explore Group Theory, Galois Theory, and more with 40+ hands-on demos.",
    siteName: 'MathAtlas',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'MathAtlas Logo',
      },
    ],
  },

  // Twitter
  twitter: {
    card: 'summary',
    title: "MathAtlas - Interactive Math Learning",
    description: "Learn advanced mathematics through interactive visualizations and hands-on exploration.",
    images: ['/icon-512.png'],
  },

  // Other
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  verification: {
    google: '650-FZCFj7xEryUnlydN34g1UFGYfo5HDowIAIFLcaM',
  },

  category: 'utilities',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'MathAtlas',
  url: 'https://mathatlas.app',
  description: 'Learn advanced mathematics through interactive visualizations and hands-on exploration.',
  publisher: {
    '@type': 'Organization',
    name: 'MathAtlas',
    url: 'https://mathatlas.app',
    logo: {
      '@type': 'ImageObject',
      url: 'https://mathatlas.app/icon-512.png',
    },
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://mathatlas.app/search?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <Analytics />
      </body>
    </html>
  );
}
