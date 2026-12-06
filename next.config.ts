import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Drei's <Html> membuat React root terpisah per label. StrictMode dev
  // me-remount root tersebut dan kadang menyisakan label kosong.
  reactStrictMode: false,
  serverExternalPackages: ['@mastra/*', '@google/genai'],
}

export default nextConfig
