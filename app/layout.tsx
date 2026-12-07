import type { Metadata } from 'next';
import './globals.css';
import CanvasCursor from './components/CanvasCursor';
import ScrollProgress from './components/ScrollProgress';
import { PreferencesProvider } from './components/PreferencesProvider';
import SiteHeader from './components/SiteHeader';
export const metadata: Metadata = { title: 'Minutez Store — V2Ray & Digital Services', description: 'Compare V2Ray plans for Sri Lankan networks, review setup guidance and get help from Minutez Store.', icons: { icon: '/icon.svg' } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" data-theme="dark"><body className="flex min-h-screen flex-col"><PreferencesProvider><div className="global-background" aria-hidden="true"/><ScrollProgress /><CanvasCursor /><SiteHeader />{children}</PreferencesProvider></body></html>; }
