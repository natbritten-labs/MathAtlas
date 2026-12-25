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
      // Graph Theory demos that were replaced when the module was rebuilt.
      ...[
        ['foundations--graph-terminology-explorer', 'foundations--interactive-graph-builder'],
        ['foundations--directed-vs-undirected', 'foundations--interactive-graph-builder'],
        ['properties--handshaking-lemma', 'properties--degree-calculator'],
        ['properties--special-graph-types', 'properties--degree-calculator'],
        ['trees--tree-properties-explorer', 'trees--spanning-tree-finder'],
        ['trees--tree-traversal-demo', 'trees--prufer-code'],
        ['trees--binary-tree-explorer', 'trees--prufer-code'],
        ['paths-cycles--hamiltonian-path-explorer', 'tours--hamiltonian-path-explorer'],
        ['coloring--map-coloring-demo', 'coloring--chromatic-number-explorer'],
        ['coloring--coloring-applications', 'coloring--sudoku-graph'],
        ['planar--faces-explorer', 'planar--euler-formula-demo'],
        ['flow--flow-network-basics', 'flow--ford-fulkerson-demo'],
        ['flow--max-flow-min-cut-demo', 'flow--ford-fulkerson-demo'],
        ['flow--flow-applications', 'flow--out-of-the-race'],
        ['spectral--graph-matrices-explorer', 'spectral--drawn-by-vibrations'],
        ['spectral--eigenvalue-properties', 'spectral--hear-the-graph'],
        ['spectral--spectral-clustering', 'expanders-and-random-walks--find-the-bottleneck'],
        ['random-networks--erdos-renyi-generator', 'random-graphs--one-edge-at-a-time'],
        ['random-networks--network-properties', 'real-networks--close-the-airports'],
      ].map(([from, to]) => ({ source: `/embed/graph-theory--${from}`, destination: `/embed/graph-theory--${to}`, permanent: true })),
      // Machine Learning's Bayesian inference lesson was folded into its generalisation lesson.
      { source: '/machine-learning/bayesian-inference', destination: '/machine-learning/overfitting-and-generalisation', permanent: true },
    ];
  },
};

export default nextConfig;
