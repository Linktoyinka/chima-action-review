import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Action review · Chi Nexus · Chima',
  description:
    'Review the account actions Chi Nexus agents propose: policy holds, reasoning with sources, cost and time against baseline. Concept with sample data.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#000000' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-US" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
