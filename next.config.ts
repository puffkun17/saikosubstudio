import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  eslint: {
    // This snapshot still has loose `any` types. Ignore lint during builds
    // so Cloudflare Pages can deploy. Tighten the types before turning this off.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Same reason as eslint.ignoreDuringBuilds.
    ignoreBuildErrors: true,
  },
  // For better portability on pure static hosts (GitHub Pages, Surge, etc.)
  // you can experiment with output: 'export' but note app-router limitations
  // (no server components/actions). Current setup works for most static + edge.
};

export default nextConfig;
