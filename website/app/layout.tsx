import type { Metadata, Viewport } from 'next';
import SideNav from '../components/side-nav';
import './globals.css';
import './brand-theme.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'STINNZO WORLD — Interactive 3D Showroom',
  description: 'Explore the STINNZO WORLD interactive 3D automotive technology showroom.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SideNav />
        {children}
      </body>
    </html>
  );
}
