import type { Metadata } from 'next';
import {
  Anton,
  Chakra_Petch,
  Cinzel,
  Michroma,
  Orbitron,
  Playfair_Display,
  Rajdhani,
} from 'next/font/google';
import '@/styles/theme.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { AuthProvider } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
});

const orbitron = Orbitron({
  weight: ['500', '700', '800', '900'],
  subsets: ['latin'],
  variable: '--font-orbitron',
});

const rajdhani = Rajdhani({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-rajdhani',
});

const playfair = Playfair_Display({
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-playfair',
});

const cinzel = Cinzel({
  weight: ['400', '600', '700'],
  subsets: ['latin'],
  variable: '--font-cinzel',
});

const michroma = Michroma({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-michroma',
});

const chakraPetch = Chakra_Petch({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-chakra-petch',
});

export const metadata: Metadata = {
  title: 'Syndicate Prime | Free Fire Esports Platform',
  description:
    'Free-to-enter Free Fire tournaments, live leaderboards, verified squad rosters, and community polls.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${orbitron.variable} ${rajdhani.variable} ${playfair.variable} ${cinzel.variable} ${michroma.variable} ${chakraPetch.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-[var(--sp-black)] text-white antialiased">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
