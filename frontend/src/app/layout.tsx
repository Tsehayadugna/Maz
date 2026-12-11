import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mazezha | Healthcare Pharmacy Network',
  description:
    'Connecting hospitals, doctors, pharmacies, and patients through verified digital prescriptions and real-time medicine availability.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Figtree:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
