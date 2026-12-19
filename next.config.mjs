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

  async redirects() {
    return [
      // The economics modules used to live under /economics/<module>. /economics
      // itself is now the Economics Atlas homepage, so match one segment or more.
      { source: '/economics/:path+', destination: '/:path+', permanent: true },
      // The knot lessons that Topology used to hold now live in the Knot Theory module.
      { source: '/topology/knot-basics', destination: '/knot-theory/what-is-a-knot', permanent: true },
      { source: '/topology/basic-invariants', destination: '/knot-theory/colourings', permanent: true },
      { source: '/topology/polynomial-invariants', destination: '/knot-theory/the-jones-polynomial', permanent: true },
      { source: '/topology/advanced-topics', destination: '/knot-theory/seifert-surfaces', permanent: true },
      // Machine Learning's Bayesian inference lesson was folded into its generalisation lesson.
      { source: '/machine-learning/bayesian-inference', destination: '/machine-learning/overfitting-and-generalisation', permanent: true },
    ];
  },
};

export default nextConfig;
