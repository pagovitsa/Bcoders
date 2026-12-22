import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './style.css';

export const metadata: Metadata = {
  title: 'Δημοτική Βιβλιοθήκη · Διαχείριση συλλογής',
  description: 'Τοπικός κατάλογος βιβλίων, δανεισμών και κρατήσεων με συνθετικά δεδομένα.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="el"><body>{children}</body></html>;
}
