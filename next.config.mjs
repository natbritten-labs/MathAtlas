import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    rules: {
      'page.tsx': { loaders: ['./scripts/embed-loader.cjs'] },
    },
  },
  webpack(config) {
    config.module.rules.push({
      test: /[\\/]app[\\/][^\\/]+[\\/][^\\/]+[\\/]page\.tsx$/,
      enforce: 'pre',
      loader: fileURLToPath(new URL('./scripts/embed-loader.cjs', import.meta.url)),
    });
    return config;
  },

  experimental: {
    optimizePackageImports: ['d3', 'lucide-react', 'three', '@react-three/drei'],
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/:path((?!embed/).*)',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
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
      // The data structures lessons that Algorithms used to hold now live in the Data Structures module.
      { source: '/algorithms/algebraic-foundations', destination: '/data-structures/choosing-a-structure', permanent: true },
      { source: '/algorithms/tree-combinatorics', destination: '/data-structures/counting-trees', permanent: true },
      { source: '/algorithms/probabilistic-structures', destination: '/data-structures/probabilistic-structures', permanent: true },
      { source: '/algorithms/amortized-analysis', destination: '/data-structures/dynamic-arrays', permanent: true },
      { source: '/algorithms/union-find', destination: '/data-structures/union-find', permanent: true },
      { source: '/algorithms/advanced-trees', destination: '/data-structures/balanced-trees', permanent: true },
      // The knot lessons that Topology used to hold now live in the Knot Theory module.
      { source: '/topology/knot-basics', destination: '/knot-theory/what-is-a-knot', permanent: true },
      { source: '/topology/basic-invariants', destination: '/knot-theory/colourings', permanent: true },
      { source: '/topology/polynomial-invariants', destination: '/knot-theory/the-jones-polynomial', permanent: true },
      { source: '/topology/advanced-topics', destination: '/knot-theory/seifert-surfaces', permanent: true },
      // Game Theory's auction and matching lessons are covered in depth by Auctions and Market Design.
      { source: '/game-theory/auctions', destination: '/game-theory/designing-the-rules', permanent: true },
      { source: '/game-theory/matching', destination: '/auctions-and-market-design/stable-matching', permanent: true },
      // Demos from those lessons, and one that moved, may still be embedded elsewhere.
      { source: '/embed/game-theory--auctions--auction-simulator', destination: '/embed/auctions-and-market-design--four-classic-auctions--format-tally', permanent: true },
      { source: '/embed/game-theory--matching--gale-shapley-demo', destination: '/embed/auctions-and-market-design--stable-matching--proposal-stepper', permanent: true },
      { source: '/embed/game-theory--nash-equilibrium--payoff-matrix-builder', destination: '/embed/game-theory--payoff-matrices--payoff-matrix-builder', permanent: true },
      // Number Theory demos that moved to a new lesson or were merged into another demo.
      { source: '/embed/number-theory--divisibility--prime-factorization-animator', destination: '/embed/number-theory--unique-factorisation--split-it-your-way', permanent: true },
      { source: '/embed/number-theory--modular-arithmetic--chinese-remainder-demo', destination: '/embed/number-theory--chinese-remainders--chinese-remainder-demo', permanent: true },
      { source: '/embed/number-theory--modular-arithmetic--modular-exponentiation-demo', destination: '/embed/number-theory--powers-and-primitive-roots--modular-exponentiation-demo', permanent: true },
      { source: '/embed/number-theory--multiplicative--fermat-little-theorem-verifier', destination: '/embed/number-theory--powers-and-primitive-roots--fermat-little-theorem-verifier', permanent: true },
      { source: '/embed/number-theory--prime-distribution--prime-spiral-visualizer', destination: '/embed/number-theory--divisibility--ulam-spiral-explorer', permanent: true },
      { source: '/embed/number-theory--quadratic-residues--gaussian-integer-plotter', destination: '/embed/number-theory--gaussian-integers--gaussian-integer-plotter', permanent: true },
      { source: '/embed/number-theory--quadratic-residues--legendre-symbol-calculator', destination: '/embed/number-theory--quadratic-residues--quadratic-reciprocity-visualizer', permanent: true },
      { source: '/embed/number-theory--continued-fractions--convergent-approximation-plot', destination: '/embed/number-theory--continued-fractions--continued-fraction-builder', permanent: true },
      { source: '/embed/number-theory--continued-fractions--ford-circles-visualization', destination: '/embed/diophantine-approximation--farey-and-ford-circles--ford-circles', permanent: true },
      // Machine Learning's Bayesian inference lesson was folded into its generalisation lesson.
      { source: '/machine-learning/bayesian-inference', destination: '/machine-learning/overfitting-and-generalisation', permanent: true },
    ];
  },
};

export default nextConfig;
