/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  experimental: {
    optimizePackageImports: ['d3', 'lucide-react', 'three', '@react-three/drei'],
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  // The economics modules used to live under /economics as a separate atlas.
  async redirects() {
    return [
      { source: '/economics', destination: '/', permanent: true },
      { source: '/economics/:path*', destination: '/:path*', permanent: true },
    ];
  },
};

export default nextConfig;
