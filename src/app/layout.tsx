import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ChatAssistant } from '@/components/chat';
import SessionProvider from '@/components/providers/SessionProvider';

export const metadata: Metadata = {
  title: 'StaySmart - Find the Best Stay for Your Trip',
  description: 'Discover and book the perfect accommodation with smart recommendations, price intelligence, and transparent reviews.',
  keywords: ['hotels', 'accommodation', 'booking', 'travel', 'stays'],
  authors: [{ name: 'StaySmart' }],
  robots: 'index, follow',
  openGraph: {
    title: 'StaySmart - Find the Best Stay for Your Trip',
    description: 'Discover and book the perfect accommodation with smart recommendations.',
    type: 'website',
    locale: 'en_US',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ffffff',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased">
        <SessionProvider>
          {children}
          <ChatAssistant />
        </SessionProvider>
      </body>
    </html>
  );
}
