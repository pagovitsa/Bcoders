import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './style.css';

export const metadata: Metadata = {
  title: 'Πάγκος | Εργαστήριο επισκευών',
  description: 'Τοπική διαχείριση εργασιών επισκευής και αποθέματος ανταλλακτικών με συνθετικά δεδομένα.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="el"><body>{children}</body></html>;
}
