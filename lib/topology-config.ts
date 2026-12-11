/**
 * Topology Module Configuration
 *
 * The fundamentals of topology: shapes up to continuous deformation. Every idea is computed live by
 * the library in lib/topology/: all topologies on a small set, closures and boundaries, continuity
 * checked as preimages of open sets, metrics and their balls, connected components, open covers and
 * finite subcovers, polygons glued by words and classified, charts and configuration spaces,
 * homotopies, fundamental groups with words reduced live, winding numbers, the Jordan curve theorem,
 * fixed-point theorems, strange spaces and topology at work.
 */
import type { LessonInfo } from './lesson-navigation';

export const TOPOLOGY_PAGES: LessonInfo[] = [
  {
    slug: 'basics',
    title: 'What Is Topology?',
    shortTitle: 'What Is Topology?',
    description:
      'Shapes up to continuous deformation: sort the letters of the alphabet by homeomorphism, scrub a real deformation of a mug into a doughnut, and use invariants to prove two shapes differ',
    demoCount: 3,
  },
  {
    slug: 'open-sets',
    title: 'Open Sets and Topological Spaces',
    shortTitle: 'Open Sets',
    description:
      'The axioms of a topology checked live as you build one on a few points, all 355 topologies on four points enumerated, closure, interior and boundary, and the Hausdorff property',
    demoCount: 3,
  },
  {
    slug: 'continuity',
    title: 'Continuity',
    shortTitle: 'Continuity',
    description:
      'From a draggable ε–δ game to “preimages of open sets are open”, checked on finite spaces and the line, and a continuous bijection from [0, 1) onto the circle that is not a homeomorphism',
    demoCount: 3,
  },
  {
    slug: 'metric-spaces',
    title: 'Metric Spaces',
    shortTitle: 'Metrics',
    description:
      'Euclidean, taxicab, maximum, British Rail, discrete and p-adic distances with their unit balls, the triangle inequality tested, and a live check of which metrics give the same open sets',
    demoCount: 3,
  },
  {
    slug: 'connectedness',
    title: 'Connectedness',
    shortTitle: 'Connectedness',
    description:
      'Count the components of a region you paint, meet the topologist’s sine curve, connected but not path-connected, and use the intermediate value theorem to level a wobbly table',
    demoCount: 3,
  },
  {
    slug: 'compactness',
    title: 'Compactness',
    shortTitle: 'Compactness',
    description:
      'Build open covers and thin them to finite subcovers, watch a cover of (0, 1) that never thins, run Bolzano–Weierstrass bisection live, and find the extreme values a compact set guarantees',
    demoCount: 3,
  },
  {
    slug: 'gluing-and-quotients',
    title: 'Gluing and Quotients',
    shortTitle: 'Gluing',
    description:
      'Glue the edges of a square by a word and get a torus, a Möbius band, a Klein bottle or a projective plane, with the identifications drawn and the surface rendered in 3D',
    demoCount: 3,
  },
  {
    slug: 'surfaces',
    title: 'The Classification of Surfaces',
    shortTitle: 'Surfaces',
    description:
      'Every closed surface is a sphere with handles or crosscaps: Euler characteristic and orientability read from a polygon word, connected sums, and the cut-and-paste normal form run step by step',
    demoCount: 3,
  },
  {
    slug: 'manifolds',
    title: 'Manifolds',
    shortTitle: 'Manifolds',
    description:
      'Spaces that look like flat space up close: charts and transition maps, a local test of which drawn shapes are manifolds, and the configuration spaces of a robot arm and of points on a circle',
    demoCount: 3,
  },
  {
    slug: 'homotopy',
    title: 'Homotopy',
    shortTitle: 'Homotopy',
    description:
      'Deform one map into another: straight-line homotopies, paths that cannot be pulled across a hole, contractible spaces, and shapes that differ but share the same holes',
    demoCount: 3,
  },
  {
    slug: 'fundamental-group',
    title: 'The Fundamental Group',
    shortTitle: 'π₁',
    description:
      'Loops up to deformation form a group: draw loops in a punctured plane and read their words, reduce them live, and compute π₁ of the circle, the torus and the figure-eight, with covering spaces unwound',
    demoCount: 3,
  },
  {
    slug: 'winding-numbers',
    title: 'Winding Numbers and Degree',
    shortTitle: 'Winding Numbers',
    description:
      'Count how often a curve goes round a point, exactly, the degree of a map of the circle, and a proof of the fundamental theorem of algebra by watching a polynomial wind round zero',
    demoCount: 3,
  },
  {
    slug: 'the-jordan-curve-theorem',
    title: 'The Jordan Curve Theorem',
    shortTitle: 'Jordan Curves',
    description:
      'Draw a closed curve and test inside and outside by counting crossings, the polygonal proof, why the theorem is subtle (snowflakes and curves of positive area) and Alexander’s horned sphere',
    demoCount: 3,
  },
  {
    slug: 'fixed-points',
    title: 'Fixed Points',
    shortTitle: 'Fixed Points',
    description:
      'Brouwer’s theorem in one and two dimensions, Sperner’s lemma on a triangulation you colour, the hairy ball theorem, and Borsuk–Ulam with the ham sandwich theorem',
    demoCount: 4,
  },
  {
    slug: 'strange-spaces',
    title: 'Strange Spaces',
    shortTitle: 'Strange Spaces',
    description:
      'The Cantor set, space-filling curves computed to depth, the Warsaw circle and other cautionary examples, and why dimension is a topological invariant',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Topology at Work',
    shortTitle: 'Applications',
    description:
      'Configuration spaces in robotics, fair division, the shape of data, the shape of the universe and topological phases of matter, with a dated board of open problems',
    demoCount: 3,
  },
];
