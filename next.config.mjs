/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Aktifkan standalone output saat build di dalam Docker untuk image yang lebih ringan
  output: process.env.DOCKER_BUILD === 'true' ? 'standalone' : undefined,
  // Gunakan webpack bundler (Turbopack dinonaktifkan karena environment restriction)
  experimental: {},
  images: {
    // Layani gambar upload langsung tanpa /_next/image agar file runtime di Docker tidak 404
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/uploads/:filename',
          destination: '/api/uploads/:filename',
        },
      ],
    };
  },
};

export default nextConfig;
