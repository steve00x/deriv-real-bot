import '@fontsource/archivo-black/latin-400.css';
import '@fontsource-variable/archivo';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'TAPA', description: 'Rides, shopping and restocking in Nairobi', icons: '/icon.svg' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#121212' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
