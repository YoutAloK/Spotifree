import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Типы проверяются отдельно (`npm run typecheck`), чтобы деплой не падал из-за мелочей в типах.
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
