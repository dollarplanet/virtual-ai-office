import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Virtual AI Office — Ruang Kerja Bersama',
  description:
    'Ruang kerja 3D interaktif dengan 9 slot meja, bangku, dan sofa untuk memantau karyawan AI.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
