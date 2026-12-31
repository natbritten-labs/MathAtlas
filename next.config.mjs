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

  // Lesson share cards are drawn on request, so their fonts must ship with the route.
  outputFileTracingIncludes: {
    '/og/**': ['./lib/share/fonts/*'],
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
      // Demos that Mathematical Logic replaced when it was rebuilt.
      { source: '/embed/logic--logic-in-practice--sat-solver-demo', destination: '/embed/logic--sat-solvers--fight-the-solver', permanent: true },
      { source: '/embed/logic--logic-in-practice--logic-circuit-builder-demo', destination: '/embed/logic--logic-in-practice--two-adders', permanent: true },
      { source: '/embed/logic--normal-forms--logic-gate-demo', destination: '/embed/logic--logic-in-practice--two-adders', permanent: true },
      { source: '/embed/logic--predicate-logic--quantifier-playground-demo', destination: '/embed/logic--predicate-logic--sky-sentences', permanent: true },
      { source: '/embed/logic--predicate-logic--prenex-normal-form-demo', destination: '/embed/logic--predicate-logic--order-of-quantifiers', permanent: true },
      { source: '/embed/logic--natural-deduction--proof-rule-cards-demo', destination: '/embed/logic--natural-deduction--proof-tree-builder-demo', permanent: true },
      { source: '/embed/logic--soundness-completeness--syntax-semantics-demo', destination: '/embed/logic--soundness-completeness--completeness-explorer-demo', permanent: true },
      // Real Analysis demos that moved or were replaced when the module was rebuilt.
      ...[
        ['continuity--discontinuity-gallery', 'continuity--epsilon-delta-demo'],
        ['continuity--extreme-value-theorem', 'compactness-on-the-line--extreme-value-theorem'],
        ['differentiation--rolles-theorem', 'differentiation--mean-value-theorem'],
        ['differentiation--taylor-polynomials', 'power-series-and-smooth-functions--taylor-polynomials'],
        ['foundations--archimedean-property-demo', 'foundations--density-demo'],
        ['function-sequences--interchange-limits-demo', 'when-limits-swap--interchange-limits'],
        ['function-sequences--limit-preservation-demo', 'function-sequences--convergence-landscape'],
        ['function-sequences--weierstrass-m-test-demo', 'function-sequences--uniform-convergence-demo'],
        ['integration--improper-integrals', 'when-limits-swap--runaway-mass'],
        ['integration--riemann-sums-demo', 'integration--upper-lower-sums'],
        ['sequences--bolzano-weierstrass-demo', 'limsup-and-subsequences--bolzano-weierstrass-demo'],
        ['sequences--divergent-sequence-gallery', 'sequences--convergent-sequence-explorer'],
        ['series--conditional-convergence-demo', 'rearranging-infinity--rearrangement-machine'],
        ['series--partial-sums-visualizer', 'series--geometric-series-explorer'],
      ].map(([from, to]) => ({ source: `/embed/real-analysis--${from}`, destination: `/embed/real-analysis--${to}`, permanent: true })),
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
      // Algebraic Topology demos that were replaced when the module was rebuilt.
      ...[
        ['applications--persistent-homology-pipeline', 'flooding-a-landscape--flood-demo'],
        ['applications--topological-feature-detector', 'arithmetic-that-sees-holes--hole-finder-demo'],
        ['applications--algebraic-topology-timeline', 'homotopy-groups-of-spheres--stable-stems-demo'],
        ['building-spaces--simplicial-complex-builder', 'building-spaces--scaffold-demo'],
        ['building-spaces--cw-complex-attacher', 'building-spaces--attach-disc-demo'],
        ['building-spaces--euler-characteristic-explorer', 'arithmetic-that-sees-holes--near-sighted-counters-demo'],
        ['chain-complexes--boundary-operator-visualizer', 'chain-complexes--paint-boundary-demo'],
        ['chain-complexes--chain-complex-diagram', 'chain-complexes--leak-demo'],
        ['chain-complexes--matrix-reduction-stepper', 'chain-complexes--smith-reduce-demo'],
        ['cohomology--cohomology-dual-visualizer', 'cohomology--colour-wheel-demo'],
        ['cohomology--cup-product-visualizer', 'products-and-duality--cup-on-triangles-demo'],
        ['cohomology--cohomology-ring-explorer', 'products-and-duality--same-holes-demo'],
        ['covering-spaces--covering-space-unwrapper', 'covering-spaces--wire-sheets-demo'],
        ['covering-spaces--path-lifting-visualizer', 'the-universal-cover--lift-torus-loop-demo'],
        ['covering-spaces--galois-correspondence-tree', 'covering-spaces--cover-atlas-demo'],
        ['higher-homotopy--higher-homotopy-visualizer', 'higher-homotopy--swap-blocks-demo'],
        ['higher-homotopy--fibration-sequence-explorer', 'higher-homotopy--sweep-sphere-demo'],
        ['higher-homotopy--homotopy-vs-homology-comparer', 'higher-homotopy--hopf-hand-demo'],
        ['homology--cycle-vs-boundary-explorer', 'homology--see-the-filling-demo'],
        ['homology--homology-gallery', 'homology--space-calculator-demo'],
        ['homology--mayer-vietoris-calculator', 'cut-and-compute--saw-demo'],
      ].map(([from, to]) => ({ source: `/embed/algebraic-topology--${from}`, destination: `/embed/algebraic-topology--${to}`, permanent: true })),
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
      // Differential Equations demos that were replaced when the module was rebuilt.
      ...[
        ['applications--rlc-circuit-demo', 'diff-equations--kicks-and-responses--tap-and-draw-demo'],
        ['applications--double-pendulum-demo', 'chaos--the-double-pendulum--million-pendulums-demo'],
        ['bifurcations--saddle-node-bifurcation-demo', 'diff-equations--bifurcations--paint-the-rests-demo'],
        ['bifurcations--pitchfork-bifurcation-demo', 'diff-equations--bifurcations--cusp-demo'],
        ['first-order--direction-field-demo', 'diff-equations--the-law-of-change--type-any-law-demo'],
        ['first-order--exponential-growth-demo', 'diff-equations--growth-and-limits--fit-growth-demo'],
        ['lorenz--lorenz-attractor-demo', 'diff-equations--lorenz--convection-demo'],
        ['lorenz--sensitive-dependence-demo', 'diff-equations--lorenz--which-way-demo'],
        ['lorenz--logistic-map-demo', 'fractals--bifurcation--bifurcation-diagram'],
        ['nonlinear--pendulum-phase-demo', 'waves-and-optics--oscillations--pendulum-portrait-demo'],
        ['numerical--euler-method-demo', 'diff-equations--numerical--method-comparison-demo'],
        ['phase-portraits--nullcline-demo', 'diff-equations--phase-portraits--phase-portrait-demo'],
        ['phase-portraits--linear-system-classifier', 'diff-equations--linear-systems--fold-the-plane-demo'],
        ['second-order--damping-comparison-demo', 'diff-equations--second-order--spring-mass-demo'],
        ['second-order--resonance-demo', 'diff-equations--pushing-back--bring-it-down-demo'],
        ['stability--stability-explorer-demo', 'diff-equations--stability--linearization-demo'],
      ].map(([from, to]) => ({ source: `/embed/diff-equations--${from}`, destination: `/embed/${to}`, permanent: true })),
      // Galois Theory demos that were replaced when the module was rebuilt.
      ...[
        ['quest-for-formulas--root-finder-timeline', 'quest-for-formulas--four-thousand-years'],
        ['quest-for-formulas--cubic-solver-stepper', 'quest-for-formulas--cube-pieces'],
        ['quest-for-formulas--quartic-resolvent-demo', 'solving-the-cubic-and-quartic--pair-the-roots'],
        ['fields-and-extensions--field-arithmetic-playground', 'fields-and-extensions--field-calculator'],
        ['fields-and-extensions--extension-tower-builder', 'towers-of-fields--tower-builder'],
        ['fields-and-extensions--minimal-polynomial-finder', 'fields-and-extensions--shadows-of-a-number'],
        ['splitting-fields--root-splitting-animator', 'splitting-fields--split-it-up'],
        ['splitting-fields--normal-extension-visualizer', 'splitting-fields--three-copies'],
        ['splitting-fields--splitting-field-computer', 'splitting-fields--split-it-up'],
        ['galois-group--automorphism-animator', 'galois-group--moving-field'],
        ['galois-group--cayley-table-builder', 'galois-group--group-table'],
        ['galois-group--permutation-group-demo', 'galois-group--respect-the-rules'],
        ['fundamental-theorem--dual-lattice-explorer', 'fundamental-theorem--two-lattices'],
        ['fundamental-theorem--fixed-field-calculator', 'fundamental-theorem--fixed-by-average'],
        ['fundamental-theorem--normal-subgroup-detector', 'fundamental-theorem--moved-fields'],
        ['solvability--radical-tower-animator', 'solvability--peel-the-quartic'],
        ['solvability--derived-series-visualizer', 'no-formula-for-the-quintic--nest-the-loops'],
        ['solvability--composition-series-compare', 'solvability--peel-the-quartic'],
        ['constructions-and-cyclotomy--ruler-compass-simulator', 'the-seventeen-gon--draw-seventeen'],
        ['constructions-and-cyclotomy--cyclotomic-root-visualizer', 'constructions-and-cyclotomy--turn-the-star'],
        ['constructions-and-cyclotomy--constructible-polygon-demo', 'constructions-and-cyclotomy--polygon-verdict'],
        ['frontiers--inverse-galois-explorer', 'frontiers--inverse-catalogue'],
        ['frontiers--p-adic-number-visualizer', 'frontiers--twist-the-tower'],
        ['frontiers--absolute-galois-preview', 'frontiers--twist-the-tower'],
      ].map(([from, to]) => ({ source: `/embed/galois-theory--${from}`, destination: `/embed/galois-theory--${to}`, permanent: true })),
      // Machine Learning's Bayesian inference lesson was folded into its generalisation lesson.
      { source: '/machine-learning/bayesian-inference', destination: '/machine-learning/overfitting-and-generalisation', permanent: true },
      // Relativity's black hole lesson is now the Black Holes module; its other demos moved between lessons.
      { source: '/relativity/black-holes', destination: '/black-holes', permanent: true },
      { source: '/embed/relativity--speed-of-light--spacetime-interval-calc', destination: '/embed/relativity--spacetime-diagrams--light-cone-explorer', permanent: true },
      { source: '/embed/relativity--speed-of-light--muon-decay-demo', destination: '/embed/relativity--tests-of-relativity--muon-decay-demo', permanent: true },
      { source: '/embed/relativity--lorentz--lorentz-factor-explorer', destination: '/embed/relativity--speed-of-light--light-clock-demo', permanent: true },
      { source: '/embed/relativity--spacetime-diagrams--twin-paradox-simulator', destination: '/embed/relativity--time-and-the-twins--twin-paradox-simulator', permanent: true },
      { source: '/embed/relativity--equivalence-principle--gravitational-redshift', destination: '/embed/relativity--equivalence-principle--pound-rebka-experiment', permanent: true },
      { source: '/embed/relativity--curved-spacetime--spacetime-curvature-mesh', destination: '/embed/relativity--curved-spacetime--time-curvature-demo', permanent: true },
      { source: '/embed/relativity--curved-spacetime--riemann-curvature-demo', destination: '/embed/relativity--curved-spacetime--parallel-transport-curved', permanent: true },
      { source: '/embed/relativity--curved-spacetime--embedding-diagram', destination: '/embed/relativity--einstein-equations--grav-time-dilation-map', permanent: true },
      { source: '/embed/relativity--geodesics--effective-potential-diagram', destination: '/embed/relativity--geodesics--schwarzschild-orbit-sim', permanent: true },
      { source: '/embed/relativity--geodesics--geodesic-types', destination: '/embed/relativity--geodesics--geodesic-equation-stepper', permanent: true },
      { source: '/embed/relativity--einstein-equations--gps-relativity-correction', destination: '/embed/relativity--tests-of-relativity--gps-demo', permanent: true },
      { source: '/embed/relativity--einstein-equations--shapiro-time-delay', destination: '/embed/relativity--tests-of-relativity--shapiro-time-delay', permanent: true },
      { source: '/embed/relativity--cosmology--cosmic-redshift', destination: '/embed/relativity--cosmology--observable-universe', permanent: true },
      { source: '/embed/relativity--cosmology--universe-geometry', destination: '/embed/relativity--cosmology--friedmann-explorer', permanent: true },
      { source: '/embed/relativity--black-holes--gravitational-lensing-shader', destination: '/embed/black-holes--the-view-up-close--view-demo', permanent: true },
      { source: '/embed/relativity--black-holes--event-horizon-visualizer', destination: '/embed/black-holes--what-is-a-black-hole--horizon-size-demo', permanent: true },
      { source: '/embed/relativity--black-holes--penrose-diagram-bh', destination: '/embed/black-holes--inside-the-horizon--kruskal-demo', permanent: true },
      { source: '/embed/relativity--black-holes--kerr-ergosphere', destination: '/embed/black-holes--spinning-black-holes--spin-radii-demo', permanent: true },
      { source: '/embed/relativity--black-holes--hawking-radiation-demo', destination: '/embed/black-holes--hawking-radiation--temperature-demo', permanent: true },
    ];
  },
};

export default nextConfig;
