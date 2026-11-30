import type { Metadata } from 'next';
import { Anton, Manrope, Oswald, Space_Grotesk } from 'next/font/google';
import '@/styles/theme.css';
import { AuthProvider } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
});

const oswald = Oswald({
  subsets: ['latin'],
  variable: '--font-oswald',
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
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
      className={`${anton.variable} ${oswald.variable} ${manrope.variable} ${spaceGrotesk.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-[var(--sp-black)] text-white antialiased">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
