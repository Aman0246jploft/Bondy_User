/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [420, 640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  experimental: {
    reactCompiler: true,
    optimizePackageImports: ["lucide-react", "react-icons", "framer-motion"],
  },
  outputFileTracingRoot: '.',
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://dev.tasksplan.com/bondyBackend/api/v1';
    return [
      {
        source: '/public/ticket',
        has: [
          {
            type: 'query',
            key: 'download',
            value: 'true',
          },
          {
            type: 'query',
            key: 'id',
            value: '(?<id>[^&]+)',
          },
        ],
        destination: `${apiUrl}/booking/public/ticket/download/:id`,
      },
    ];
  },
};
export default nextConfig;
