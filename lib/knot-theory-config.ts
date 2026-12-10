/**
 * Knot Theory Module Configuration
 *
 * Closed loops in space, up to deformation. Everything is computed live from the knot on screen by
 * the engine in lib/knots/: 3D curves that relax under a charged-bead simulation, their diagrams and
 * PD codes, Reidemeister moves, colourings, linking numbers, Seifert surfaces, the Alexander, Jones
 * and HOMFLY-PT polynomials, signatures, knot groups and their finite representations, braids, the
 * KnotInfo table to 12 crossings, unknotting, slice knots, hyperbolic knots, knots in nature, and a
 * dated status board.
 */
import type { LessonInfo } from './lesson-navigation';

export const KNOT_THEORY_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-a-knot',
    title: 'What Is a Knot?',
    shortTitle: 'What Is a Knot?',
    description:
      'Grab a knot in 3D, pull it about and let it relax: strands repel but never pass through each other, so a tangled unknot falls open into a circle and a trefoil never does',
    demoCount: 3,
  },
  {
    slug: 'knot-diagrams',
    title: 'Knot Diagrams',
    shortTitle: 'Diagrams',
    description:
      'Turn a knot in space and watch its shadow change: crossings appear and vanish, but the PD and Dowker–Thistlethwaite codes always spell the same knot',
    demoCount: 3,
  },
  {
    slug: 'reidemeister-moves',
    title: 'Reidemeister Moves',
    shortTitle: 'Reidemeister',
    description:
      'The three local moves that connect any two diagrams of the same knot, applied live to PD codes, a greedy simplifier, and an unknot that has to get worse before it gets better',
    demoCount: 3,
  },
  {
    slug: 'the-knot-table',
    title: 'The Knot Table',
    shortTitle: 'Knot Table',
    description:
      'All 2,977 prime knots up to 12 crossings from KnotInfo, drawn from their codes and relaxed in 3D, with Tait’s history, the Perko pair, chirality and the counts to 20 crossings',
    demoCount: 4,
  },
  {
    slug: 'colourings',
    title: 'Colourings',
    shortTitle: 'Colourings',
    description:
      'Colour the arcs of a diagram by hand under the three-colour rule, then by numbers mod n. The colouring matrix, its determinant, and which knots each n tells apart',
    demoCount: 3,
  },
  {
    slug: 'linking-number',
    title: 'Linking Number',
    shortTitle: 'Linking Number',
    description:
      'Count crossings between two loops, or integrate as Gauss did: the two agree. The Hopf link, the Whitehead link with linking number 0, and the Borromean rings',
    demoCount: 3,
  },
  {
    slug: 'seifert-surfaces',
    title: 'Seifert Surfaces',
    shortTitle: 'Seifert Surfaces',
    description:
      'Seifert’s algorithm step by step: smooth the crossings, stack the discs, add a twisted band for each crossing, and read off the genus and the Seifert matrix',
    demoCount: 3,
  },
  {
    slug: 'the-alexander-polynomial',
    title: 'The Alexander Polynomial',
    shortTitle: 'Alexander',
    description:
      'Δ(t) from the Seifert matrix and from the knot group, Conway’s skein relation and polynomial, and the knots whose Alexander polynomial is 1',
    demoCount: 3,
  },
  {
    slug: 'the-jones-polynomial',
    title: 'The Jones Polynomial',
    shortTitle: 'Jones',
    description:
      'Kauffman’s state sum shown state by state, a fast contraction for big diagrams, chirality detected, HOMFLY-PT, and the open question of whether V(t) = 1 forces the unknot',
    demoCount: 3,
  },
  {
    slug: 'torus-knots-and-braids',
    title: 'Torus Knots and Braids',
    shortTitle: 'Torus & Braids',
    description:
      'Wind a curve round a torus to make T(p, q) live in 3D, then build knots from braid words: Artin’s relations, Alexander’s and Markov’s theorems, and closures that relax into shape',
    demoCount: 3,
  },
  {
    slug: 'the-knot-group',
    title: 'The Knot Group',
    shortTitle: 'Knot Group',
    description:
      'Read the Wirtinger presentation off the diagram, then count the ways to send it into five small permutation groups: a strong invariant that is quick to compute',
    demoCount: 3,
  },
  {
    slug: 'unknotting',
    title: 'Unknotting',
    shortTitle: 'Unknotting',
    description:
      'Switch crossings until the knot falls open, bound the unknotting number with the signature, and see the 2025 proof that unknotting numbers do not simply add',
    demoCount: 3,
  },
  {
    slug: 'slice-knots-and-four-dimensions',
    title: 'Slice Knots and Four Dimensions',
    shortTitle: 'Slice Knots',
    description:
      'Knots that bound discs in four-dimensional space, ribbon knots, signature obstructions, the slice-ribbon conjecture, and Piccirillo’s proof that the Conway knot is not slice',
    demoCount: 3,
  },
  {
    slug: 'hyperbolic-knots',
    title: 'Hyperbolic Knots',
    shortTitle: 'Hyperbolic',
    description:
      'Thurston’s three kinds of knot: torus, satellite and hyperbolic. Build cables and Whitehead doubles, meet the figure-eight complement and hyperbolic volume, and Gordon–Luecke',
    demoCount: 3,
  },
  {
    slug: 'knots-in-nature',
    title: 'Knots in Nature',
    shortTitle: 'In Nature',
    description:
      'Knotted DNA and the enzymes that cut and rejoin it, knotted proteins, knotted vortices in water, and knots tied atom by atom by chemists',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: unknot recognition, whether Jones detects the unknot, slice-ribbon, unknotting numbers, tabulation records and what Khovanov and Floer homology detect',
    demoCount: 4,
  },
];
