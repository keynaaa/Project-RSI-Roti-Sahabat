import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Roti Sahabat Kebumen - Fresh • Enak • Terpercaya',
  description:
    'Katalog Digital dan Kasir Toko Roti Sahabat Kebumen. Nikmati aneka roti, bolu gulung, bolen, dan kue kering berkualitas.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}