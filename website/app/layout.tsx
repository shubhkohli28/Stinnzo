import type { Metadata } from 'next';
import './globals.css';
import './brand-theme.css';
export const metadata: Metadata = { title: 'STINNZO — Beyond the dashboard', description: 'Explore the STINNZO automotive technology showroom concept.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
