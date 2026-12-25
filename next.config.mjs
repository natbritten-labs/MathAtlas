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
      // Combinatorics demos that were replaced when the module was rebuilt.
      { source: '/embed/combinatorics--catalan-numbers--dyck-path-demo', destination: '/embed/combinatorics--catalan-numbers--bijection-stage', permanent: true },
      { source: '/embed/combinatorics--catalan-numbers--polygon-triangulation-demo', destination: '/embed/combinatorics--catalan-numbers--bijection-stage', permanent: true },
      { source: '/embed/combinatorics--catalan-numbers--balanced-parentheses-demo', destination: '/embed/combinatorics--catalan-numbers--bijection-stage', permanent: true },
      { source: '/embed/combinatorics--combinations--subset-selector-demo', destination: '/embed/combinatorics--combinations--city-routes', permanent: true },
      { source: '/embed/combinatorics--counting-principles--product-sum-rule-demo', destination: '/embed/combinatorics--counting-principles--choice-tree', permanent: true },
      { source: '/embed/combinatorics--counting-principles--pigeonhole-demo', destination: '/embed/combinatorics--pigeonhole-and-extremes--distinct-sums', permanent: true },
      { source: '/embed/combinatorics--generating-functions--polynomial-multiplier-demo', destination: '/embed/combinatorics--generating-functions--dice-polynomials', permanent: true },
      { source: '/embed/combinatorics--generating-functions--fibonacci-gf-demo', destination: '/embed/combinatorics--recurrences-and-growth--recurrence-roots', permanent: true },
      { source: '/embed/combinatorics--identities--vandermonde-demo', destination: '/embed/combinatorics--identities--cut-the-grid', permanent: true },
      { source: '/embed/combinatorics--identities--hockey-stick-demo', destination: '/embed/combinatorics--identities--cut-the-grid', permanent: true },
      { source: '/embed/combinatorics--inclusion-exclusion--derangements-ie-demo', destination: '/embed/combinatorics--inclusion-exclusion--forbidden-squares', permanent: true },
      { source: '/embed/combinatorics--partitions--conjugate-partition-demo', destination: '/embed/combinatorics--partitions--ferrers-diagram-demo', permanent: true },
      { source: '/embed/combinatorics--partitions--young-tableaux-demo', destination: '/embed/combinatorics--young-tableaux-and-growing-shapes--hook-lengths', permanent: true },
      { source: '/embed/combinatorics--permutations--permutation-animator-demo', destination: '/embed/combinatorics--permutations--cycle-decomposition-demo', permanent: true },
      { source: '/embed/combinatorics--permutations--derangement-explorer-demo', destination: '/embed/combinatorics--inclusion-exclusion--forbidden-squares', permanent: true },
      // Machine Learning's Bayesian inference lesson was folded into its generalisation lesson.
      { source: '/machine-learning/bayesian-inference', destination: '/machine-learning/overfitting-and-generalisation', permanent: true },
    ];
  },
};

export default nextConfig;
