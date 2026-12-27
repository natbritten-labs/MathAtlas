import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { GROUP_THEORY_PAGES } from './group-theory-config';
import { GALOIS_THEORY_PAGES } from './galois-theory-config';
import { COMPLEX_ANALYSIS_PAGES } from './complex-analysis-config';
import { TOPOLOGY_PAGES } from './topology-config';
import { GRAPH_THEORY_PAGES } from './graph-theory-config';
import { PROOF_TECHNIQUES_PAGES } from './proof-techniques-config';
import { LINEAR_ALGEBRA_PAGES } from './linear-algebra-config';
import { REAL_ANALYSIS_PAGES } from './real-analysis-config';
import { NUMBER_THEORY_PAGES } from './number-theory-config';
import { ALGORITHMS_PAGES } from './algorithms-config';
import { DATA_STRUCTURES_PAGES } from './data-structures-config';
import { DIFFERENTIAL_GEOMETRY_PAGES } from './differential-geometry-config';
import { FOURIER_PAGES } from './fourier-config';
import { FRACTALS_PAGES } from './fractals-config';
import { QUANTUM_PAGES } from './quantum-config';
import { FLUIDS_PAGES } from './fluids-config';
import { RELATIVITY_PAGES } from './relativity-config';
import { STRING_THEORY_PAGES } from './string-theory-config';
import { APERIODIC_PAGES } from './aperiodic-config';
import { RANDOM_MATRIX_PAGES } from './random-matrix-config';
import { RAMSEY_THEORY_PAGES } from './ramsey-theory-config';
import { SPHERE_PACKING_PAGES } from './sphere-packing-config';
import { HYPERBOLIC_GEOMETRY_PAGES } from './hyperbolic-geometry-config';
import { LIE_GROUPS_PAGES } from './lie-groups-config';
import { PARTICLE_PHYSICS_PAGES } from './particle-physics-config';
import { CATEGORY_THEORY_PAGES } from './category-theory-config';
import { TDA_PAGES } from './tda-config';
import { DIFF_EQUATIONS_PAGES } from './diff-equations-config';
import { PROBABILITY_PAGES } from './probability-config';
import { REPRESENTATION_THEORY_PAGES } from './representation-theory-config';
import { SYMMETRY_PAGES } from './symmetry-config';
import { SET_THEORY_PAGES } from './set-theory-config';
import { P_ADIC_NUMBERS_PAGES } from './p-adic-numbers-config';
import { MODEL_THEORY_PAGES } from './model-theory-config';
import { GEOMETRIC_FLOWS_PAGES } from './geometric-flows-config';
import { ALGEBRAIC_TOPOLOGY_PAGES } from './algebraic-topology-config';
import { FOUR_COLOR_THEOREM_PAGES } from './four-color-theorem-config';
import { HOPF_FIBRATION_PAGES } from './hopf-fibration-config';
import { GAME_THEORY_PAGES } from './game-theory-config';
import { MEASURE_THEORY_PAGES } from './measure-theory-config';
import { FUNCTIONAL_ANALYSIS_PAGES } from './functional-analysis-config';
import { SIMPLE_GROUPS_PAGES } from './simple-groups-config';
import { COMBINATORICS_PAGES } from './combinatorics-config';
import { RINGS_AND_FIELDS_PAGES } from './rings-and-fields-config';
import { LOGIC_PAGES } from './logic-config';
import { OPTIMIZATION_PAGES } from './optimization-config';
import { ELECTROMAGNETISM_PAGES } from './electromagnetism-config';
import { MINIMAL_SURFACES_PAGES } from './minimal-surfaces-config';
import { ALGEBRAIC_GEOMETRY_PAGES } from './algebraic-geometry-config';
import { SCHEMES_PAGES } from './schemes-config';
import { MACHINE_LEARNING_PAGES } from './machine-learning-config';
import { INFORMATION_THEORY_PAGES } from './information-theory-config';
import { BEAUTIFUL_VARIETIES_PAGES } from './beautiful-varieties-config';
import { HOMOTOPY_TYPE_THEORY_PAGES } from './homotopy-type-theory-config';
import { LOOP_QUANTUM_GRAVITY_PAGES } from './loop-quantum-gravity-config';
import { FRONTIER_GEOMETRY_PAGES } from './frontier-geometry-config';
import { BILLIARDS_PAGES } from './billiards-config';
import { DIFFERENTIAL_CALCULUS_PAGES } from './differential-calculus-config';
import { INTEGRAL_CALCULUS_PAGES } from './integral-calculus-config';
import { VECTOR_CALCULUS_PAGES } from './vector-calculus-config';
import { COMPLEXITY_PAGES } from './computational-complexity-config';
import { RL_PAGES } from './reinforcement-learning-config';
import { LANGLANDS_PAGES } from './langlands-program-config';
import { STATISTICS_PAGES } from './statistics-config';
import { PNP_PAGES } from './p-versus-np-config';
import { QFT_PAGES } from './quantum-field-theory-config';
import { RIEMANN_PAGES } from './riemann-hypothesis-config';
import { MECHANICS_PAGES } from './classical-mechanics-config';
import { THERMO_PAGES } from './thermodynamics-config';
import { GEOMETRY_PAGES } from './geometry-config';
import { HODGE_PAGES } from './hodge-conjecture-config';
import { BSD_PAGES } from './birch-swinnerton-dyer-config';
import { NAVIER_STOKES_PAGES } from './navier-stokes-config';
import { CRYPTOGRAPHY_PAGES } from './cryptography-config';
import { POINCARE_PAGES } from './poincare-config';
import { SUPPLY_AND_DEMAND_PAGES } from './supply-and-demand-config';
import { CONSUMER_CHOICE_PAGES } from './consumer-choice-config';
import { FIRMS_AND_MARKETS_PAGES } from './firms-and-markets-config';
import { EMERGENT_ECONOMIES_PAGES } from './emergent-economies-config';
import { SOCIAL_CHOICE_PAGES } from './social-choice-config';
import { AUCTIONS_AND_MARKET_DESIGN_PAGES } from './auctions-and-market-design-config';
import { ECONOMIC_GEOGRAPHY_PAGES } from './economic-geography-config';
import { ECONOMIC_GROWTH_PAGES } from './economic-growth-config';
import { BUBBLES_AND_PANICS_PAGES } from './bubbles-and-panics-config';
import { LEMONS_AND_SIGNALS_PAGES } from './lemons-and-signals-config';
import { CYCLES_AND_CHAOS_PAGES } from './cycles-and-chaos-config';
import { FINANCE_PAGES } from './finance-config';
import { MACROECONOMICS_PAGES } from './macroeconomics-config';
import { ABC_PAGES } from './abc-conjecture-config';
import { FERMAT_PAGES } from './fermats-last-theorem-config';
import { TWIN_PRIMES_PAGES } from './twin-primes-config';
import { GOLDBACH_CONJECTURE_PAGES } from './goldbach-conjecture-config';
import { COLORING_THE_PLANE_PAGES } from './coloring-the-plane-config';
import { PROOF_ASSISTANTS_PAGES } from './proof-assistants-config';
import { CELLULAR_AUTOMATA_PAGES } from './cellular-automata-config';
import { DIOPHANTINE_PAGES } from './diophantine-approximation-config';
import { SKOLEM_PAGES } from './skolem-problem-config';
import { SCHANUEL_PAGES } from './schanuels-conjecture-config';
import { KNOT_THEORY_PAGES } from './knot-theory-config';
import { YANG_MILLS_PAGES } from './yang-mills-config';
import { KAKEYA_CONJECTURE_PAGES } from './kakeya-conjecture-config';
import { COLLATZ_CONJECTURE_PAGES } from './collatz-conjecture-config';
import { FUNCTIONS_PAGES } from './functions-config';
import { THEORY_OF_COMPUTATION_PAGES } from './theory-of-computation-config';
import { ERROR_CORRECTING_CODES_PAGES } from './error-correcting-codes-config';
import { FAST_MULTIPLICATION_PAGES } from './fast-multiplication-config';
import { HOW_LANGUAGE_MODELS_WORK_PAGES } from './how-language-models-work-config';
import { HOW_COMPUTERS_WORK_PAGES } from './how-computers-work-config';
import { WAVES_AND_OPTICS_PAGES } from './waves-and-optics-config';
import { BLACK_HOLES_PAGES } from './black-holes-config';
import { COSMOLOGY_PAGES } from './cosmology-config';
import { CHAOS_PAGES } from './chaos-config';
import { NUMBER_SYSTEMS_PAGES } from './number-systems-config';
import { CONVEXITY_AND_POLYTOPES_PAGES } from './convexity-and-polytopes-config';
import { PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES } from './partial-differential-equations-config';
import { QUANTUM_MECHANICS_PAGES } from './quantum-mechanics-config';

/**
 * The math module registry: the single source of truth for which modules
 * exist and what they contain. The homepage, sitemap, atlas graph, search
 * index, overview-page counts and feature flags are all derived from it, and
 * __tests__/registry/ fails if a route, narration or graph node drifts.
 *
 * Each module lives at /<id>, its lessons at /<id>/<slug> (listed in order in
 * lib/<id>-config.ts), its narrations in narrations/<id>/<slug>.txt, and its
 * icon in MODULE_ICONS (components/shared/ModuleIcons.tsx). The array order
 * is the homepage order.
 */

interface ModuleLesson {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export interface MathModule {
  id: string;
  /** Homepage card title; may contain soft hyphens (­) to control wrapping. */
  title: string;
  /** One line, shown as the homepage card tooltip. */
  description: string;
  /** A paragraph indexed by search. */
  longDescription: string;
  /** The colour the module's pages render in. */
  accentColor: AccentColor;
  /** Highlights indexed by search. */
  features: readonly string[];
  pages: readonly ModuleLesson[];
}

export const MATH_MODULES = [
  {
    id: 'group-theory',
    title: 'Group Theory',
    description: 'Turning solids, shuffled cards, cube puzzles and the zoo of finite groups',
    longDescription:
      'Take hold of a solid and find every way it fits its own outline, then see what is left when the solid is put away. Turn groups into diagrams you can pull about, drag cosets together until a quotient appears, solve a scrambled cube puzzle, write rules and see which group they force, and build every group of any order up to sixty-three.',
    accentColor: 'teal',
    features: [
      'Cayley diagrams in space, finite and infinite, with moves you choose',
      'A cube puzzle to turn, with a solver and an exact count of its positions',
      'Quotients made by dragging the cosets of a table together',
      'Coset enumeration, step by step, from rules you type',
      'Every group of each order up to sixty-three, built in the page',
    ],
    pages: GROUP_THEORY_PAGES,
  },
  {
    id: 'galois-theory',
    title: 'Galois Theory',
    description: 'The hidden symmetry of equations, and why the quintic has no formula',
    longDescription:
      'Lead a coefficient round a loop and watch the solutions of an equation trade places. Type an equation and get its group with a proof, touch a subgroup and see its field light up, invent a formula for the quintic and catch it out, then solve the quintic after all with an icosahedron.',
    accentColor: 'purple',
    features: [
      'Loops, braids and Arnold’s game against every root formula',
      'The Galois group of any equation up to degree five, with a proof',
      'Subgroups and fields side by side, answering each other',
      'The 17-gon drawn and explained, and the 7-gon folded',
      'Trees that grow into polynomials, and an icosahedron that solves quintics',
    ],
    pages: GALOIS_THEORY_PAGES,
  },
  {
    id: 'complex-analysis',
    title: 'Complex Analysis',
    description: 'Calculus with numbers that turn: phase portraits, contour integrals, residues and conformal maps',
    longDescription:
      'Type any complex function and read it in colour, with its zeros and poles found as you watch. Walk round branch points, integrate along loops you draw and check the residue theorem on them, rebuild a function from its values on a circle, map a shape you draw to the disc, turn a cylinder into a wing, test a feedback loop, and carry a function past the edge of its power series.',
    accentColor: 'orange',
    features: [
      'Phase portraits of any formula you type, with zeros and poles found live',
      'Contour integrals and residues for loops you draw, compared as numbers',
      'A numerical Riemann map for any shape you draw',
      'Wings, capacitors and feedback loops worked out with the same functions',
    ],
    pages: COMPLEX_ANALYSIS_PAGES,
  },
  {
    id: 'topology',
    title: 'Topology',
    description: 'Shapes up to continuous deformation \u2014 open sets, continuity, metrics, connectedness, compactness, gluing and the classification of surfaces, manifolds, homotopy and the fundamental group, winding numbers, the Jordan curve theorem, fixed points and strange spaces',
    longDescription:
      'Build a topology on a few points by clicking and watch the axioms checked live, enumerate all 355 topologies on four points, compute closures and boundaries, test continuity as preimages of open sets, draw the balls of eight metrics from taxicab to p-adic, count the components of a region you paint, thin open covers to finite subcovers, '
      + 'glue polygons by words into tori, Klein bottles and projective planes and reduce them to normal form, check which shapes are manifolds and map a robot arm\u2019s configurations onto a torus, reduce loop words in the fundamental group, watch a polynomial wind round zero, '
      + 'test inside and outside a curve you draw, find fixed points with Brouwer, Sperner and Borsuk\u2013Ulam, build Cantor sets and space-filling curves, and read a dated board of open problems.',
    accentColor: 'purple',
    features: [
      'Every topology on up to four points enumerated and checked against OEIS A000798, with closure, interior and boundary computed live',
      'Continuity tested as preimages of open sets, eight metrics with their balls, and connected components found by flood fill',
      'Polygons glued by words, with Euler characteristic, orientability and the cut-and-paste normal form computed step by step',
      'Fundamental groups with words reduced live, exact winding numbers, and the fundamental theorem of algebra by degree',
      'Brouwer, Sperner, hairy ball and Borsuk\u2013Ulam computed on the reader\u2019s own input, with history from Euler and Listing to Brouwer and Alexander',
    ],
    pages: TOPOLOGY_PAGES,
  },
  {
    id: 'graph-theory',
    title: 'Graph Theory',
    description: 'Dots and lines, and what follows from them: tours, maps, networks, chance and the ways things spread',
    longDescription:
      'Begin with dots and lines and see how far connections alone will take you. Drag a tangled graph apart or be shown why it can’t be done, draw on a torus, race a computer round a tour, '
      + 'hear the notes of a graph, watch a giant form among a hundred thousand vertices, and close the bridges of Venice to see where the walks go.',
    accentColor: 'teal',
    features: [
      'Planarity decided exactly, with a Kuratowski subgraph as the reason, circle packings, and drawings on the torus',
      'Flows, matchings and tours solved with a certificate: a cut, a group that is too small, a lower bound',
      'Exact colourings, minors, cops and robbers, tree decompositions, and symmetries counted without a miss',
      'Spectra you can hear, exact resistances, mixing walks, expanders, and random graphs with a hundred thousand vertices',
      'Real networks under open licences: airports, the nerve cells of a worm, and the streets and bridges of Venice',
    ],
    pages: GRAPH_THEORY_PAGES,
  },
  {
    id: 'economic-geography',
    title: 'Economic Geography',
    description: 'Why farms form rings, towns form hexagons, and industry crowds into a few places — von Thünen’s rings, Hotelling’s beach, Christaller’s hexagons, core and periphery, Zipf’s law and the gravity of trade',
    longDescription:
      'Why is anything where it is? Watch rings of crops form around a market town, ice cream sellers crowd the middle of a beach, '
      + 'market towns tile the plain in hexagons, industry pile into one region as transport gets cheaper, '
      + 'city sizes fall on a power law, and trade between countries follow a law like gravity.',
    accentColor: 'teal',
    features: [
      'Von Thünen’s rings of land use around a market town',
      'Hotelling’s ice cream sellers bunching on a beach',
      'Christaller’s hexagonal market areas and their hierarchy',
      'Core and periphery: industry gathering as transport costs fall',
      'Zipf’s law in real city sizes, and growth that produces it',
      'The gravity model fitted to trade between countries',
    ],
    pages: ECONOMIC_GEOGRAPHY_PAGES,
  },
  {
    id: 'economic-growth',
    title: 'Economic Growth',
    description: 'Why some countries are rich and others poor, and why the whole world was poor until about 1800 — the hockey stick, Malthus, Solow, convergence, ideas, institutions and the future of growth, on real long-run data',
    longDescription:
      'Two thousand years of income per person, almost flat until 1800 and then a hockey stick. Run the Malthusian trap and the Solow model live, '
      + 'test convergence on the Penn World Table with regressions you can condition, split a country’s growth into capital, schooling and productivity, '
      + 'simulate Romer’s ideas and Jones’s semi-endogenous growth, re-run Acemoglu, Johnson and Robinson with Albouy’s critique, '
      + 'and weigh Gordon’s slowdown against the case for AI-driven growth.',
    accentColor: 'emerald',
    features: [
      'Income per person over two thousand years, from the Maddison Project',
      'The Malthusian trap and the Black Death, simulated and compared with England',
      'A live Solow phase diagram, and the model tested on real countries',
      'Convergence regressions on the Penn World Table that you can condition',
      'Growth accounting for any country, and development accounting across them',
      'Romer, Jones, and Aghion–Howitt creative destruction, simulated',
      'The settler-mortality instrument with Albouy’s critique switched on and off',
      'Demographic transition, miracles, collapses, and the future of growth',
    ],
    pages: ECONOMIC_GROWTH_PAGES,
  },
  {
    id: 'proof-techniques',
    title: 'Proof Techniques',
    description: 'How to prove things, practised by hand on problems you work',
    longDescription:
      'Learn to write proofs, not only to recognise their names. Watch patterns that held for millions of cases break, negate statements with quantifiers, and work every technique by hand: direct proof, contrapositive, contradiction, cases, induction in its strong and structural forms, well-ordering and descent, pigeonhole, counting two ways, invariants, existence proofs and diagonal arguments. The computer checks each step you take, exposes the broken line in famous false proofs, and runs a small proof checker in your browser.',
    accentColor: 'teal',
    features: [
      'Conjectures tested live until they break, the Pólya conjecture included',
      'Proof builders whose every step the computer checks',
      'Descents, factorisations, tilings and Ramsey searches run on your own input',
      'Famous broken proofs stepped through to the faulty line',
      'A proof checker in the browser, and computer-assisted proofs dated and sourced',
    ],
    pages: PROOF_TECHNIQUES_PAGES,
  },
  {
    id: 'linear-algebra',
    title: 'Linear Algebra',
    description: 'Vectors, matrices and the geometry behind them',
    longDescription:
      'Linear algebra with every computation run live on your own numbers. Drag basis vectors and watch the grid transform, row-reduce systems in exact fractions, find the four fundamental subspaces, hunt eigenvectors, run Gram–Schmidt, fit real data by least squares, compress an image with the singular value decomposition, and rank the modules of this atlas with PageRank.',
    accentColor: 'indigo',
    features: [
      'Grids that warp as you drag the basis vectors, in 2D and 3D',
      'Gaussian elimination in exact fractions, step by step',
      'Least squares, the SVD and PCA on real data and images',
      'PageRank computed on the atlas itself',
    ],
    pages: LINEAR_ALGEBRA_PAGES,
  },
  {
    id: 'real-analysis',
    title: 'Real Analysis',
    description: 'Why calculus works, and the strange functions that show where it stops working \u2014 limits, continuity, series, integrals, monsters without a slope and curves that fill a square',
    longDescription:
      'Type a function and defend it in a duel of \u03b5 against \u03b4, where the opponent checks every point and not only a sample. Zoom a hundred powers of ten into a curve that has no slope anywhere, put one series in an order that adds up to any number you like, '
      + 'and ride a line that fills a square. Draw a curve and let polynomials chase it, or drop a map on the ground and find the one point that lies on itself.',
    accentColor: 'emerald',
    features: [
      'An \u03b5\u2013\u03b4 duel on functions you type, with certified answers',
      'A microscope that stays exact at any depth',
      'A machine that rearranges a series to reach your target',
      'Bernstein, Fourier and best approximation of a curve you draw',
      'Space-filling curves you travel along',
    ],
    pages: REAL_ANALYSIS_PAGES,
  },
  {
    id: 'number-theory',
    title: 'Number Theory',
    description: 'Whole numbers and their patterns — primes, unique factorisation, remainders, primitive roots, primality and factoring, perfect numbers, the prime number theorem, the zeta function, quadratic reciprocity, Gaussian integers, sums of squares, Pythagorean triples and Pell’s equation',
    longDescription:
      'Fly over forty million numbers on a spiral, tile rectangles to run Euclid’s algorithm, wind a thread round a doughnut to prove the Chinese remainder theorem and test numbers of sixty digits for primality. '
      + 'Follow aliquot walks, rebuild the primes from the zeros of the zeta function, deal cards to prove quadratic reciprocity, walk on Gaussian primes until a moat stops you, '
      + 'turn windmills into sums of two squares, climb the tree of Pythagorean triples and count the cattle of the Sun to the last of 206,545 digits.',
    accentColor: 'amber',
    features: [
      'Prime spirals and Gaussian primes to drag and zoom, sieved as you go',
      'Primality tests, factoring and prime certificates on numbers you type',
      'The zeta function in colour, and the primes rebuilt from its zeros',
      'Proofs you can handle: necklaces, windmills, lattice points and dealt cards',
      'Pell’s equation by the Indian cyclic method, and Archimedes’ cattle problem solved live',
    ],
    pages: NUMBER_THEORY_PAGES,
  },
  {
    id: 'algorithms',
    title: 'Algorithms',
    description: 'Correctness, speed, and the algorithms everyone uses',
    longDescription:
      'What is an algorithm, how do we know it is correct, and how do we measure how fast it is? Run every algorithm step by step on input you control, '
      + 'with its operations counted live and plotted against the predicted growth: searching and sorting, recurrences and the n log n lower bound, graph search, '
      + 'shortest paths, spanning trees, greedy choices, dynamic programming, string matching, the FFT and the travelling salesman.',
    accentColor: 'indigo',
    features: [
      'Big-O read off operation counts measured live',
      'Sorts stepped and counted on arrays you shape',
      'Dijkstra and A* on a terrain map you paint',
      'Dynamic programming tables that fill cell by cell',
      'Exact and heuristic tours for the travelling salesman',
    ],
    pages: ALGORITHMS_PAGES,
  },
  {
    id: 'data-structures',
    title: 'Data Structures',
    description: 'How to organise data so the operations you need are fast: arrays, lists, stacks, hash tables, balanced trees, heaps, tries, union–find and probabilistic sketches',
    longDescription:
      'Every structure is drawn live as you insert, delete and search, with its costs counted and plotted. Count the copies a growing array makes and prove the average is constant, chase pointers through scattered memory, '
      + 'watch hash table clusters grow with the load factor and break a weak hash on purpose, rotate AVL and red–black trees step by step, sift a heap drawn as tree and array, autocomplete Alice in Wonderland with a trie, '
      + 'count tree shapes with the Catalan numbers, merge sets with union–find, measure a Bloom filter against theory, and run one workload on six structures to choose between them.',
    accentColor: 'cyan',
    features: [
      'Every structure built live and checked against a reference on thousands of seeded operations',
      'AVL and red–black rotations and B-tree splits stepped one at a time',
      'Hash tables, heaps and union–find with every probe, comparison and pointer hop counted',
      'Tries, sketches and graphs run on the text of Alice in Wonderland',
      'A workload builder that measures six structures on the same operations',
    ],
    pages: DATA_STRUCTURES_PAGES,
  },
  {
    id: 'differential-geometry',
    title: 'Differential Geometry',
    description: 'Curvature, geodesics, and the shape of surfaces',
    longDescription:
      'Explore the geometry of curves and surfaces through stunning 3D visualizations. See curvature painted directly onto surfaces, trace geodesics as glowing particles, and discover how parallel transport reveals the intrinsic geometry of curved spaces.',
    accentColor: 'teal',
    features: [
      'Curvature-colored surface visualizations',
      'Animated geodesic particle tracing',
      'Parallel transport with holonomy visualization',
      'Iridescent minimal surface gallery',
      'Interactive Frenet-Serret frame explorer',
    ],
    pages: DIFFERENTIAL_GEOMETRY_PAGES,
  },
  {
    id: 'fourier',
    title: 'Fourier',
    description: 'Every signal as a sum of waves',
    longDescription:
      'Take sounds, drawings, images and heat apart into waves, with every idea computed live: Fourier coefficients integrated from waves you draw, the Gibbs overshoot, epicycles, the FFT run step by step and timed, aliasing, the uncertainty principle, convolution and filters, spectrograms of your voice, JPEG, the heat equation, drums and Chladni plates, and MRI.',
    accentColor: 'purple',
    features: [
      'Fourier series of waves you draw, with coefficients integrated live',
      'Epicycles that redraw any closed curve',
      'The FFT run butterfly by butterfly and raced against the naive transform',
      'Aliasing, sampling and the uncertainty principle you can hear and see',
      'Spectrograms, filters, JPEG, drum modes and MRI reconstruction',
    ],
    pages: FOURIER_PAGES,
  },
  {
    id: 'fractals',
    title: 'Fractals',
    description: 'Shapes with detail at every scale, the short rules that make them, and how to measure them \u2014 snowflakes, coastlines, ferns, the Mandelbrot set, chaos, the Lorenz attractor, the Game of Life and random growth',
    longDescription:
      'Everything is computed as you watch. Magnify the Mandelbrot set by more than a one with eighty zeros, walk dividers round real coastlines, drag the maps that make a fern, and rewrite the rule of a plant. '
      + 'Measure Feigenbaum\u2019s constant yourself, find out how long a forecast lasts, and see which famous claims about fractals in nature hold up.',
    accentColor: 'teal',
    features: [
      'Deep zoom into the Mandelbrot set',
      'Dimension meter for coastlines and your own drawings',
      'Iterated function system studio',
      'Lorenz attractor and forecast horizon',
      'Game of Life pattern library',
    ],
    pages: FRACTALS_PAGES,
  },
  {
    id: 'chaos',
    title: 'Chaos',
    description: 'Exact rules, unpredictable futures, and what can still be known',
    longDescription:
      'If the rules are exact, why can nobody say what the weather will be in a month? Let go of a million double pendulums, run fifty tomorrows at once, knead a picture until it is gone and get it back, zoom into the islands of order inside a chaotic sea, and ask whether the planets will stay where they are. Then put chaos to work: hold it still, hide a message in it, stir with it, and let a machine learn it from a recording. Every long run says when its digits have run out.',
    accentColor: 'fuchsia',
    features: [
      'A million pendulums at once: touch any point to see the one released there',
      'An ensemble forecast kept on track by weather stations that you place',
      'Recordings of a real double pendulum and a real chaotic circuit, and a year of real forecasts',
      'A chaotic orbit held still by nudges of the dial, live',
      'Jupiter clearing gaps in the asteroid belt while you watch, beside 62,758 real asteroids',
    ],
    pages: CHAOS_PAGES,
  },
  {
    id: 'quantum-mechanics',
    title: 'Quantum Mechanics',
    description: 'What an electron does between one look and the next, and how that builds atoms, colours, the periodic table and solids \u2014 waves, uncertainty, tunnelling, measurement, spin, hydrogen, bonds, bands and the classical world',
    longDescription:
      'Everything on screen is computed from the Schr\u00f6dinger equation as you watch. Paint walls and wells and send an electron through them, draw a well and find its energy levels, turn hydrogen\u2019s orbitals in your hand and slice them open. '
      + 'Solve every atom up to krypton and compare it with measurements, bind two protons with one electron, and line up wells until their levels become the bands of a solid. '
      + 'Real spectra, half-lives and ionisation energies sit beside the calculations.',
    accentColor: 'emerald',
    features: [
      'A live two-dimensional Schr\u00f6dinger solver you paint on, running on the graphics card where there is one',
      'Energy levels and time evolution for any potential you draw',
      'Exact hydrogen orbitals as clouds you can turn, slice and set in motion, with wavelengths checked against NIST',
      'Self-consistent atoms from hydrogen to krypton, compared with measured ionisation energies',
      'Alpha decay, molecular vibrations, tunnelling microscopes and neutron interferometers with real data',
      'Decoherence computed for small systems, and the interpretations described side by side',
    ],
    pages: QUANTUM_MECHANICS_PAGES,
  },
  {
    id: 'fluids',
    title: 'Fluid Dynamics',
    description: 'GPU-accelerated real-time fluid simulation',
    longDescription:
      'Explore the physics of flowing fluids through stunning GPU-accelerated simulations. Inject dye into a real-time Navier-Stokes solver, watch vortices form, build potential flows, and discover why turbulence remains one of the great unsolved problems in physics.',
    accentColor: 'blue',
    features: [
      'Vorticity and pressure visualization',
      'Potential flow superposition builder',
      'Joukowski airfoil conformal mapping',
      'Navier-Stokes term-by-term breakdown',
    ],
    pages: FLUIDS_PAGES,
  },
  {
    id: 'relativity',
    title: 'Relativity',
    description: 'Fly near light speed, bend starlight and find a gravitational wave',
    longDescription:
      'Fly down a street at nearly the speed of light, plan a journey that brings you home younger than your twin, and find the Z boson in real collisions. Then fall with Einstein into general relativity: bend a galaxy’s light with your own hands, set the clocks of the GPS satellites, pull the clearest gravitational wave on record out of its noise, and weigh the evidence that dark energy is changing.',
    accentColor: 'amber',
    features: [
      'A street and a night sky as they would look near light speed',
      'Gravitational lensing of a real Hubble picture, and the plates of the 1919 eclipse',
      'Mercury’s orbit, GPS clocks and radar echoes computed from the metric',
      'GW250114, dug out of real LIGO noise',
      'Universes fitted to real supernovae and galaxy maps',
    ],
    pages: RELATIVITY_PAGES,
  },
  {
    id: 'cosmology',
    title: 'Cosmology',
    description: 'How we know the history of the whole universe from one spot in it',
    longDescription:
      'Fly from the Moon to the oldest light there is, then work out how anyone can know what happened in between. Grow the cosmic web from faint ripples, cook the first nuclei, turn the microwave sky in your hands and change its ingredients, weigh galaxies, and set a random walk loose on real supernovae to find out what everything is made of. Where the experts disagree, you get both sides and their numbers.',
    accentColor: 'cyan',
    features: [
      'A gravity simulation that grows filaments and voids live, in two dimensions and three',
      'A microwave sky computed from its ingredients, beside Planck’s measurements',
      'The nuclear reactions of the first minutes, checked against measured abundances',
      'Universes that bang, bounce, crunch, rip or stand nearly still',
      'Rotation curves from SPARC, distances from DESI and 2,087 supernovae from Union3',
    ],
    pages: COSMOLOGY_PAGES,
  },
  {
    id: 'string-theory',
    title: 'String Theory',
    description: 'Vibrating strings, hidden dimensions, and the holographic universe',
    longDescription:
      'Journey from a single vibrating string to the eleven-dimensional M-theory web. Watch '
      + 'vibration modes become particles, curl six dimensions into Calabi–Yau shapes, end open '
      + 'strings on D-branes, and project a universe onto its boundary — all in real time.',
    accentColor: 'indigo',
    features: [
      'Real-time vibrating string mode explorer',
      'Interactive Calabi–Yau manifold cross-sections',
      'T-duality winding/momentum mode swapper',
      'D-brane stack with open string dynamics',
      'AdS/CFT holographic projection',
    ],
    pages: STRING_THEORY_PAGES,
  },
  {
    id: 'aperiodic',
    title: 'Aperiodic Tilings',
    description: 'One shape that tiles the plane and never repeats',
    longDescription:
      'For sixty years nobody knew whether a single tile could cover the plane without ever '
      + 'repeating. In 2022 a retired print technician found one by cutting shapes out of cardboard. '
      + 'Build tilings by substitution, force aperiodicity with edge rules, and grow the hat and the '
      + 'spectre from the paper\u2019s own substitution rules.',
    accentColor: 'amber',
    features: [
      'The hat, built from eight kites and verified exactly',
      'Substitution rules taken from the original paper',
      'Over a million tiles generated in under a second',
      'Penrose tilings and the golden ratio in the counts',
      'The spectre, which needs no mirror image',
    ],
    pages: APERIODIC_PAGES,
  },
  {
    id: 'random-matrix',
    title: 'Random Matrices',
    description: 'Noise in, structure out — and a coincidence nobody can explain',
    longDescription:
      'Fill a large matrix with random numbers and its eigenvalues form a semicircle and refuse '
      + 'to touch. Generate the matrices, compute the zeros of the Riemann zeta function, and watch '
      + 'two unrelated calculations produce the same spacing law — the agreement Freeman Dyson '
      + 'spotted over tea in 1972 and nobody has explained since.',
    accentColor: 'cyan',
    features: [
      'Eigenvalues converging to the Wigner semicircle',
      'Level repulsion against a Poisson control',
      'Tracy-Widom fluctuations at the spectrum edge',
      'Zeta zeros computed live from the Hardy Z function',
      'The Marchenko-Pastur noise floor behind PCA',
    ],
    pages: RANDOM_MATRIX_PAGES,
  },
  {
    id: 'ramsey-theory',
    title: 'Ramsey Theory',
    description: 'Complete disorder is impossible — order appears whether you want it or not',
    longDescription:
      'Six people at a party always contain three mutual friends or three mutual strangers. '
      + 'Try to two-colour six vertices and fail, split sixteen vertices three ways using an '
      + 'exceptional graph, colour the integers to dodge arithmetic patterns, and follow bounds '
      + 'that stood from 1935 until 2023.',
    accentColor: 'rose',
    features: [
      'The six-vertex colouring puzzle you cannot win',
      'All 32,768 colourings of K₆ checked exhaustively',
      'The Clebsch graph splitting K₁₆ three ways',
      'Random colourings and the probabilistic method',
      'Erdős Problem 183, answered in 2026',
    ],
    pages: RAMSEY_THEORY_PAGES,
  },
  {
    id: 'sphere-packing',
    title: 'Sphere Packing',
    description: 'Stacking oranges, kissing numbers, and the densest arrangements in every dimension',
    longDescription:
      'Kepler guessed in 1611 that grocers stack oranges optimally, and it took 400 years to prove. '
      + 'Pour thousands of spheres into a box, orbit the 240 roots of E₈, decode messages as nearest '
      + 'sphere centres, and watch two 2025–2026 breakthroughs move bounds that stood for decades.',
    accentColor: 'violet',
    features: [
      'Real-time sphere pour with collision physics',
      'E₈ root system rotating in eight dimensions',
      'Leech lattice built from the Golay code',
      'Interactive Cohn–Elkies magic function',
      'Klartag’s stochastically growing ellipsoid',
    ],
    pages: SPHERE_PACKING_PAGES,
  },
  {
    id: 'hyperbolic-geometry',
    title: 'Hyperbolic Geometry',
    description: 'Infinite tilings, geodesics, and non-Euclidean worlds',
    longDescription:
      'Explore the spectacular world of hyperbolic geometry through GPU-accelerated tessellations, '
      + 'interactive Mobius transformations, and real-time geodesic tracing. From Escher\'s Circle '
      + 'Limit to first-person flythroughs of hyperbolic 3-space.',
    accentColor: 'indigo',
    features: [
      'GPU-accelerated hyperbolic tilings',
      'Interactive Mobius transformation playground',
      'Escher Circle Limit pattern builder',
      'First-person hyperbolic 3-space flythrough',
      'Four-model simultaneous visualization',
    ],
    pages: HYPERBOLIC_GEOMETRY_PAGES,
  },
  {
    id: 'lie-groups',
    title: 'Lie Groups',
    description: 'Continuous symmetry, rotations, and root systems',
    longDescription:
      'Bridge the gap between algebra and geometry through continuous symmetry groups. '
      + 'Explore SO(3) rotations, the exponential map, quaternions, and the belt trick. '
      + 'Classify simple Lie algebras via root systems and Dynkin diagrams, and discover '
      + 'how gauge symmetries underpin the Standard Model of physics.',
    accentColor: 'rose',
    features: [
      'SO(3) rotation space flythrough',
      'SU(2) belt trick visualization',
      'Euler angles & gimbal lock demo',
      'Dynkin diagram builder with classification',
      'E₈ root system 240-root projection',
    ],
    pages: LIE_GROUPS_PAGES,
  },
  {
    id: 'particle-physics',
    title: 'Particle Physics',
    description: 'Explore quarks, leptons, forces, and the Higgs mechanism',
    longDescription:
      'Journey into the subatomic world through stunning GPU-accelerated visualizations. '
      + 'Explore all 17 fundamental particles in 3D, build Feynman diagrams, watch the Mexican hat '
      + 'potential break symmetry, trace color charge flux tubes, and hunt for the Higgs boson in '
      + 'simulated collider events.',
    accentColor: 'rose',
    features: [
      '3D particle gallery of all 17 fundamental particles',
      'Drag-and-drop Feynman diagram builder',
      '3D Mexican hat potential with rolling marble',
      'GPU-accelerated ATLAS/CMS detector display',
      'Interactive conservation law puzzles',
    ],
    pages: PARTICLE_PHYSICS_PAGES,
  },
  {
    id: 'category-theory',
    title: 'Category Theory',
    description: 'The mathematics of mathematics, made visual',
    longDescription:
      'Explore category theory — the "mathematics of mathematics" — through drag-and-drop category builders, '
      + 'animated morphism composition, side-by-side functor diagrams, and interactive universal property explorations. '
      + 'From objects and arrows to the Yoneda Lemma and monads.',
    accentColor: 'indigo',
    features: [
      'Drag-and-drop category builder canvas',
      'Animated morphism composition pipeline',
      'Side-by-side functor machine visualizer',
      'Interactive universal property explorations',
      'String diagram builder for monads',
    ],
    pages: CATEGORY_THEORY_PAGES,
  },
  {
    id: 'tda',
    title: 'Topological Data Analysis',
    description: 'Discover the shape of data with persistent homology',
    longDescription:
      'Apply algebraic topology to data science. Build simplicial complexes from point clouds, '
      + 'compute persistent homology step-by-step, and interpret barcodes and persistence diagrams. '
      + 'Features applications in protein binding site detection, single-cell genomics, and time series analysis.',
    accentColor: 'cyan',
    features: [
      'Interactive Vietoris-Rips complex builder',
      'Step-by-step persistent homology algorithm',
      'Real-time barcode and persistence diagram visualization',
      'Protein binding site cavity analysis',
      'Single-cell RNA topology explorer',
    ],
    pages: TDA_PAGES,
  },
  {
    id: 'diff-equations',
    title: 'Differential Equations',
    description: 'If you know how something changes now, do you know its whole future?',
    longDescription:
      'One rule about change drives a falling skydiver, an epidemic, a swaying tower and a beating heart. Type any law and watch thousands of specks obey it. Balance a broom by hand, then let an equation do it. Shake a tower until it breaks and hang a mass in it that saves the next one. Hunt foxes and rabbits, tap a machine and hear everything it can ever do, and borrow speed from Jupiter. And see where the future is not fixed after all: buckets that forget their past, laws that run out of time, and warm air that nobody can foretell.',
    accentColor: 'cyan',
    features: [
      'A line in which you can type any law and drop a start into its flow',
      'A broom to balance by hand, by feedback, or by shaking the hand',
      'A map on which one finger turns every linear flow into every other',
      'A tower to bring down, and a hanging mass that protects it',
      'A machine you tap, push and hear, with its poles in your hand',
      'Solvers that race at equal cost, on orbits that last for centuries',
    ],
    pages: DIFF_EQUATIONS_PAGES,
  },
  {
    id: 'partial-differential-equations',
    title: 'Partial Differential Equations',
    description: 'Laws about neighbours that make heat, sound, traffic jams and leopard spots',
    longDescription:
      'How can a rule about a point and its closest neighbours decide a drumbeat, a traffic jam and a leopard’s coat? Paint heat on a plate and try to run it backwards. Draw a drum of any shape, strike it, and hear the sound that belongs to that shape. Grow spots out of nothing, on a sheet and on an animal. Send one solitary wave through another, break a wave into a spiral, watch a solver explode, and then type an equation of your own. Each picture is worked out live by a solver that has been checked against exact answers.',
    accentColor: 'indigo',
    features: [
      'Heat, waves, spots, fires and spirals that run on your graphics card while you paint on them',
      'A drum of any shape you draw, struck where you tap, with its own sound',
      'A wire frame to bend, with the sheet inside it settling at once',
      'Two solitons that pass through each other, beside the exact formula',
      'A line in which you can type your own equation and run it',
    ],
    pages: PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES,
  },
  {
    id: 'cycles-and-chaos',
    title: 'Cycles and Chaos',
    description: 'Supply chains that whip, economies that oscillate, and markets that turn chaotic — the beer game, the multiplier and accelerator, the Goodwin cycle, chaotic markets, the babysitting co-op and the Phillips machine',
    longDescription:
      'Economies rarely sit still. Play the beer game and watch the bullwhip grow up the supply chain, '
      + 'set spending and investment against each other until output oscillates, follow wages and profits round the Goodwin cycle, '
      + 'bend a cobweb market into chaos, run a babysitting co-op into recession, and pour water through the Phillips machine.',
    accentColor: 'fuchsia',
    features: [
      'The beer game and the bullwhip effect up a supply chain',
      'Samuelson’s multiplier–accelerator and its regions of cycles',
      'The Goodwin cycle of wages and employment',
      'A cobweb market that bifurcates into chaos',
      'The babysitting co-op: a recession you can cure by printing scrip',
      'The Phillips machine: an economy built out of water',
    ],
    pages: CYCLES_AND_CHAOS_PAGES,
  },
  {
    id: 'macroeconomics',
    title: 'Macro\u00adeconomics',
    description: 'GDP, inflation, unemployment and how central banks fight inflation, built on real US data — CPI baskets, recession rules, the Taylor rule, the Phillips curve, debt dynamics and three crises compared',
    longDescription:
      'How do you measure a whole economy, and what can anyone do when it stalls or overheats? Measure US GDP three ways since 1929, '
      + 'build your own CPI basket from real BLS prices, run the labour market as flows, and spot recessions with the Sahm rule. '
      + 'Watch a loan create a deposit, set a Taylor rule and replay history with it in charge, start a Cagan hyperinflation, '
      + 'recover the Phillips curve from the data, drive a debt simulator, and put 1929, 2008 and 2020 on the same axes.',
    accentColor: 'blue',
    features: [
      'GDP by spending and by income from BEA data since 1929',
      'Build your own CPI basket from real BLS item prices',
      'Labour-market flows and the steady-state unemployment rate',
      'Recession rules tested against NBER dates',
      'Loans that create deposits on live balance sheets',
      'Your own Taylor rule, replayed against history in an estimated model',
      'Cagan hyperinflations and the Hanke–Krus table',
      'The Phillips curve before and after anchored expectations',
      'An interactive AD–AS model with shocks and policy',
      'Spending, transfer and balanced-budget multipliers',
      'Run the Fed while the public decides whether to believe you',
      'A debt simulator driven by r − g',
      '1929, 2008 and 2020 on the same axes',
      'Interest parity, the carry trade and the impossible trinity',
    ],
    pages: MACROECONOMICS_PAGES,
  },
  {
    id: 'finance',
    title: 'Finance',
    description: 'What is money tomorrow worth today, and what is risk worth? Compound interest, loans, real returns, bonds and the yield curve, stocks, diversification and beta, efficient markets, options and Black–Scholes, leverage and the Kelly criterion',
    longDescription:
      'Compound money until e appears, take a mortgage apart payment by payment, and follow a dollar through a century of inflation. Price a bond and balance it on its duration, play the US yield curve since 1990, '
      + 'and see how much of a share’s value rests on growth decades away. Mix assets against the efficient frontier, test beta on real funds, rerun Shiller’s test of market prices, '
      + 'copy an option with shares and a loan, hedge it day by day, borrow your way through 2008, and find the stake that grows money fastest.',
    accentColor: 'purple',
    features: [
      'Loans and mortgages taken apart month by month, with overpayments and fees',
      'The US Treasury yield curve month by month since 1990',
      'Bond duration as a balance point, and a holding period that cancels a rate rise',
      'Efficient frontiers built from real fund returns, with beta and the CAPM put to the test',
      'Options copied on a binomial tree, priced by Black–Scholes and hedged in simulation',
      'Real daily returns against a bell curve, and a margin account through 2008',
      'The Kelly criterion, overbetting and the case against it',
    ],
    pages: FINANCE_PAGES,
  },
  {
    id: 'probability',
    title: 'Probability',
    description: 'Chance computed exactly and simulated live, from dice and Monty Hall to the central limit theorem',
    longDescription:
      'Take the classic traps head on: the birthday problem, Monty Hall, base rates, the gambler’s fallacy and regression to the mean. '
      + 'Every probability is computed exactly beside a live simulation, from sample spaces and Bayes’ theorem through expectation and variance '
      + 'to the laws of large numbers, the central limit theorem, random walks, Markov chains and Monte Carlo.',
    accentColor: 'amber',
    features: [
      'Frequencies converging on exact probabilities',
      'The birthday problem and every poker hand counted',
      'Monty Hall against four different hosts',
      'Real and made-up coin sequences, and the streak bias',
      'Base rates, natural frequencies and the Sally Clark case',
      'Galton board, exact dice sums and heavy tails',
      'Pólya’s return theorem and the arcsine law',
      'Markov’s Eugene Onegin chain and PageRank',
      'Bortkiewicz’s horse kicks and the bus paradox',
      'Simpson’s paradox in the Berkeley admissions',
    ],
    pages: PROBABILITY_PAGES,
  },
  {
    id: 'bubbles-and-panics',
    title: 'Bubbles and Panics',
    description: 'How crowds of sensible people produce manias, herds, bank runs and crashes — Keynes’s beauty contest, information cascades, bank runs, speculative bubbles and financial contagion',
    longDescription:
      'Manias and panics are made of people acting sensibly given what they can see. Guess two-thirds of the average, '
      + 'join a queue that may be a herd, decide whether to withdraw before the bank runs dry, '
      + 'watch trend chasers inflate a bubble and fat tails appear, and knock one bank over in a network of loans.',
    accentColor: 'rose',
    features: [
      'Keynes’s beauty contest and the levels of reasoning about others',
      'Information cascades that send a whole queue the wrong way',
      'A bank run as a coordination game, and what stops it',
      'Trend chasers and fundamentalists making booms, busts and fat tails',
      'Financial contagion in a network of banks that is robust yet fragile',
    ],
    pages: BUBBLES_AND_PANICS_PAGES,
  },
  {
    id: 'representation-theory',
    title: 'Representation Theory',
    description: 'Character tables, irreducibles, and Young tableaux',
    longDescription:
      'See abstract groups come alive through interactive visualizations. Build character tables for finite groups, watch symmetry actions animate irreducible representations, construct Young tableaux with hook length formulas, and decompose representations into irreducible building blocks.',
    accentColor: 'rose',
    features: [
      'Interactive character tables for S3, D4, and more',
      'Animated symmetry actions with matrix representations',
      'Young tableaux builder with hook length formula',
      'Schur\'s Lemma commutative diagram walkthrough',
      'Burnside counting and orbit-stabilizer visualization',
    ],
    pages: REPRESENTATION_THEORY_PAGES,
  },
  {
    id: 'symmetry',
    title: 'Symmetry',
    description: 'Kaleidoscopes, wallpaper groups, and Penrose tilings',
    longDescription:
      'Explore the mathematics of pattern through stunning interactive visualizations. Draw inside kaleidoscopes, paint all 17 wallpaper groups, grow aperiodic Penrose tilings, construct Islamic geometric art, and discover quasicrystals with forbidden symmetries.',
    accentColor: 'cyan',
    features: [
      'Interactive kaleidoscope with dihedral symmetry',
      'All 17 wallpaper groups with motif painting',
      'Penrose kite-and-dart inflation engine',
      'Islamic star polygon compass construction',
      'Quasicrystal cut-and-project visualizer',
    ],
    pages: SYMMETRY_PAGES,
  },
  {
    id: 'number-systems',
    title: 'Number Systems',
    description: 'What a number is, from tally marks to octonions and surreals, and what every new kind of number costs',
    longDescription:
      'What is a number? Start with counting and keep asking for more: debts, shares, lengths, a square root of minus one, a number that turns things round in space. Each wish is granted, and each time something is lost. Build the integers and the fractions out of pairs, cut a real number out of the line, steer with quaternions, break the octonions, count in base i − 1, and meet the surreal numbers, where infinity minus one makes sense. Every product, turn and cut is worked out as you watch.',
    accentColor: 'cyan',
    features: [
      'A tower of number systems that answers any wish with a solution or a counterexample',
      'A number line that you can magnify by ten to the power two hundred',
      'A spacecraft steered by one quaternion, with gimbal lock beside it',
      'Octonions on seven points and seven lines, and sedenions whose product is nothing',
      'A tree of surreal numbers that grows past infinity, with a calculator',
    ],
    pages: NUMBER_SYSTEMS_PAGES,
  },
  {
    id: 'set-theory',
    title: 'Set Theory',
    description: 'Sets, functions and the sizes of infinity, computed on your own examples',
    longDescription:
      'Sets, relations and functions with every example computed live: Venn regions and set laws, '
      + 'relations and their properties, injections, surjections and bijections in arrow diagrams, '
      + 'composition and inverses, equivalence relations and orders, counting by bijection, Hilbert’s '
      + 'Hotel and Cantor’s diagonal argument, Schröder–Bernstein, the ZFC axioms, ordinals and '
      + 'Goodstein sequences, and the axiom of choice.',
    accentColor: 'blue',
    features: [
      'Arrow diagrams that classify injective, surjective and bijective as you draw',
      'Equivalence relations, partitions and Hasse diagrams built live',
      'Cantor’s diagonal argument and Schröder–Bernstein chains animated',
      'Ordinal arithmetic and Goodstein sequences',
      'The birthday problem on real US birth data',
    ],
    pages: SET_THEORY_PAGES,
  },
  {
    id: 'p-adic-numbers',
    title: 'p-adic Numbers',
    description: 'Ultrametric worlds where closeness means sharing trailing digits',
    longDescription:
      'Explore one of the most mind-bending areas of number theory. Discover numbers where geometric series sum to -1, '
      + 'every point in a ball is its center, and all triangles are isosceles. From p-adic expansions and ultrametric spaces '
      + "to Hensel's lemma and Ostrowski's theorem, experience the hidden structure of the p-adic universe.",
    accentColor: 'amber',
    features: [
      'p-adic expansion explorer with animated digit reveal',
      'Ultrametric distance heatmaps and isosceles triangles',
      'p-adic arithmetic with animated carrying',
      "Hensel lifting and Newton's method in Q_p",
      "Ostrowski's theorem landscape visualization",
    ],
    pages: P_ADIC_NUMBERS_PAGES,
  },
  {
    id: 'model-theory',
    title: 'Model Theory',
    description: 'Structures, truth, and the bridge between syntax and semantics',
    longDescription:
      'Explore model theory, the branch of mathematical logic studying the interplay between formal languages and their interpretations. '
      + 'Build structures and signatures, evaluate formulas step by step, visualize compactness and ultraproducts, '
      + "explore type spaces, and see Łoś's theorem in action across 21 interactive demonstrations.",
    accentColor: 'emerald',
    features: [
      'Interactive structure builder with relation graphs',
      'Step-by-step formula evaluator with truth trees',
      'Compactness theorem and non-standard models',
      'Stone space and type space visualizers',
      "Ultraproduct constructor and Łoś's theorem",
    ],
    pages: MODEL_THEORY_PAGES,
  },
  {
    id: 'geometric-flows',
    title: 'Geometric Flows',
    description: 'Curves and surfaces evolving through time',
    longDescription:
      'Watch mathematics come alive as curves shrink to circles, surfaces smooth out their bumps, and topology reveals itself through geometry. '
      + 'Experience curve shortening flow, mean curvature flow, and Ricci flow through stunning real-time visualizations, '
      + "and follow the story from Hamilton's program to Perelman's proof of the Poincaré conjecture across 21 interactive demonstrations.",
    accentColor: 'orange',
    features: [
      'Real-time curve shortening flow with Grayson theorem',
      'Mean curvature flow on 3D surfaces with singularity detection',
      'Ricci flow metric evolution with curvature color maps',
      'Neckpinch singularity and surgery visualization',
      'Interactive Poincaré conjecture demonstration',
    ],
    pages: GEOMETRIC_FLOWS_PAGES,
  },
  {
    id: 'algebraic-topology',
    title: 'Algebraic Topology',
    description: 'How arithmetic sees holes, from loops and coverings to homology and the homotopy groups of spheres',
    longDescription:
      'Carve any shape and have its holes found by whole-number arithmetic, twisted ones included. Wire up covering spaces, saw surfaces apart '
      + 'and add up their holes again, comb the hair on a ball and see why it fails, flood a landscape you made yourself, and hold the Hopf map in your hands. '
      + 'Then use it all to find two opposite places with the same weather, share a necklace and steer a robot.',
    accentColor: 'rose',
    features: [
      'A hole finder that computes homology over the whole numbers for any shape you carve',
      'A machine for covering spaces: wire the sheets and watch loops become shuffles',
      'Hair to comb on a ball, a torus and a two-handled surface, with every bald spot counted',
      'Hopf’s map and its relatives: draw on a ball and see what lies over it',
      'The known homotopy groups of spheres as a skyline to explore',
    ],
    pages: ALGEBRAIC_TOPOLOGY_PAGES,
  },
  {
    id: 'four-color-theorem',
    title: 'Four Color Theorem',
    description: 'Map coloring, planar graphs, and the famous computer-assisted proof',
    longDescription:
      'Explore one of mathematics\' most celebrated theorems. Color maps interactively, discover the deep connection to planar graphs, '
      + 'trace Kempe chains, understand reducibility and discharging, and follow the journey from conjecture to computer-assisted proof '
      + 'across 21 interactive demonstrations.',
    accentColor: 'blue',
    features: [
      'Interactive map colorer with conflict detection',
      'Dual graph builder and coloring equivalence demo',
      'Kempe chain visualizer with color swapping',
      'Discharging simulator and reducible configurations',
      'Chromatic polynomial builder with deletion-contraction',
    ],
    pages: FOUR_COLOR_THEOREM_PAGES,
  },
  {
    id: 'hopf-fibration',
    title: 'Hopf Fibration',
    description: 'Linked circles, fiber bundles, and the beauty of S³',
    longDescription:
      'Explore one of the most beautiful objects in mathematics. The Hopf fibration maps the 3-sphere to the 2-sphere, '
      + 'filling space with linked circles. Click points on S² to see their fibers appear in real-time 3D, discover '
      + 'why every pair is linked, and watch the Clifford torus emerge from nested families of circles.',
    accentColor: 'purple',
    features: [
      'Interactive single fiber viewer with presets',
      'Stereographic projection toggle (S³ vs R³)',
      'Full fibration with rainbow-colored fibers',
      'Linking number calculator with Gauss integral',
      'Point-and-click fibration builder on S²',
    ],
    pages: HOPF_FIBRATION_PAGES,
  },
  {
    id: 'game-theory',
    title: 'Game Theory',
    description: 'What to do when the best move depends on someone else — payoff tables, Nash equilibrium, mixed strategies, the minimax theorem, coordination, credible threats, poker and bluffing, the repeated prisoner’s dilemma, evolution, shared resources, bargaining, coalitions, mechanism design, Nim and Hackenbush',
    longDescription:
      'Type any payoffs and find every equilibrium in exact fractions, play rock, paper, scissors against a program that hunts for habits, compare the minimax theorem with thousands of penalty kicks, burn a bridge to win a war, '
      + 'play three-card poker against its exact solution and train a stronger player in your browser, run a prisoner’s dilemma tournament, let hawks and doves evolve, open a road that slows everybody down, '
      + 'bargain over a shrinking pie, measure voting power in the European Union, divide a cake without envy, and play Nim, Chomp and Hex against a perfect opponent.',
    accentColor: 'emerald',
    features: [
      'An exact solver that lists every equilibrium of the game you type, whole families included',
      'Kuhn and Leduc poker solved live, with the cost of each of your choices worked out',
      'A repeated prisoner’s dilemma arena, and memory-one strategies you design with sliders',
      'Traffic, fishing and voting power computed on networks and rules you can change',
      'Perfect opponents for Nim, Kayles, Hackenbush, Chomp and small Hex boards',
    ],
    pages: GAME_THEORY_PAGES,
  },
  {
    id: 'social-choice',
    title: 'Voting and Social Choice',
    description: 'Why every way of adding up votes has a flaw, and how to find it — the paradox of voting, voting rules as maps, Arrow’s theorem, the median voter, strategic voting, apportionment and districting',
    longDescription:
      'Every election turns many rankings into one result, and mathematics proves that no way of doing it is perfect. '
      + 'Find a cycle among three voters, see five voting rules drawn as maps of the same electorate, '
      + 'hunt for the dictator in Arrow’s theorem, chase the median voter, manipulate a ballot, '
      + 'watch a state lose a seat when the House grows, and paint district lines.',
    accentColor: 'indigo',
    features: [
      'Condorcet cycles and agenda control among three voters',
      'Plurality, runoff, Borda and approval drawn as maps of one electorate',
      'Arrow’s theorem explored by searching for the dictator',
      'The median voter, and the win sets that spin out of control in two dimensions',
      'Strategic voting and the Gibbard–Satterthwaite theorem',
      'The Alabama paradox and districts you draw yourself',
    ],
    pages: SOCIAL_CHOICE_PAGES,
  },
  {
    id: 'auctions-and-market-design',
    title: 'Auctions and Market Design',
    description: 'How to write the rules of a market so that self-interested people produce good outcomes — the four classic auctions, Vickrey and revenue equivalence, the winner’s curse, spectrum and ad auctions, stable matching, school choice and kidney exchange',
    longDescription:
      'Some markets are designed, and the design decides who wins and what it costs. '
      + 'Bid against simulated rivals in four classic auctions, verify revenue equivalence over thousands of simulated auctions and then break it, '
      + 'fall for the winner’s curse, set Myerson’s optimal reserve, get exposed in a spectrum auction, compute VCG prices, '
      + 'step through deferred acceptance proposal by proposal, game the Boston school mechanism, '
      + 'and let a solver find the most transplants in a kidney exchange.',
    accentColor: 'amber',
    features: [
      'English, Dutch, first-price and second-price auctions against simulated bidders',
      'Revenue equivalence verified by Monte Carlo, and broken by risk aversion and asymmetry',
      'The winner’s curse in common-value auctions, and Myerson’s optimal reserve price',
      'Spectrum auctions: the exposure problem and the FCC incentive auction’s reverse clock',
      'A VCG calculator for package bids, and the generalised second-price ad auction',
      'Deferred acceptance, school choice and the Boston mechanism, and a kidney-exchange solver',
      'The revelation principle and the Myerson–Satterthwaite impossibility theorem',
    ],
    pages: AUCTIONS_AND_MARKET_DESIGN_PAGES,
  },
  {
    id: 'emergent-economies',
    title: 'Emergent Economies',
    description: 'Simple agents following simple rules grow segregation, inequality and markets nobody designed — Schelling’s segregation model, the yard-sale model of wealth, Sugarscape, and the El Farol bar',
    longDescription:
      'Nobody plans a segregated city, a fortune or a crowded bar. Paint a city and watch mild preferences tip it into segregation, '
      + 'let fair coin flips pile up wealth in a few hands, grow a society on a landscape of sugar, '
      + 'and send a crowd of agents to a bar that is only fun when it is not too full.',
    accentColor: 'cyan',
    features: [
      'Schelling’s segregation model, with the tipping point swept out',
      'Fair coin flips that concentrate wealth, and a tax that stops it',
      'Sugarscape agents gathering, trading and dying on sugar mountains',
      'The El Farol bar and the minority game, with predictors that compete',
    ],
    pages: EMERGENT_ECONOMIES_PAGES,
  },
  {
    id: 'measure-theory',
    title: 'Measure Theory',
    description: 'What length, area and chance mean for any set at all \u2014 dust with no length, a stair that climbs without steps, sets that cannot be measured, one ball made into two, and Lebesgue\u2019s integral',
    longDescription:
      'Trap the area of a snowflake between boxes, cover every fraction for almost nothing, and take a ball apart to make two. '
      + 'Build Lebesgue\u2019s integral out of layers, see when a limit may be exchanged with it, and use the same ideas on fractal dimension, coin tosses without end and a scrambled picture that comes back.',
    accentColor: 'rose',
    features: [
      'Area of any shape you draw, trapped between bounds',
      'Cantor dust and the Devil\u2019s Staircase at any depth',
      'The Banach\u2013Tarski paradox in 3D',
      'Lebesgue\u2019s integral beside Riemann\u2019s',
      'Fractal dimension, coin tosses and the cat map',
    ],
    pages: MEASURE_THEORY_PAGES,
  },
  {
    id: 'functional-analysis',
    title: 'Functional Analysis',
    description: 'Geometry where every point is a whole function \u2014 norms and unit balls, Hilbert and Banach spaces, projections, duals, operators and their spectra, distributions, and the language of quantum mechanics',
    longDescription:
      'Bend a unit ball through every shape it can have, drop the shadow of a function you draw, and try to fill a ball that always has room for one more. Hear an operator, climb the landscape around its spectrum, build a continuous function whose Fourier series runs away, '
      + 'and let a kernel machine find the shortest curve through your points. The invariant subspace problem and other questions answered or claimed in 2026 are here with their status.',
    accentColor: 'fuchsia',
    features: [
      'A unit ball you can pull into any shape',
      'The shadow of any function you draw, on blocks you choose',
      'Operators you can paint, hear and take apart',
      'Hofstadter\u2019s butterfly and the landscape of a spectrum',
      'A kernel machine that learns from a handful of points',
    ],
    pages: FUNCTIONAL_ANALYSIS_PAGES,
  },
  {
    id: 'simple-groups',
    title: 'Simple Groups',
    description: 'The enormous theorem — from atoms of algebra to the Monster',
    longDescription:
      'Explore the greatest collaborative achievement in mathematics. Every finite simple group is either cyclic, alternating, '
      + 'of Lie type, or one of 26 sporadic exceptions. Navigate a periodic table of sporadic groups, trace the 50-year proof '
      + 'through an interactive timeline, and discover the astonishing Monstrous Moonshine connection.',
    accentColor: 'amber',
    features: [
      'Simplicity tester with normal subgroup detection',
      'Composition series factorizer (Jordan-Hölder)',
      'Interactive periodic table of 26 sporadic groups',
      'Groups of Lie type explorer with PSL(2,q) table',
      'Classification proof timeline (1832-2004)',
    ],
    pages: SIMPLE_GROUPS_PAGES,
  },
  {
    id: 'combinatorics',
    title: 'Combinatorics',
    description: 'The art of counting without listing \u2014 trees of choices, pigeonholes, shuffles and bells, Pascal\u2019s triangle, identities, Catalan numbers, partitions, inclusion and exclusion, generating functions, recurrences, random tilings, paths and determinants, Young tableaux, juggling, P\u00f3lya counting, designs and Latin squares',
    longDescription:
      'Watch one object change through seven costumes and see why Catalan numbers count them all, shuffle a deck until it is mixed, drag the edge of a partition, and give a machine the parts of an object to get back its counts, its equation and its growth. '
      + 'Shuffle an Aztec diamond until its corners freeze, turn crossing paths into a determinant, grow a random Young diagram to its limiting curve, juggle any pattern you can type, gather the disguises of a painted cube, draw a geometry with seven points, and arrange Euler\u2019s thirty-six officers as well as anyone can.',
    accentColor: 'orange',
    features: [
      'Seven families of Catalan objects that change together, with every bijection worked both ways',
      'Aztec diamonds, stacked boxes and Kasteleyn\u2019s determinant for counting domino tilings exactly',
      'A generating function machine that finds the counts, equation, closed form and growth of what you build',
      'A juggler for any siteswap pattern, juggling cards and the map of all juggling states',
      'Bracelets, cubes and carbon skeletons counted up to symmetry, checked against full listings',
      'Finite planes, Kirkman\u2019s schoolgirls, Latin squares and a counter for unfinished sudokus',
    ],
    pages: COMBINATORICS_PAGES,
  },
  {
    id: 'rings-and-fields',
    title: 'Rings & Fields',
    description: 'From ring axioms to finite fields and RSA cryptography',
    longDescription:
      'Bridge the gap between group theory and Galois theory. Explore ring axioms, ideals, and quotient rings. '
      + 'Construct finite fields from irreducible polynomials, investigate unique factorization in Gaussian integers, '
      + 'and see real-world applications in Reed-Solomon codes and RSA cryptography.',
    accentColor: 'emerald',
    features: [
      'Z/nZ arithmetic tables with zero divisor detection',
      'Ideal lattice Hasse diagrams for Z/nZ',
      'Finite field GF(p^n) constructor and Frobenius orbits',
      'Gaussian integer lattice with prime splitting',
      'RSA cryptography step-by-step walkthrough',
    ],
    pages: RINGS_AND_FIELDS_PAGES,
  },
  {
    id: 'logic',
    title: 'Mathematical Logic',
    description: 'What a proof is, what a machine can prove, and what every machine must miss',
    longDescription:
      'Find out what exactly a proof is, whether a machine can find them all, and what every machine must miss. Build proofs that are checked '
      + 'line by line, fight a SAT solver, play sentences as games, run a proof as a program, and take Gödel’s incompleteness theorems apart.',
    accentColor: 'blue',
    features: [
      'Proof assistant: drag facts onto goals and have every step checked twice',
      'SAT solver that learns from its mistakes, one choice at a time',
      'Sentences played as games against the computer',
      'Gödel’s sentence, built piece by piece from its own number',
      'Resolution prover that hunts for contradictions',
    ],
    pages: LOGIC_PAGES,
  },
  {
    id: 'convexity-and-polytopes',
    title: 'Convexity and Polytopes',
    description: 'Shapes with no dents, from the five solids to the fourth dimension and beyond',
    longDescription:
      'What can you say about shapes with no dents? Turn all six regular shapes of four dimensions in your hands and cut them open with our space, build the Platonic, Archimedean and Catalan solids by slicing corners, unfold them on to a table, flex a polyhedron whose faces never bend, and send the simplex method up a solid that you have carved yourself. Each shape is computed from its rule in the browser, and open questions and new claims are dated and labelled.',
    accentColor: 'rose',
    features: [
      'The 120-cell and 600-cell built from their symmetry, turned by hand in all six planes and sliced',
      'A workshop where cutting, raising and swapping turns a cube into dozens of named solids, with nets that fold and unfold',
      'A flexible polyhedron that moves while every edge and its volume stay the same',
      'The simplex method climbing a solid you sculpt, beside the bent cube that sends it past every corner',
      'Helly, Radon, Carathéodory and the ham sandwich as challenges: move the pieces and try to beat them',
    ],
    pages: CONVEXITY_AND_POLYTOPES_PAGES,
  },
  {
    id: 'optimization',
    title: 'Optimization',
    description: 'Gradient descent, linear programming, and convex optimization',
    longDescription:
      'Master the mathematics of finding the best. Explore convexity, animate the simplex method on polytopes, '
      + 'compare gradient descent variants on loss landscapes, solve constrained problems with Lagrange multipliers, '
      + 'and see applications in machine learning, portfolio optimization, and optimal transport.',
    accentColor: 'indigo',
    features: [
      'Simplex method animated on 2D polytopes',
      'Gradient descent with momentum and Adam comparison',
      'Lagrange multipliers with tangent level curves',
      'TSP with nearest-neighbor and 2-opt improvement',
      'Portfolio efficient frontier with Markowitz optimization',
    ],
    pages: OPTIMIZATION_PAGES,
  },
  {
    id: 'supply-and-demand',
    title: 'Supply and Demand',
    description: 'How buyers and sellers set prices, and what happens when governments step in — demand, supply, equilibrium, elasticity, surplus, price controls, and taxes and subsidies',
    longDescription:
      'How do millions of buyers and sellers, none of them in charge, settle on a price? Add up buyers into a demand curve, '
      + 'trade in a simulated market pit until the price finds equilibrium, shift both curves after a bad harvest, '
      + 'measure elasticity along a line, shade the surplus a market creates, cap rents and watch the queue form, '
      + 'and drive a wedge between buyers and sellers to see who really pays a tax.',
    accentColor: 'amber',
    features: [
      'Demand and supply curves built up buyer by buyer and seller by seller',
      'A trading pit where simple traders find the equilibrium price',
      'Elasticity measured live along a demand curve',
      'Consumer and producer surplus shaded as you move the price',
      'Rent control, gas lines and price floors, short run and long run',
      'Tax incidence and deadweight loss from the tax wedge',
    ],
    pages: SUPPLY_AND_DEMAND_PAGES,
  },
  {
    id: 'consumer-choice',
    title: 'Consumer Choice',
    description: 'How a buyer with a budget chooses, and where demand curves come from — budget lines, preferences and utility, the best affordable bundle, income and substitution effects, and deriving demand',
    longDescription:
      'You have a budget and more wants than it can cover. Drag a budget line as prices and income change, '
      + 'draw a map of indifference curves, slide along the line to the best affordable bundle, '
      + 'split a price change into its income and substitution effects, and trace a demand curve out of the choices.',
    accentColor: 'violet',
    features: [
      'A budget line you drag, tilt and kink',
      'Indifference maps for substitutes, complements and everything between',
      'The best affordable bundle found by sliding along the line',
      'A price change split into substitution and income effects',
      'Demand curves traced point by point from the best choice',
    ],
    pages: CONSUMER_CHOICE_PAGES,
  },
  {
    id: 'firms-and-markets',
    title: 'Firms and Markets',
    description: 'How firms decide what to produce, from perfect competition to monopoly — production, costs, price takers, monopoly, oligopoly, cartels, and monopolistic competition',
    longDescription:
      'Every firm asks how much to make and what to charge. Hire bakers until the next one adds less, turn wages into cost curves, '
      + 'run a price-taking firm and watch entry drive profits to zero, set a monopolist’s price and discriminate between buyers, '
      + 'play a duopoly and a cartel that is tempted to cheat, and place shops around a circle.',
    accentColor: 'emerald',
    features: [
      'A bakery hiring bakers and adding ovens, with marginal product on screen',
      'Cost curves built from wages, with average and marginal cost',
      'Long-run entry and exit driving profits to zero',
      'A monopolist choosing quantity, price and who pays what',
      'A Cournot duopoly and a cartel game against a rival who may cheat',
      'Monopolistic competition and shops spaced around a circle',
    ],
    pages: FIRMS_AND_MARKETS_PAGES,
  },
  {
    id: 'electromagnetism',
    title: 'Electro­magnetism',
    description: 'Charges, currents and magnets, and the four equations that turn them into light',
    longDescription:
      'Charges that never touch push one another, and working out how leads to motors, radio and light. Push charges about on a table and watch the field follow, wire up circuits, '
      + 'bend a current in space, drop a magnet down a copper pipe, crank a generator, and shake an electron until it shines. Maxwell’s equations run live throughout.',
    accentColor: 'purple',
    features: [
      'A table of charges with its field, force and energy following your hand',
      'A wave tank running Maxwell’s equations, with mirrors, glass and aerials to paint',
      'The exact field of a charge you shake by hand',
      'A bench of circuits with a live oscilloscope',
      'A motor and a generator in three dimensions',
      'Protons caught in the Earth’s magnetic field, and cosmic rays that get through',
    ],
    pages: ELECTROMAGNETISM_PAGES,
  },
  {
    id: 'minimal-surfaces',
    title: 'Minimal Surfaces',
    description: "From soap bubbles to the Gyroid — nature's area-minimizing shapes",
    longDescription:
      "Discover why soap films find the shapes they do, solve Plateau's problem by drawing wire frames, inflate bubbles with pressure physics, "
      + 'and explore triply periodic minimal surfaces used in materials science. Build surfaces from scratch using the Weierstrass representation.',
    accentColor: 'cyan',
    features: [
      'Interactive wire-frame Plateau solver',
      'Soap bubble pressure physics',
      'Gyroid and triply periodic surface explorer',
      'Weierstrass representation builder',
      'Costa surface deep-dive',
    ],
    pages: MINIMAL_SURFACES_PAGES,
  },
  {
    id: 'algebraic-geometry',
    title: 'Algebraic Geometry',
    description: 'What shape does an equation have? Type one, and explore curves, surfaces and the points you cannot see',
    longDescription:
      'Type a polynomial and see its curve or surface, counted and drawn with exact arithmetic. Follow the meetings of two curves '
      + 'to infinity and into the complex plane, take a sharp point apart by blowing it up, add points on a cubic, find the 27 lines '
      + 'on a cubic surface, and count the solutions of an equation on a clock.',
    accentColor: 'violet',
    features: [
      'Curves and surfaces from any equation you type',
      'All the meetings of two curves, complex ones and those at infinity included',
      'Blow-ups, and the knot around a singular point',
      'The 27 lines on a cubic surface you can bend',
      'A theorem prover, a robot arm and a linkage run by Gröbner bases',
    ],
    pages: ALGEBRAIC_GEOMETRY_PAGES,
  },
  {
    id: 'schemes',
    title: 'Schemes',
    description: "Beyond varieties — schemes, sheaves, and the geometry hiding inside every ring",
    longDescription:
      "From Spec(Z) to sheaf cohomology — see how Grothendieck's schemes reveal geometric structure invisible to classical varieties: "
      + 'fat points, generic points, infinitesimal neighborhoods, and the arithmetic geometry of the integers.',
    accentColor: 'rose',
    features: [
      "Mumford's treasure map of Spec ℤ[x] in 3D",
      'Valuative criterion theatre',
      'Čech engine for O(n) on P¹',
      'Primes splitting in ℤ[i]',
      'Proj: one cone, three charts',
    ],
    pages: SCHEMES_PAGES,
  },
  {
    id: 'machine-learning',
    title: 'Machine Learning',
    description: 'How machines learn from examples, from fitting a line to training a small language model',
    longDescription:
      'Training is minimising a loss. Fit curves and watch them overfit, train classifiers, trees, kernel machines and neural networks on points you place, '
      + 'run backpropagation by hand, and follow text through a tokeniser, embeddings and attention to a next-character prediction, with every model training live.',
    accentColor: 'emerald',
    features: [
      'Gradient descent, momentum and Adam on loss surfaces',
      'Double descent with random features',
      'A neural network trained live on spirals',
      'Backpropagation checked against finite differences',
      'A tiny CNN that learns to read digits',
      'Attention, BPE and a character language model',
    ],
    pages: MACHINE_LEARNING_PAGES,
  },
  {
    id: 'how-language-models-work',
    title: 'How Language Models Work',
    description: 'What happens between pressing Enter and seeing the next word, shown on a real transformer trained for this module and run in your browser',
    longDescription:
      'Type a sentence and follow it through a small transformer we trained on public-domain children’s books: tokens, vectors, every attention head, the residual stream and the guess forming layer by layer. '
      + 'Switch heads off, train a transformer from nothing in your browser, grow trees of continuations, cut the circuit a model copies with, fine-tune a model into answering questions, race a model that writes its working against one that does not, '
      + 'push a note out of a model’s window, let it search a library and call a calculator, catch one making up facts, and work out what published models cost to train and serve.',
    accentColor: 'blue',
    features: [
      'One small transformer, trained for this module, running in your browser with every head and layer open to inspection',
      'A transformer you train from nothing on text you choose, with its loss and samples live',
      'An induction circuit you break one wire at a time, and activation patching on your own prompts',
      'Live fine-tuning that turns autocomplete into a question answerer, and what it changes',
      'Calibration of a model asked about facts it never saw, and how looking things up helps',
      'Context windows, search and tool calls, each with a small model that really does it',
      'Memory, arithmetic and cache sizes worked out from published model configurations',
    ],
    pages: HOW_LANGUAGE_MODELS_WORK_PAGES,
  },
  {
    id: 'information-theory',
    title: 'Information Theory',
    description: 'Shannon\'s theory of communication — entropy, mutual information, channel capacity, error correction',
    longDescription:
      'From entropy to channel capacity, see Shannon\'s theorems made visual. Source coding via Huffman trees, '
      + 'the asymptotic equipartition property, error-correcting codes with decoding spheres, KL divergence as the cost of being wrong, and the rate-distortion frontier behind every codec.',
    accentColor: 'amber',
    features: [
      'Live Shannon entropy on draggable distributions',
      'Huffman tree builder with optimality bounds',
      'Binary symmetric channel with capacity readout',
      'Hamming code decoding spheres',
      'Maximum-entropy distributions from constraints',
      'Rate-distortion curves for lossy compression',
    ],
    pages: INFORMATION_THEORY_PAGES,
  },
  {
    id: 'lemons-and-signals',
    title: 'Lemons and Signals',
    description: 'What happens to markets when one side knows more than the other — the market for lemons, signaling, screening, moral hazard and cheap talk',
    longDescription:
      'What happens to a market when the seller knows the car is a lemon and the buyer doesn’t? Watch a used-car market unravel, '
      + 'pay for a diploma that teaches nothing but signals a lot, design an insurance menu that sorts customers, '
      + 'set incentives for someone you can’t watch, and find how much a biased adviser can usefully say.',
    accentColor: 'orange',
    features: [
      'A used-car lot that unravels when quality is hidden',
      'Spence’s job-market signals, and what a diploma is worth',
      'Insurance menus that screen customers, and when no equilibrium exists',
      'Moral hazard: sharecroppers, fire insurance and incentive pay',
      'Cheap talk: how much a biased adviser can credibly say',
    ],
    pages: LEMONS_AND_SIGNALS_PAGES,
  },
  {
    id: 'beautiful-varieties',
    title: 'Beautiful Varieties',
    description: 'A gallery of the most beautiful objects in algebraic geometry — one masterpiece per room',
    longDescription:
      'A museum-style walk through the show-stoppers of algebraic geometry: world-record singular surfaces with icosahedral symmetry, '
      + 'amoebas and tropical curves, the 3264 conics tangent to five conics, the undrawable Hesse configuration, '
      + 'the ADE singularities, elliptic curves as doughnuts, polygons that are secretly spaces, and the wild ovals of Hilbert\'s 16th problem.',
    accentColor: 'fuchsia',
    features: [
      'World-record singular surfaces rendered in 3D',
      'Amoeba-to-tropical-curve degeneration animator',
      'The 3264 conics and Steiner\u2019s famous wrong answer',
      'ADE singularity sculpture gallery with Dynkin diagrams',
      'Lattice-to-torus-to-cubic elliptic curve morph',
      'Harnack ovals and the open Hilbert 16th problem',
    ],
    pages: BEAUTIFUL_VARIETIES_PAGES,
  },
  {
    id: 'homotopy-type-theory',
    title: 'Homotopy Type Theory',
    description: 'The foundations of mathematics rebuilt out of paths — equality as a space, univalence, and spaces from generators',
    longDescription:
      'The young field where logic and topology turn out to be the same subject: proofs of equality are paths, '
      + 'type families are fibrations, and Voevodsky\'s univalence axiom makes isomorphic structures literally equal. '
      + 'Build a circle from one point and one loop, compute the winding number as transport along a helix, '
      + 'explore the periodic table of sphere homotopy groups, and watch the real and surreal numbers get rebuilt as data types.',
    accentColor: 'violet',
    features: [
      'Rope-and-pole physics demo of path induction',
      'Möbius-band transport machine for type families',
      'Univalence bridge: wire an equivalence, get a path',
      'Winding-number helix with a forget-univalence toggle',
      'Periodic table of the homotopy groups of spheres',
      'Surreal number birthday explorer up to day ω',
    ],
    pages: HOMOTOPY_TYPE_THEORY_PAGES,
  },
  {
    id: 'loop-quantum-gravity',
    title: 'Loop Quantum Gravity',
    description: 'Space as a quantum object \u2014 spin networks, quanta of area and volume, and the bounce that replaces the Big Bang',
    longDescription:
      'The approach that takes general relativity\'s background independence as non-negotiable and quantises geometry itself. '
      + 'Rewrite gravity in terms of holonomies, and space acquires a basis of labelled graphs whose nodes are grains of volume '
      + 'and whose links are the faces between them. Area and volume become operators with discrete spectra, spin foams supply the dynamics, '
      + 'the Big Bang singularity turns into a bounce, and counting horizon punctures returns the Bekenstein-Hawking entropy.',
    accentColor: 'emerald',
    features: [
      'Holonomy loop on a curved surface, shrinking to curvature',
      'Spin network builder with a live Gauss-constraint check',
      'Area spectrum ladder with the Planck-scale area gap',
      'Quantum tetrahedron reconstructed from its four face areas',
      'Spin foam vertex evolving a network through Pachner moves',
      'Big bounce trajectory against the classical singularity',
    ],
    pages: LOOP_QUANTUM_GRAVITY_PAGES,
  },
  {
    id: 'frontier-geometry',
    title: 'Frontier Geometry',
    description: 'Shapes discovered this decade \u2014 an AI-found unit distance construction, the Noperthedron, the moving sofa, and a claimed 3D monotile',
    longDescription:
      'Four geometry problems that were open for decades and fell between 2024 and 2026, and one 2026 claim still awaiting review. '
      + 'A point set with more unit distances than Erd\u0151s thought possible, produced by an OpenAI model; a 90-vertex solid that cannot pass through a copy of itself; '
      + 'Gerver\'s sofa, proved the largest that turns a corner; the 2025 proof that Kakeya sets in three dimensions are never thin; '
      + 'and a chair made of seven cubes that claims to fill space without ever repeating.',
    accentColor: 'orange',
    features: [
      'Gaussian-integer circles that pack unit distances into a grid',
      'Prince Rupert\'s cube sliding through a tunnel in its twin',
      'Live shadow search that never gets the Noperthedron through',
      'A sofa carved out of hallways, then improved by hill climbing',
      'Kahane\'s Besicovitch set losing area stage by stage',
      'Finite-field Kakeya sets in 3D against Dvir\'s bound',
    ],
    pages: FRONTIER_GEOMETRY_PAGES,
  },
  {
    id: 'billiards',
    title: 'Mathematical Billiards',
    description: 'A ball bouncing in a box \u2014 caustics in ellipses, chaos in the stadium, dark rooms, and an orbit that escapes to infinity',
    longDescription:
      'One rule \u2014 angle in equals angle out \u2014 and six kinds of behaviour. '
      + 'Ellipses where every path hugs a hidden curve and Poncelet\'s porism; the Bunimovich stadium, where two balls a billionth apart soon part ways; '
      + 'periodic paths in triangles, still unknown past 100\u00b0; tables unfolded into surfaces with holes; rooms a candle cannot light; '
      + 'and outer billiards, where Schwartz proved an orbit around the Penrose kite escapes.',
    accentColor: 'emerald',
    features: [
      'Drag-to-launch ellipse with its confocal caustic',
      'Poncelet polygons that close from every starting point',
      'Twin balls diverging exponentially in the stadium',
      'A live atlas of periodic paths in every triangle',
      'A 24-wall room with a point the candle never lights',
      'Schwartz\'s escaping kite orbit, computed exactly',
    ],
    pages: BILLIARDS_PAGES,
  },
  {
    id: 'functions',
    title: 'Functions and Their Graphs',
    description: 'How one quantity depends on another, and how to recognise the shape of that dependence \u2014 graphs, lines, parabolas, powers, exponentials, logarithms, waves, and fitting formulas to real data',
    longDescription:
      'Functions as things you move. Type any formula and see its graph, drag points, roots and poles and watch the formula follow, complete the square with real squares, '
      + 'multiply on a working slide rule, compute logarithms the way Henry Briggs did in 1624, '
      + 'and fit curves to measurements by Robert Boyle, Max Kleiber and the US census, finding out which ones can be trusted to predict.',
    accentColor: 'orange',
    features: [
      'Any formula you type, graphed with its gaps, jumps and poles left honest',
      'Shifts, stretches and flips as four numbers you can drag',
      'Parabolas, polynomials and rational functions built from roots you place',
      'A working slide rule, and logarithms computed from square roots',
      'Boyle\u2019s air, Kleiber\u2019s animals, real tides and real daylight, fitted live',
      'Two famous forecasts rerun, with what happened next',
    ],
    pages: FUNCTIONS_PAGES,
  },
  {
    id: 'differential-calculus',
    title: 'Differential Calculus',
    description: 'Limits and derivatives \u2014 secants become tangents, the \u03b5\u2013\u03b4 game, related rates, optimization, and Newton\'s method',
    longDescription:
      'How fast is something changing right now? Shrink secants into tangents and zoom into curves until they turn straight; '
      + 'play the \u03b5\u2013\u03b4 game and hunt roots by bisection; draw any curve and watch its derivative appear, or type any formula and watch it differentiated; '
      + 'slide ladders down walls, fold the biggest box, and race Newton\'s method to a root.',
    accentColor: 'blue',
    features: [
      'Secant lines that shrink into tangents',
      'The \u03b5\u2013\u03b4 game against an adversary',
      'Draw any curve and watch its derivative appear',
      'A symbolic differentiation machine with every step shown',
      'Newton\'s method racing to a root and painting fractals',
      'A ladder sliding down a wall, with every rate live',
    ],
    pages: DIFFERENTIAL_CALCULUS_PAGES,
  },
  {
    id: 'integral-calculus',
    title: 'Integral Calculus',
    description: 'Integrals and series \u2014 the Fundamental Theorem, substitution, Simpson\'s rule, Gabriel\'s horn, solids of revolution, and Taylor series',
    longDescription:
      'Integration adds up infinitely many thin pieces; series add up infinitely many numbers. '
      + 'Fill the area under a curve with rectangles and see why slope and area undo each other; stretch an axis to see substitution, race Simpson\'s parabolas, fill Gabriel\'s horn with paint, spin regions into solids, '
      + 'stack a tower of blocks that leans as far as you like, rearrange a series to any sum, and wrap Taylor polynomials around a function.',
    accentColor: 'indigo',
    features: [
      'Riemann sums and the Fundamental Theorem, live',
      'Substitution as stretching the x-axis',
      'Gabriel\'s horn: finite volume, infinite surface',
      'Disks, washers and shells spinning in 3D',
      'Rearranging a series to add up to any number',
      'Taylor polynomials wrapping around any function',
    ],
    pages: INTEGRAL_CALCULUS_PAGES,
  },
  {
    id: 'vector-calculus',
    title: 'Vector Calculus',
    description: 'Calculus in several variables \u2014 space curves, polar curves, surfaces, gradients, Lagrange multipliers, multiple integrals, and the theorems of Green, Stokes and Gauss',
    longDescription:
      'Functions become landscapes, slopes become gradients, areas become volumes. '
      + 'Ride a curve with its moving frame, roll wheels into cycloids, slice surfaces and zoom in until they become planes, climb along the gradient, '
      + 'stack prisms under a surface, warp grids to see the Jacobian, drop paddle wheels into a flow, and trace a shape with a planimeter.',
    accentColor: 'purple',
    features: [
      'Type any f(x, y) and explore it as a 3D surface and contour map',
      'Tangent planes, gradients and Lagrange multipliers',
      'Riemann prisms filling the volume under a surface',
      'Jacobian grid warps and spherical coordinates',
      'Paddle wheels measuring curl in a live flow',
      'Green, Stokes and Gauss, seen in 3D',
    ],
    pages: VECTOR_CALCULUS_PAGES,
  },
  {
    id: 'how-computers-work',
    title: 'How Computers Work',
    description: 'How does a lump of silicon run a program? Bits, switches and transistors, logic gates, adders, memory from feedback, a working RISC-V processor, machine code, the stack, a tiny compiler, floating point, caches, pipelines and branch prediction, and Moore\u2019s law',
    longDescription:
      'Build a computer from the bottom up and run it. Count in binary and wrap around two\u2019s complement, light CMOS gates with current, wire up circuits by tapping and watch their truth tables fill in, minimise them with Karnaugh maps, '
      + 'race a ripple-carry adder against carry lookahead with real gate delays, make memory from two cross-coupled gates and catch a timing violation, then step a single-cycle RISC-V processor through fetch, decode and execute. '
      + 'Write assembly and see every bit of its encoding, recurse with the stack growing, compile a toy language to machine code, add 0.1 and 0.2 bit by bit, run access patterns through a cache, and race branch predictors on real programs.',
    accentColor: 'purple',
    features: [
      'Every circuit runs live in an event-driven gate-level simulator with propagation delay, so carries ripple and glitches show',
      'A circuit editor that works by tap, mouse or keyboard, with live truth tables',
      'A RISC-V (RV32I subset) assembler, disassembler, single-cycle processor and five-stage pipeline',
      'A tiny compiler from a toy language to RISC-V, run on the same simulator',
      'Bit-exact IEEE 754 for binary16, binary32 and binary64, checked against the JavaScript engine',
      'From Boole (1854) and Shannon (1937) to RISC-V (2010) and Spectre (2018)',
    ],
    pages: HOW_COMPUTERS_WORK_PAGES,
  },
  {
    id: 'error-correcting-codes',
    title: 'Error-Correcting Codes',
    description: 'How a message arrives perfectly when part of it has been destroyed — check digits, Hamming codes, distance, checksums, finite fields, Reed–Solomon, a working QR code to scribble on, scratched discs, pictures from Mars, the Shannon limit, LDPC, turbo and polar codes, storage and quantum codes',
    longDescription:
      'Send a picture through noise and heal it, catch slips in book and bank numbers, find a flipped bit from the checks it fails, pack codewords apart, divide without carrying, build a field where every byte has an inverse, '
      + 'scribble on a QR code while a real decoder repairs it block by block, scratch a compact disc, receive a Mariner 9 photograph through simulated noise, follow a Viterbi decoder, measure codes against the Shannon limit, '
      + 'step belief propagation around a graph, lose disks and rebuild them, and decode a surface code that protects a qubit.',
    accentColor: 'blue',
    features: [
      'A complete QR code encoder and decoder, versions 1 to 10, that you can draw on until it fails',
      'Reed–Solomon decoding with errors and erasures, which owns up when it has been fooled',
      'Hamming, CRC, Hadamard, Viterbi, LDPC, turbo and polar decoders, all run on data you choose',
      'Error rates measured live with confidence bars, beside theory and the Shannon limit',
      'A surface code with an exact matching decoder, and its threshold measured on the page',
    ],
    pages: ERROR_CORRECTING_CODES_PAGES,
  },
  {
    id: 'fast-multiplication',
    title: 'Fast Multiplication',
    description: 'How little work multiplying can take, from Karatsuba’s three products and Strassen’s seven to tensors, computer searches and the 2026 claim that the exponent of matrix multiplication is exactly 9/4',
    longDescription:
      'Count digit products and save one in four, multiply numbers through their values, drag two maps of the plane and turn the cube of products in 3D, check Strassen’s seven products on your own numbers and race them against the ordinary method in your browser, '
      + 'build a scheme of your own and have it solved exactly, walk from eight products to seven by hand, watch a random search rediscover Strassen, take the multiplication tensor apart in 3D, play the tensor game that AlphaTensor learned, come as close as you like to '
      + 'impossible schemes, propose schemes nobody has found, tune the laser method, '
      + 'pack products with a vanishing ε towards 9/4, weigh the evidence for each half of ω = 9/4 on a status board, simulate a cache, count triangles in a network you draw, and zoom through every record for ω from 1969 to 2026.',
    accentColor: 'rose',
    features: [
      'Every scheme checked exactly against the multiplication tensor, including published ones for sizes up to 5 × 5 × 5',
      'A workbench where you choose the products and a solver finds whether they make a scheme',
      'The tensor game AlphaTensor played, for 2 × 2 matrices, and a flip-graph search that finds 23 products for 3 × 3 in your browser',
      'A complete check that six products can never do a 2 × 2 product modulo 2',
      'Real timings of Strassen against the ordinary method, measured on your machine, with every answer checked',
      'Every record for ω from Strassen (1969) to the 2026 claims of 9/4, with its source, and a status board for what is refereed and what is not',
    ],
    pages: FAST_MULTIPLICATION_PAGES,
  },
  {
    id: 'theory-of-computation',
    title: 'Theory of Computation',
    description: 'What can a machine compute at all? Finite automata, regular expressions, grammars and stacks, Turing machines, the Church\u2013Turing thesis, the lambda calculus, universal machines, the halting problem, Rice\u2019s theorem, undecidable puzzles, busy beavers, tiny universal systems, Kolmogorov complexity and what lies beyond',
    longDescription:
      'Build finite automata by tapping, determinise them and watch the 2\u207f blow-up, minimise them, and turn regular expressions into machines and back. Play the pumping lemma against your own machine, parse with CYK and watch a stack, '
      + 'step Turing machines through their tapes and edit their rules, compute one function five ways, reduce lambda terms step by step, run a universal machine on an encoded one, build the machine that defeats any halting checker, '
      + 'search Post\u2019s dominoes, enumerate every small busy beaver and run BB(5) to its 47,176,870th step, browse all 256 elementary cellular automata, compress strings as a bound on their complexity, and climb the arithmetical hierarchy.',
    accentColor: 'teal',
    features: [
      'Every machine runs live: automata, grammars, stacks, Turing machines, counter machines, lambda terms, combinators, tag systems and cellular automata',
      'Editors for automata and machines that work by tap, mouse or keyboard, with presets to load',
      'The subset construction, minimisation, Thompson\u2019s construction and state elimination, all computed',
      'The halting problem\u2019s diagonal built against the checker you choose, and undecidable puzzles searched until they give up',
      'From Hilbert\u2019s Entscheidungsproblem (1928) through Church and Turing (1936) to BB(5) (2024)',
    ],
    pages: THEORY_OF_COMPUTATION_PAGES,
  },
  {
    id: 'computational-complexity',
    title: 'Computational Complexity',
    description: 'Why some problems seem to need exponential time \u2014 SAT, smarter search, reductions, P vs NP, the Exponential Time Hypothesis, and the 2026 case against it',
    longDescription:
      'One puzzle \u2014 set the switches so every clause is happy \u2014 and the theory of hardness grows out of it. '
      + 'Watch random 3-SAT fall off a cliff near 4.27 clauses per variable, race backtracking against Schöning\u2019s random walk, '
      + 'turn formulas into graphs, map P, NP and their neighbours, follow ETH and SETH down to edit distance, '
      + 'and weigh two Lean-checked proofs of October 2026, not yet refereed, that ETH is false.',
    accentColor: 'fuchsia',
    features: [
      'A switchboard of clauses that light up as you satisfy them',
      'The random 3-SAT phase transition, measured live',
      'A DPLL search tree pruned by unit propagation',
      'Formulas turned into graphs, solutions into vertex sets',
      'Split-and-list: from SAT to orthogonal vectors',
      'Where the claimed 2026 bound finally beats 2\u207f',
    ],
    pages: COMPLEXITY_PAGES,
  },
  {
    id: 'reinforcement-learning',
    title: 'Reinforcement Learning',
    description: 'How agents learn from reward \u2014 bandits, Markov decision processes, Bellman equations, TD learning, policy gradients, deep Q-learning, planning, and learning rewards from human preferences',
    longDescription:
      'Agents that learn live in your browser. Race bandit algorithms, raise a landscape of values out of a gridworld, '
      + 'watch Q-learning and SARSA take different paths past a cliff, balance a pole with a network trained by policy gradients, '
      + 'see a DQN learn a game from pixels, play Connect Four against Monte Carlo tree search, '
      + 'and teach a reward model your own preferences.',
    accentColor: 'orange',
    features: [
      'Slot machines you play against UCB and Thompson sampling',
      'Value iteration rising out of a gridworld in 3D',
      'Q-learning and SARSA side by side on the cliff',
      'CartPole trained by policy gradients in the browser',
      'Monte Carlo tree search playing Connect Four against you',
      'A reward model learned from your own preferences',
    ],
    pages: RL_PAGES,
  },
  {
    id: 'langlands-program',
    title: 'The Langlands Program',
    description: 'A bridge between equations and symmetric functions \u2014 reciprocity laws, modular forms, elliptic curves, L-functions, Galois representations, functoriality, and the geometric Langlands proof',
    longDescription:
      'Count the solutions of an equation modulo every prime, then find the same numbers hiding in an infinite product. '
      + 'Watch the roots of x\u00b3 \u2212 x \u2212 1 obey a modular form, check the modularity theorem prime by prime, '
      + 'find the zeros of an elliptic curve\u2019s L-function, see the Sato\u2013Tate semicircle fill in, '
      + 'and follow the program from Langlands\u2019s 1967 letter to the theorems of the 2020s.',
    accentColor: 'violet',
    features: [
      'Two machines, one output: point counts against q-series',
      'A reciprocity law for a cubic, read off an infinite product',
      'Hecke operators acting on Ramanujan\u2019s \u0394',
      'Zeros of an elliptic curve L-function, located live',
      'The Sato\u2013Tate semicircle filling in prime by prime',
      'Root systems and their Langlands duals',
    ],
    pages: LANGLANDS_PAGES,
  },
  {
    id: 'statistics',
    title: 'Statistics',
    description: 'Learning from data that could have come out differently \u2014 sampling, estimation, confidence intervals, hypothesis tests, p-hacking, regression, causation, experiments, and Bayesian inference',
    longDescription:
      'Every idea is shown by running the experiment thousands of times. Watch a hundred confidence intervals try to catch the truth, '
      + 'shuffle labels to build a p-value, p-hack your way to a false discovery, drag a point and swing a regression line, '
      + 'untangle Simpson\u2019s paradox in the Berkeley admissions data, and let a Markov chain explore a posterior.',
    accentColor: 'teal',
    features: [
      'A hundred confidence intervals chasing one true value',
      'Permutation tests built by shuffling the labels',
      'A p-hacking machine that finds effects in pure noise',
      'Regression lines you can pull about by a single point',
      'Simpson\u2019s paradox in the 1973 Berkeley admissions',
      'A Metropolis sampler exploring a posterior live',
    ],
    pages: STATISTICS_PAGES,
  },
  {
    id: 'p-versus-np',
    title: 'P versus NP',
    description: 'If a solution can be checked quickly, can it be found quickly? \u2014 Turing machines, the Cook\u2013Levin theorem, circuits, the barriers, randomness, interactive proofs, PCP, cryptography, and quantum computing',
    longDescription:
      'The most famous open problem in computer science, taken apart piece by piece. Program a Turing machine and compile its run into a logic formula, '
      + 'find the smallest circuit for every small function, build an oracle world where P and NP differ, catch a lying prover with the sum-check protocol, '
      + 'prove you know a colouring without revealing it, and tour the five worlds we might be living in.',
    accentColor: 'indigo',
    features: [
      'A Turing machine compiled into a SAT formula and solved',
      'The smallest circuit for every function of four inputs',
      'Oracle worlds where P = NP and where it does not',
      'The sum-check protocol catching a cheating prover',
      'A zero-knowledge proof you can run both sides of',
      'Shor and Grover simulated amplitude by amplitude',
    ],
    pages: PNP_PAGES,
  },
  {
    id: 'quantum',
    title: 'Quantum Computing',
    description: 'Qubits, gates and entanglement, up to the algorithms of Grover and Shor',
    longDescription:
      'What a computer made of qubits can do. Turn a qubit on the Bloch sphere in 3D, build quantum circuits by drag and drop, test entangled pairs against Bell\'s inequality, watch Grover\'s search amplify the right answer, and factor a number with Shor\'s algorithm.',
    accentColor: 'cyan',
    features: [
      'Double-slit experiment simulation',
      'Interactive 3D Bloch sphere',
      'Drag-and-drop quantum circuit builder',
      'Grover\'s search amplitude visualization',
      'Shor\'s algorithm period finding',
    ],
    pages: QUANTUM_PAGES,
  },
  {
    id: 'quantum-field-theory',
    title: 'Quantum Field Theory',
    description: 'The framework behind the Standard Model, built to be run \u2014 fields from oscillators, the path integral, Feynman diagrams, renormalisation, gauge symmetry, confinement, anomalies, and Hawking radiation',
    longDescription:
      'Every idea is a computation. Sample the vacuum of a field and measure its correlations, recover energy levels from random paths, '
      + 'generate Feynman diagrams and check their sum against the exact answer, tame an infinity by renormalising it, '
      + 'simulate a lattice gauge theory until it confines, and count the particles an accelerating observer sees in empty space.',
    accentColor: 'violet',
    features: [
      'A vacuum you can sample and a Casimir force you can compute',
      'Energy levels and tunnelling from a Monte Carlo path integral',
      'Feynman diagrams generated, counted and summed against the exact answer',
      'A divergent prediction renormalised in front of you',
      'A lattice gauge theory simulated until quarks confine',
      'Particle creation by an expanding universe and an accelerating observer',
    ],
    pages: QFT_PAGES,
  },
  {
    id: 'riemann-hypothesis',
    title: 'Riemann Hypothesis',
    description: 'Proved in November 2026 by Levent Alpöge, working with Claude, after 167 years, and computed here \u2014 primes, the zeta function, its zeros found in your browser, the explicit formula, equivalent forms, why the evidence was never the proof, and what the theorem says',
    longDescription:
      'The Riemann hypothesis was proved in November 2026, 167 years after Riemann posed it, by Levent Alpöge, working with the AI system Claude, as a Lean proof released on 20 November that the Lean FRO and the Mathlib Initiative certified the next day. This module follows it from the question it answers to the proof. Count the primes, continue the zeta function across the plane, '
      + 'find its zeros yourself and rebuild the primes from them, move a zero off the line to see what the theorem rules out, '
      + 'check the zeros up to a height you choose, test its disguises, and see a setting where it was a theorem long before 2026.',
    accentColor: 'fuchsia',
    features: [
      'Zeros of the zeta function found live in the browser',
      'The staircase of primes rebuilt from zeros, one wave at a time',
      'A zero you can drag off the critical line to see what breaks',
      'Turing\u2019s method: how the hypothesis was checked up to a chosen height before the proof',
      'Equivalent forms tested on Möbius sums, Farey fractions and divisor sums',
      'Curves over finite fields, where the hypothesis was proved first',
      'What the machine-checked proofs of 2026 settle, for zeta and its relatives, and what they leave open',
    ],
    pages: RIEMANN_PAGES,
  },
  {
    id: 'classical-mechanics',
    title: 'Classical Mechanics',
    description: 'How things move and why \u2014 motion, Newton\u2019s laws, energy, momentum, rotation, oscillations, orbits, least action, phase space and chaos, every one a simulation you run',
    longDescription:
      'The foundation under the rest of physics, built from simulations. Launch projectiles, push blocks and crash carts, trade kinetic for potential energy on a track you draw, '
      + 'spin up by pulling in your arms, drive a pendulum into resonance, throw a moon into orbit and check Kepler\u2019s laws, '
      + 'then bend a path by hand to find the one nature takes and watch a double pendulum become unpredictable.',
    accentColor: 'orange',
    features: [
      'Projectiles, ramps and collisions simulated with the conserved quantities on screen',
      'A track you draw, with kinetic and potential energy trading places',
      'Orbits you throw, checked against Kepler\u2019s three laws',
      'A path you bend by hand to find the one of least action',
      'Phase space, where a blob of states keeps its area for ever',
      'Double pendulums released a hair apart, and how fast a forecast is lost',
    ],
    pages: MECHANICS_PAGES,
  },
  {
    id: 'thermodynamics',
    title: 'Thermo\u00addynamics',
    description: 'Heat, work, entropy and temperature from the motion of many particles \u2014 gases, engines, the second law, Maxwell\u2019s demon, phase changes, the Ising model and quantum gases',
    longDescription:
      'Thermodynamics and statistical mechanics from the particles up. Fill a box with a gas and measure its pressure, drive a Carnot engine by hand, count arrangements until the second law becomes obvious, '
      + 'reverse every velocity to unmix a gas, run Maxwell\u2019s demon and pay for its memory, '
      + 'then boil and freeze a fluid of sticky particles, cool a grid of magnets through its critical point and find the colour of hot things.',
    accentColor: 'rose',
    features: [
      'A simulated gas whose pressure, temperature and speeds are measured, not assumed',
      'A piston you drive round a cycle, against the limit Carnot found',
      'Entropy counted arrangement by arrangement until the second law appears',
      'A gas that unmixes when every velocity is reversed',
      'Maxwell\u2019s demon, the Szilard engine and the cost of forgetting',
      'Boiling, freezing, magnets at their critical point, and the light of hot things',
    ],
    pages: THERMO_PAGES,
  },
  {
    id: 'waves-and-optics',
    title: 'Waves and Optics',
    description: 'Sound, light, ripples and strings all obey the same mathematics \u2014 oscillations and resonance, travelling and standing waves, sound and the Doppler effect, interference, diffraction, lenses, rainbows, the blue sky, polarisation, the speed of light and the quantum',
    longDescription:
      'Every wave here is computed live. Swing a pendulum at any angle against its exact period, build a resonance curve by driving an oscillator, and watch two coupled pendulums trade their energy. '
      + 'Shake a string solved by finite differences, pluck it and compare with its Fourier series, hear beats and a Doppler siren, and draw walls in a ripple tank. '
      + 'Measure fringe spacing behind two slits, light a soap film, resolve two stars with an Airy disc, trace rays through lenses and raindrops to the rainbow\u2019s 42\u00b0, '
      + 'compute the sky\u2019s blue from Rayleigh scattering, stack polarisers, step Maxwell\u2019s equations on a grid, and build a double-slit pattern one particle at a time.',
    accentColor: 'fuchsia',
    features: [
      'Strings and ripple tanks solved by finite differences, with the Courant condition enforced and energy checked',
      'Resonance curves, Q factors and normal modes measured from simulations and checked against exact solutions',
      'Interference and diffraction added up from Huygens\u2019 wavelets and checked against sinc\u00b2 and the Airy pattern',
      'Rays traced exactly through lenses, mirrors, prisms, fibres and raindrops, using measured refractive indices of water and glass',
      'The colour of the sky and the setting Sun computed from Rayleigh scattering',
      'From Hooke and Huygens through Young, Fresnel and Maxwell to single photons, electrons and atoms',
    ],
    pages: WAVES_AND_OPTICS_PAGES,
  },
  {
    id: 'black-holes',
    title: 'Black Holes',
    description: 'What a black hole is, how one would look up close, and how we know they exist \u2014 horizons, orbits, bent light, a live ray tracer, spin, formation, the first photographs, colliding holes, Hawking radiation and the information paradox',
    longDescription:
      'Every effect here is computed from the geometry. Drop a probe towards the horizon and compare its clock with yours, throw orbits that precess and plunge, and steer light round the photon sphere. '
      + 'Fly towards a black hole in a ray tracer that integrates the path of light for every pixel, with a glowing disk whose redshift and beaming come from the gas\u2019s motion. '
      + 'Weigh the Milky Way\u2019s black hole from the real orbit of the star S2, rebuild an Event Horizon Telescope image from sparse samples, fit the chirp of the first gravitational waves, '
      + 'and follow Hawking radiation to the information paradox and the Page curve.',
    accentColor: 'teal',
    features: [
      'A WebGL ray tracer integrating null geodesics per pixel, checked against the same integrator on the CPU',
      'An accretion disk with Page\u2013Thorne temperatures, gravitational redshift and Doppler beaming',
      'Orbits, precession, the ISCO and the photon sphere integrated live and checked against exact results',
      'The real orbit of S2 fitted to weigh Sagittarius A*, and the real GW150914 strain fitted for its chirp mass',
      'Event Horizon Telescope coverage and image reconstruction, Kerr shadows from Bardeen\u2019s formula',
      'Hawking evaporation, black-hole entropy and Page curves measured on random quantum states',
    ],
    pages: BLACK_HOLES_PAGES,
  },
  {
    id: 'geometry',
    title: 'Geometry and Trigonometry',
    description: 'The plane geometry of Euclid and the trigonometry built on it \u2014 constructions, similarity, Pythagoras, circles, area, sine and cosine, triangles, conic sections and the parallel postulate',
    longDescription:
      'Euclid\u2019s geometry and the trigonometry built on it, as figures you drag. Construct with straightedge and compass, slide the pieces of proofs of Pythagoras\u2019 theorem, trap \u03c0 between polygons, '
      + 'unroll the unit circle into sine waves, measure the Earth from a shadow, slice a cone into its four curves, '
      + 'and draw triangles on a globe to see what the parallel postulate decides.',
    accentColor: 'blue',
    features: [
      'Straightedge-and-compass constructions that hold while you drag them',
      'Proofs of Pythagoras\u2019 theorem whose pieces slide into place',
      'Sine and cosine traced live from a point going round a circle',
      'Triangles solved by the laws of sines and cosines, ambiguous case included',
      'The size of the Earth from a shadow, as Eratosthenes found it',
      'Triangles on a page and on a globe, and what their angles add up to',
    ],
    pages: GEOMETRY_PAGES,
  },
  {
    id: 'hodge-conjecture',
    title: 'Hodge Conjecture',
    description: 'The Millennium problem about which holes in a shape made of equations are traced by smaller shapes made of equations \u2014 holes and loops, harmonic forms, the Hodge decomposition, complex structure, the Hodge diamond, algebraic cycles and where it stands',
    longDescription:
      'One of the seven Millennium Prize problems, and still open. Count the holes in surfaces of any genus and the loops round them, integrate flows that see only the holes, '
      + 'let heat flow find the harmonic form in each class and split any flow into three parts, turn harmonic forms by a right angle to find the complex structure, '
      + 'fill in Hodge diamonds, count the curves on a product of elliptic curves as the lattices move, and see what is proved, what is claimed and what is open.',
    accentColor: 'cyan',
    features: [
      'Loops round the holes of surfaces of any genus, found by the computer',
      'Heat flow that settles on the harmonic form, as Hodge proved',
      'Any flow on a closed surface split into gradient, rotation and harmonic parts',
      'Hodge diamonds of curves, K3 surfaces, the quintic threefold and products',
      'Curve classes on a product of elliptic curves, counted as the lattices move',
      'What is proved, what 2026 preprints claim, and what is still open',
    ],
    pages: HODGE_PAGES,
  },
  {
    id: 'yang-mills',
    title: 'Yang\u2013Mills and the Mass Gap',
    description: 'The Millennium problem about the quantum fields behind the nuclear forces \u2014 gauge symmetry, connections and curvature, Aharonov\u2013Bohm, non-abelian fields, instantons, mass gaps, axioms, lattice gauge theory, confinement, asymptotic freedom, exact two-dimensional theory, glueballs and where it stands',
    longDescription:
      'One of the seven Millennium Prize problems: does quantum Yang\u2013Mills theory exist as rigorous mathematics in four dimensions, and is there a least energy above the vacuum? Turn phases one site at a time, draw loops and measure their curvature, '
      + 'send an electron wave past a hidden solenoid, collide waves that scatter each other, cool a random field until instantons appear, solve chains with and without a gap, and run a real SU(2) lattice gauge theory Monte Carlo in the browser. '
      + 'Check it against exact formulas, expansions and published tables, measure a glueball mass yourself, and read a dated status board that separates what is proved, what is claimed and what is open.',
    accentColor: 'orange',
    features: [
      'A live SU(2) lattice gauge theory in two, three and four dimensions',
      'The Aharonov\u2013Bohm effect from a wave that never touches the magnetic field',
      'Instantons integrated numerically, and found by cooling a random field',
      'Wilson loops, the area law and the force between charges, against expansions',
      'A glueball mass measured in the browser and compared with published values',
      'A status board for December 2026, with every claim sourced and labelled',
    ],
    pages: YANG_MILLS_PAGES,
  },
  {
    id: 'birch-swinnerton-dyer',
    title: 'Birch and Swinnerton-Dyer',
    description: 'The Millennium problem about the rational points on elliptic curves and the function that counts them modulo primes \u2014 congruent numbers, chords and tangents, generators and torsion, point counts and the L-function, heights, periods, the full formula, Sha, Heegner points and where it stands',
    longDescription:
      'One of the seven Millennium Prize problems, with a computer-checked proof of its first part posted in December 2026 and the full formula still open. Turn right triangles into points on a curve, add points by chords and tangents in exact fractions, find generators and points of finite order, '
      + 'count points modulo primes and rerun the 1960s experiment, build the L-function and watch it vanish at the centre, measure points by their heights, compute the real period by Gauss\u2019s mean, '
      + 'put every term of the formula together and see the order of Sha come out a perfect square, build a rational point from a modular form, and see what is proved, what is claimed and what is open.',
    accentColor: 'amber',
    features: [
      'Right triangles with rational sides turned into points on a curve',
      'Chords and tangents in exact fractions that grow at every step',
      'Point counts modulo primes and the experiment Birch and Swinnerton-Dyer ran',
      'The L-function computed from point counts, vanishing to the order of the rank',
      'Every term of the formula computed, with Sha coming out a perfect square',
      'A rational point built from a modular form, as Gross and Zagier did',
    ],
    pages: BSD_PAGES,
  },
  {
    id: 'navier-stokes',
    title: 'Navier\u2013Stokes Problem',
    description: 'The Millennium problem about whether smooth fluid flows stay smooth for ever \u2014 the equations term by term, vorticity and stretching, energy, scaling and criticality, the 2D theorem, weak solutions, partial regularity, turbulence, Burgers, Euler singularities, Tao\u2019s averaged equations, non-uniqueness and where it stands',
    longDescription:
      'One of the seven Millennium Prize problems: can a smooth flow of an incompressible fluid in three dimensions develop a singularity in finite time? Stir a real Navier\u2013Stokes solver and switch its terms on and off, shed vortices behind a cylinder, '
      + 'stretch a vortex tube, check the energy identity and the scaling symmetry on live flows, measure Ladyzhenskaya\u2019s inequality, build Leray\u2019s weak solutions from truncated flows, count the parabolic dimension of candidate singular sets, '
      + 'measure the \u22125/3 law in a shell model, steepen Burgers waves into shocks, blow up one-dimensional Euler models, empty energy into infinitely many scales in finite time, and read a dated board of the 2026 blow-up claims.',
    accentColor: 'violet',
    features: [
      'A pseudo-spectral Navier\u2013Stokes solver you stir, with each term switched on and off',
      'Vortex shedding behind a cylinder, with the Strouhal number measured live',
      'Energy, enstrophy and scaling checked to many digits on running flows',
      'Shocks in Burgers\u2019 equation and blow-up in one-dimensional Euler models, against exact solutions',
      'Kolmogorov\u2019s \u22125/3 law and a dyadic cascade that reaches infinitely small scales in finite time',
      'From Leray (1934) through Caffarelli\u2013Kohn\u2013Nirenberg and Tao to the 2026 blow-up claims, with a dated status board',
    ],
    pages: NAVIER_STOKES_PAGES,
  },
  {
    id: 'cryptography',
    title: 'Cryptography',
    description: 'Making and breaking codes, with every cipher running live and every attack breaking something \u2014 substitution and Vigen\u00e8re ciphers, the one-time pad, AES and its modes, hashing, Diffie\u2013Hellman, RSA and factoring, elliptic curves, zero knowledge, the quantum threat and lattices',
    longDescription:
      'Break a substitution cipher by counting letters and a Vigen\u00e8re cipher by the index of coincidence, reuse a one-time pad and watch both messages fall out, step through AES round by round on official test vectors, '
      + 'see an image survive bad encryption and decrypt a message through a padding oracle, find hash collisions by the birthday bound, agree a key in public and break it in weak groups, make and break RSA keys, '
      + 'race factoring algorithms, sign with elliptic curves and recover a key from a reused nonce, prove a secret without revealing it, find a period the way Shor\u2019s algorithm does, and encrypt with noisy lattices.',
    accentColor: 'emerald',
    features: [
      'Classical ciphers broken live by letter statistics',
      'AES and SHA-256 computed round by round on official test vectors',
      'Real attacks: nonce reuse, padding oracles, birthday collisions, length extension',
      'Diffie\u2013Hellman, RSA and elliptic curves made, used and broken at small sizes',
      'Zero-knowledge proofs you can try to cheat',
      'The quantum threat and the lattice cryptography replacing RSA',
    ],
    pages: CRYPTOGRAPHY_PAGES,
  },
  {
    id: 'poincare-conjecture',
    title: 'Poincaré Conjecture',
    description: 'Every simply connected closed 3-manifold is the 3-sphere \u2014 loops and surfaces, the fundamental group, the 3-sphere, Poincar\u00e9\u2019s homology sphere, Thurston\u2019s eight geometries, Ricci flow with surgery and Perelman\u2019s proof',
    longDescription:
      'Lasso a sphere and a doughnut, glue polygons into every closed surface and read off their fundamental groups, fly through the 3-sphere, build Poincar\u00e9\u2019s dodecahedral homology sphere and count its 120 symmetries, '
      + 'make 3-manifolds by gluing and surgery, see why higher dimensions were settled first, fly through flat, spherical and hyperbolic 3-manifolds from the inside, '
      + 'and follow Hamilton\u2019s Ricci flow, its singularities and Perelman\u2019s surgery to the end of a century-old problem.',
    accentColor: 'rose',
    features: [
      'Closed surfaces glued from words, classified live',
      'Fundamental groups computed, including the binary icosahedral group of order 120',
      'Fly-throughs of the 3-sphere and of flat, spherical and hyperbolic 3-manifolds',
      'Ricci flow on rotationally symmetric shapes, neckpinches and surgery',
      'The figure-eight knot complement built from ideal tetrahedra and its hyperbolic volume',
    ],
    pages: POINCARE_PAGES,
  },
  {
    id: 'abc-conjecture',
    title: 'abc Conjecture',
    description: 'a + b = c and the primes that divide them \u2014 the radical, quality and hits, every hit up to a million, Mason\u2013Stothers for polynomials, Fermat, perfect powers, the Frey curve and Szpiro, Wieferich primes, the proved bounds, the search, the exceptional set, Mochizuki\u2019s claim and where it stands',
    longDescription:
      'Add two numbers and factor all three, find every abc hit up to a million in the browser and recompute the table of record triples, double an exponent to make hits forever, '
      + 'prove the polynomial version and get Fermat for polynomials free, see why abc settles Fermat for large exponents, compute the Frey curve\u2019s discriminant and conductor by Tate\u2019s algorithm, '
      + 'hunt Wieferich primes, set the proved bounds against the data, count the exceptional triples against the 2024\u20132026 theorems, follow the inter-universal Teichm\u00fcller dispute, and see where the two Lean proofs of December 2026 stand.',
    accentColor: 'violet',
    features: [
      'Every abc hit up to two million found live, and the published counts matched up to a million',
      'The 241 known triples of quality above 1.4, each radical and quality recomputed in BigInt',
      'Mason\u2013Stothers for polynomials with the Wronskian proof step by step',
      'Frey curves with discriminant and conductor from Tate\u2019s algorithm, and Szpiro ratios',
      'Wieferich prime search, proved bounds on a log scale, and the exceptional set counted against recent preprint bounds',
    ],
    pages: ABC_PAGES,
  },
  {
    id: 'fermats-last-theorem',
    title: 'Fermat\u2019s Last Theorem',
    description: 'Why two cubes never add to a cube \u2014 near misses, infinite descent, Eisenstein integers, Sophie Germain, congruences, Lam\u00e9 and Kummer, regular primes, rational points, elliptic curves and modular forms, the Frey curve, Wiles, Beal and the proofs checked by computer',
    longDescription:
      'Scan powers for near misses and expose a sum that fools a calculator, step down Fermat\u2019s own descent, factor in the Eisenstein integers, run Sophie Germain\u2019s test on auxiliary primes, '
      + 'watch congruences fail, compute Bernoulli numbers and the class number of 23, match elliptic curves with modular forms, build a Frey curve and strip its level down to 2, take a link out of the 1995 proof, '
      + 'and feed steps to a small proof checker.',
    accentColor: 'emerald',
    features: [
      'Fermat\u2019s descent for fourth powers, run on exact numbers of any size',
      'Sophie Germain\u2019s two conditions tested live for any odd prime below 200',
      'Bernoulli numbers in exact arithmetic, regular primes and relative class numbers',
      'Point counts on elliptic curves matched against eta products, computed separately',
      'Frey curves, level lowering and the holes of X\u2080(N), from solution to contradiction',
    ],
    pages: FERMAT_PAGES,
  },
  {
    id: 'twin-primes',
    title: 'Twin Primes',
    description: 'Primes two apart and the conjecture that they never run out \u2014 counting twins against Hardy\u2013Littlewood, the twin prime constant, Brun\u2019s constant, sieves and the parity problem, Chen\u2019s theorem, admissible tuples, Zhang and Maynard\u2013Tao, gaps large and small, record twins, function fields and where it stands',
    longDescription:
      'Light up the twin primes and see why they sit at 6n \u00b1 1, count them live to a hundred million against the Hardy\u2013Littlewood prediction and the published counts to 10\u00b9\u2079, build the twin prime constant from local factors, '
      + 'sum Brun\u2019s constant and meet the Pentium bug, run the sieves and watch the parity problem stop them, find Chen primes, check admissible tuples, follow Zhang\u2019s 70 million down to 246 with a live variational problem, '
      + 'chart gaps and jumping champions, test record candidates in BigInt, count twin polynomials over finite fields, and see which of the bounds claimed since 2026 have been checked.',
    accentColor: 'purple',
    features: [
      'Every twin pair up to 10\u2078 counted live, matching the published counts, against Hardy\u2013Littlewood to 10\u00b9\u2079',
      'The twin prime constant built from local factors, and Brun\u2019s constant summed and extrapolated',
      'Sieves, the parity problem and Chen primes, each computed in the browser',
      'Admissibility checks for the width-246 tuple and the 2026 tuples, and a live Maynard variational problem',
      'Proth and Lucas\u2013Lehmer\u2013Riesel tests in BigInt, and twin irreducible polynomials over finite fields',
    ],
    pages: TWIN_PRIMES_PAGES,
  },
  {
    id: 'goldbach-conjecture',
    title: 'Goldbach\u2019s Conjecture',
    description: 'Is every even number above 2 a sum of two primes? Goldbach\u2019s comet, the Hardy\u2013Littlewood prediction, computer checks to 4 \u00d7 10\u00b9\u2078, the three-primes theorem, the circle method, Chen\u2019s theorem, rare exceptions, the parity barrier, sums of a few primes, polynomial cousins and where it stands',
    longDescription:
      'Split any even number and read what Goldbach and Euler wrote in 1742, count every pair of primes by adding and by Fourier transform, zoom into the comet and fold its bands onto one curve, replace the primes by coin flips, multiply up the singular series, split numbers with twenty digits, '
      + 'send the primes round a circle and see why the arcs prove the theorem for three primes and not for two, run Chen\u2019s weights, meet two worlds that no sieve can tell apart, add sets the way Schnirelmann did, split Gaussian integers and polynomials, and read a dated status board for December 2026.',
    accentColor: 'orange',
    features: [
      'Exact counts of prime pairs by two independent methods, and splits of numbers with up to 60 digits',
      'Goldbach\u2019s comet, zoomable and coloured by remainders, with the Hardy\u2013Littlewood prediction computed over it',
      'A circle method lab where you choose the major arcs and see what they prove for two and for three primes',
      'Chen\u2019s weights, the parity barrier and exceptional sets, computed on real numbers',
      'A dated status board covering Helfgott\u2019s theorem, GRH and the preprints of 2026',
    ],
    pages: GOLDBACH_CONJECTURE_PAGES,
  },
  {
    id: 'diophantine-approximation',
    title: 'Diophantine Approximation',
    description: 'How closely fractions can approach an irrational number \u2014 Dirichlet, continued fractions, Farey sequences and Ford circles, Hurwitz and the Markov numbers, Liouville numbers, Thue\u2013Siegel\u2013Roth, ineffectivity, Thue equations, Baker\u2019s linear forms in logarithms, the subspace theorem, irrationality measures, the metric theory, Littlewood\u2019s conjecture and where it stands',
    longDescription:
      'Sweep the denominators and watch |\u03b1 \u2212 p/q| against 1/q\u00b2, expand \u03c0, e and \u221b2 into continued fractions in exact BigInt arithmetic, walk the Stern\u2013Brocot tree and the Ford circles, climb the tree of Markov triples to the Lagrange spectrum, build Liouville numbers, '
      + 'count the solutions of |\u03b1 \u2212 p/q| < q^(\u2212\u03bc) for \u221b2 out to 10\u00b9\u2070\u2070, see why Roth\u2019s theorem cannot find its last exception, solve Thue equations completely, cut Baker\u2019s bounds down by continued fractions, reduce lattices for simultaneous approximation, '
      + 'run Ap\u00e9ry\u2019s sequences for \u03b6(3), sample random reals against Khintchine and Gauss\u2013Kuzmin, chase Littlewood\u2019s product, and read the December 2026 Lean proofs of effective Roth, Ridout and subspace theorems, checked by computer and not yet refereed.',
    accentColor: 'teal',
    features: [
      'Constants to hundreds of certified digits in BigInt, with continued fractions checked against the OEIS',
      'Farey sequences, Ford circles, the Stern\u2013Brocot tree and the tree of Markov triples, drawn live',
      'The exponent race from Liouville to Roth, counted live for \u221b2 and other algebraic numbers',
      'Thue equations solved completely, Baker\u2013Davenport reduction and LLL lattice reduction in the browser',
      'Ap\u00e9ry\u2019s proof that \u03b6(3) is irrational, the metric theory sampled, and a dated status board',
    ],
    pages: DIOPHANTINE_PAGES,
  },
  {
    id: 'skolem-problem',
    title: 'The Skolem Problem',
    description: 'Does an integer linear recurrence ever hit zero? Published methods stop at order 4, and a Lean proof of December 2026 covers every order \u2014 zero searches, characteristic roots, the Skolem\u2013Mahler\u2013Lech theorem and its p-adic proof, dominant roots, Baker\u2019s theorem and orders up to four, the order-five wall, counting zeros, positivity, matrix orbits, loop termination, certificates and where it stands',
    longDescription:
      'Build a recurrence and search millions of terms for a zero, find its characteristic roots and closed form, detect root-of-unity ratios exactly and split the zeros into arithmetic progressions, turn each residue class into a p-adic analytic function and count its zeros with Strassmann\u2019s theorem, '
      + 'compute when a dominant root makes a sequence nonzero for good, see why Baker\u2019s theorem settles orders 3 and 4 and what stops it at order 5, recompute Berstel\u2019s six zeros and search every small order-3 recurrence, test positivity and the order-6 obstruction, '
      + 'iterate matrices towards hyperplanes, points and zero products, map which starting points make a linear loop terminate, build certificates that a list of zeros is complete, and read the December 2026 Lean proof of decidability at every order, checked by computer and not yet refereed.',
    accentColor: 'amber',
    features: [
      'Exact BigInt recurrences, with a modular search that proves the absence of zeros far beyond exact arithmetic',
      'Characteristic roots with exact multiplicities, closed forms, generating functions and an exact degeneracy test',
      'The p-adic proof computed: Strassmann bounds on every residue class and p-adic zeros read digit by digit',
      'Certificates that a zero set is complete, in the style of Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell',
      'Dominant roots, Baker\u2019s bounds, positivity, matrix orbits and loop termination, with a dated status board',
    ],
    pages: SKOLEM_PAGES,
  },
  {
    id: 'schanuels-conjecture',
    title: 'Schanuel’s Conjecture',
    description: 'Are e, π and their relatives as free of each other as they could possibly be? Algebraic numbers mapped as a sky, the great transcendence proofs run step by step, a machine that counts free numbers, relation hunting to 150 digits, and the Lean proof of December 2026',
    longDescription:
      'Fly through the algebraic numbers, run Hermite’s proof that e is transcendental and carry it over to π, test powers with the Gelfond–Schneider theorem and logarithms with Baker’s, learn to count how many numbers in a list are truly free, and work Schanuel’s inequality on lists you type. '
      + 'Climb towers of exponentials, hunt for relations with lattice reduction, bend a curve against the graph of the exponential function, find every number that is its own exponential, decide statements about real exponentials, meet periods and p-adic cousins, and read what was released in December 2026: a Lean proof, re-checked independently, not yet refereed.',
    accentColor: 'violet',
    features: [
      'The Schanuel machine: exact arithmetic in towers of exponentials and logarithms, with every bound and its reason',
      'A sky of algebraic numbers you can dive into for a hundred decimal places without ever landing on e',
      'Hermite’s and Lindemann’s arguments run with exact whole numbers',
      'A relation hunter that reduces lattices in the browser and says exactly what it has ruled out',
      'Zero tests, exponential roots and undecidability, with a dated status board for the 2026 proof',
    ],
    pages: SCHANUEL_PAGES,
  },
  {
    id: 'knot-theory',
    title: 'Knot Theory',
    description: 'Closed loops in space, up to deformation \u2014 knots that relax in 3D, diagrams and codes, Reidemeister moves, colourings, linking, Seifert surfaces, the Alexander, Jones and HOMFLY-PT polynomials, braids, knot groups, unknotting, slice and hyperbolic knots, knots in nature and where the subject stands',
    longDescription:
      'Grab a knot in 3D and let it relax under a charged-bead simulation that never lets strands pass through each other, project it to a diagram and read off its PD and Dowker\u2013Thistlethwaite codes, apply Reidemeister moves and simplify, browse all 2,977 prime knots up to 12 crossings from KnotInfo, '
      + 'colour arcs by hand and by numbers mod n, compute linking numbers by counting and by Gauss\u2019s integral, build Seifert surfaces and Seifert matrices, compute the Alexander, Conway, Jones and HOMFLY-PT polynomials and the signature live, wind torus knots and close braids, '
      + 'count representations of the knot group into S\u2083, S\u2084 and A\u2085, unknot by switching crossings, meet slice knots and Piccirillo\u2019s Conway knot theorem, build cables and Whitehead doubles, and read a dated status board for December 2026.',
    accentColor: 'cyan',
    features: [
      'A knot engine that recomputes every bundled KnotInfo invariant from the PD codes, for all 2,977 prime knots up to 12 crossings',
      'Charged-bead relaxation in 3D with a proof-carrying step limit, so strands never pass through each other',
      'Kauffman bracket by planar tangle contraction, Alexander polynomial by Fox calculus, HOMFLY-PT by the skein relation, signature by Gordon\u2013Litherland',
      'Seifert surfaces and matrices, braid closures, torus knots, cables, Whitehead doubles and representation counts into S\u2083, S\u2084 and A\u2085',
      'History from Gauss and Tait to Jones, Witten and Piccirillo, with a dated status board of open problems',
    ],
    pages: KNOT_THEORY_PAGES,
  },
  {
    id: 'kakeya-conjecture',
    title: 'The Kakeya Conjecture',
    description: 'How small can a set be that holds a unit needle pointing in every direction? Turning a needle, Pál\u2019s triangle, Besicovitch sets of zero area, Perron trees, dimension, tubes and the maximal function, finite fields and Dvir\u2019s polynomial proof, Fourier analysis, and the 2025 proof in three dimensions',
    longDescription:
      'Drag and rotate a needle and measure the area it sweeps, turn it inside Kakeya\u2019s deltoid and Pál\u2019s triangle, edit convex shapes and measure their chords in every direction, build Perron trees whose exact area shrinks while a unit segment survives in every direction, turn a needle in as little area as you like with Pál joins, '
      + 'compute box-counting dimensions with log\u2013log fits, thicken segments into \u03b4-tubes and run Córdoba\u2019s L\u00b2 argument, compute the Kakeya maximal function, grow bushes and hairbrushes in \u211d\u00b3, add and subtract slices, search for the smallest Kakeya sets over finite fields and run Dvir\u2019s polynomial proof, '
      + 'count joints and cap sets, defeat Fefferman\u2019s ball multiplier with Perron-tree rectangles, watch waves from the circle travel along tubes, meet Nikodym and Furstenberg sets, check the Convex Wolff Axioms on sticky tube families from the Wang\u2013Zahl proof, and read a dated status board for December 2026.',
    accentColor: 'fuchsia',
    features: [
      'Exact polygon unions by horizontal slabs, so every Perron-tree and tube area is computed, not drawn',
      'The deltoid (\u03c0/8), Pál\u2019s triangle (1/\u221a3) and Pál joins, with every needle motion computed exactly',
      'Kakeya sets over finite fields: exhaustive search for the smallest in the plane, and Dvir\u2019s polynomial argument by linear algebra mod q',
      'Córdoba\u2019s L\u00b2 bound, the Kakeya maximal function, bushes, hairbrushes and sums of slices, computed on the tubes you place',
      'From Kakeya (1917) and Besicovitch to Fefferman, Wolff, Bourgain, Dvir and the 2025 Wang\u2013Zahl proof, with a dated status board',
    ],
    pages: KAKEYA_CONJECTURE_PAGES,
  },
  {
    id: 'collatz-conjecture',
    title: 'The Collatz Conjecture',
    description: 'Halve it if even, triple it and add one if odd: does every start reach 1? Hailstone flights and records, the tree of all numbers, the 3/4 heuristic, Terras\u2019s parity vectors, the hunt for cycles, computer verification, other rules, FRACTRAN and undecidability, 2-adic and complex extensions, Tao\u2019s almost-all theorem, Benford\u2019s law, busy beavers and where it stands',
    longDescription:
      'Type any number and fly its hailstone orbit in exact BigInt arithmetic, recompute the delay and peak records against the OEIS tables, grow the tree of every number that reaches 1 and draw the Collatz coral, '
      + 'set random walks against real orbits and predicted stopping times against the data, check Terras\u2019s theorem that every parity pattern occurs exactly once, chase cycles through the continued fraction of log\u2082 3, '
      + 'run a chunked verifier with residue sieves and time it, find the cycles of 5n + 1 and 3n \u2212 1, run Conway\u2019s PRIMEGAME, follow the map through negative and 2-adic integers to the Collatz fractal, '
      + 'test Tao\u2019s almost-all theorem on real orbits, measure Benford\u2019s law in leading digits, run busy beaver machines and Antihydra, and read a dated status board for December 2026.',
    accentColor: 'blue',
    features: [
      'Hailstone orbits of numbers with hundreds of digits, computed exactly in BigInt',
      'Delay and peak records recomputed live in the browser and checked against the OEIS',
      'Terras\u2019s parity-vector bijection, the cycle bounds and the continued fraction of log\u2082 3, all computed',
      'A live verifier with residue-class sieves, 5n + 1, 3n \u2212 1, FRACTRAN and the Collatz fractal',
      'From Collatz (1937) through Terras, Conway, Lagarias and Tao to the busy beaver cryptids, with a dated status board',
    ],
    pages: COLLATZ_CONJECTURE_PAGES,
  },
  {
    id: 'coloring-the-plane',
    title: 'Coloring the Plane',
    description: 'How many colors do you need if points one unit apart may never match? The Hadwiger\u2013Nelson problem: the Moser spindle, seven colors on hexagons, de Grey\u2019s graph, SAT solvers and their proofs, measurable colorings, the 2026 Lean proof about five colors, other spaces, near misses and where it stands',
    longDescription:
      'Drop a unit stick on a painted plane, paint your own tiles while the page hunts for clashes, swing two diamonds into the Moser spindle, size Isbell\u2019s hexagons, build unit-distance graphs in exact square roots, prove that four colors are not enough with a solver in your browser, trim graphs and check certificates, '
      + 'throw a spindle at Croft\u2019s tortoises, color a circle where the axiom of choice makes the difference, work through two steps of the 2026 argument about five colors, walk on rational points, paint a sphere, and read a dated status board for the chromatic number of the plane.',
    accentColor: 'emerald',
    features: [
      'Unit-distance graphs in exact coordinates, from the Moser spindle to the 1,345 points of de Grey\u2019s M',
      'A clause-learning solver in a background worker that re-runs both computer steps of de Grey\u2019s proof',
      'A plane painter with seven color-blind-safe paints that finds two matching points one unit apart',
      'Proofs of impossibility to step through, damage and check',
      'A dated status board that keeps refereed results apart from the Lean proof of October 2026',
    ],
    pages: COLORING_THE_PLANE_PAGES,
  },
  {
    id: 'proof-assistants',
    title: 'Proof Assistants',
    description: 'How a computer checks a proof, and why you should or should not believe it: a working checker small enough to read, propositions as types, proofs as programs, induction, tactics, kernels, ways to cheat, real kernel bugs, wrong statements, Mathlib, provers, and the million-line Lean proofs of 2026',
    longDescription:
      'Write proofs in a small language and have them checked as you type, prove statements by moves while the proof is written beside you, run a proof as a program, and watch each rule of the kernel light up beside its own source code. '
      + 'Then try to break it: switch off one safeguard at a time and prove that 0 is 1, set two flawed checkers against each other, audit statements that say less than they seem to, explore the import map of Mathlib, train a small prover, and see what was checked in the giant proofs of 2026 and what was not.',
    accentColor: 'violet',
    features: [
      'A real proof checker in your browser, with a parser, an elaborator, a kernel and a second kernel written another way',
      'A proof board for logic and numbers, with any goal you type in',
      'Eight ways to cheat, with switches for the rules that stop them',
      'A map of all 8,791 files of Mathlib, with what each theorem rests on',
      'Dated records of the Lean kernel bugs and the million-line proofs of 2026',
    ],
    pages: PROOF_ASSISTANTS_PAGES,
  },
  {
    id: 'cellular-automata',
    title: 'Cellular Automata',
    description: 'How much can come out of a rule that fits on a postcard: the Game of Life, gliders, guns and a computer built from them, Hashlife, Rule 30, order and chaos, self-copying loops, sandpiles, spiral waves, traffic jams, fluids made of bits, reversible worlds, Lenia, neural automata, and what nobody can predict',
    longDescription:
      'Fly over an endless Game of Life and jump a million generations at a time, wire logic gates out of glider streams, and watch a machine made of 850 cells compute. '
      + 'Then change the rules: loops that breed and evolve, sand that finds the same pile in any order, a gas of single bits that sheds real vortices, a world that runs backwards exactly, smooth creatures that swim, and a picture that grows from one cell and heals when you tear it.',
    accentColor: 'amber',
    features: [
      'An unlimited Game of Life with Hashlife inside, from single cells to trillions of generations',
      'Logic gates and a working Rule 110 machine made of gliders, all run by the real rule',
      'A wind tunnel of ones and zeros with vortices, and its viscosity measured',
      'A solver that proves a pattern has no past',
      'A neural automaton trained for this site that regrows what you cut off',
    ],
    pages: CELLULAR_AUTOMATA_PAGES,
  },
] as const satisfies readonly MathModule[];

export type ModuleId = (typeof MATH_MODULES)[number]['id'];

export function isModuleId(id: string): id is ModuleId {
  return MATH_MODULES.some((m) => m.id === id);
}

export function getModule(id: ModuleId): MathModule {
  return MATH_MODULES.find((m) => m.id === id)!;
}

export function moduleRoute(id: ModuleId): string {
  return `/${id}`;
}

/** The title without the soft hyphens that only help the homepage cards wrap. */
export function plainTitle(module: MathModule): string {
  return module.title.replace(/­/g, '');
}

export function lessonCount(module: MathModule): number {
  return module.pages.length;
}

export function demoCount(module: MathModule): number {
  return module.pages.reduce((sum, page) => sum + page.demoCount, 0);
}

/** "24 interactive demos across 8 lessons", for overview-page metadata. */
export function moduleCountsText(id: ModuleId): string {
  const m = getModule(id);
  return `${demoCount(m)} interactive demos across ${lessonCount(m)} lessons`;
}
