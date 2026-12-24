/**
 * The Kakeya Conjecture Module Configuration
 *
 * How small can a set be that contains a unit segment pointing in every direction? Everything is
 * computed live by lib/kakeya/: the area a needle sweeps, Pál's triangle, Perron trees measured by
 * exact polygon unions, Pál joins, box-counting dimension, δ-tubes and their overlaps, Córdoba's L²
 * argument, the Kakeya maximal function, hairbrushes and sums of slices, Kakeya sets over finite
 * fields with Dvir's polynomial argument, the polynomial method, Fefferman's ball multiplier, Nikodym
 * and Furstenberg sets, sticky tube configurations in ℝ³, and a dated status board.
 */
import type { LessonInfo } from './lesson-navigation';

export const KAKEYA_CONJECTURE_PAGES: LessonInfo[] = [
  {
    slug: 'turning-a-needle',
    title: 'Turning a Needle',
    shortTitle: 'Turning a Needle',
    description:
      'Drag and rotate a unit needle and watch the area it sweeps, then turn it inside a disc, Kakeya’s deltoid and Pál’s triangle with every motion computed exactly',
    demoCount: 3,
  },
  {
    slug: 'the-smallest-convex-region',
    title: 'The Smallest Convex Region',
    shortTitle: 'Convex Regions',
    description:
      'Pál’s theorem: among convex regions with a unit chord in every direction, the equilateral triangle of height 1 has the least area. Edit a shape and measure its chords',
    demoCount: 3,
  },
  {
    slug: 'besicovitch-sets',
    title: 'Besicovitch Sets',
    shortTitle: 'Besicovitch Sets',
    description:
      'Split a triangle into 2ᵏ slivers and slide them together: the Perron tree keeps a unit segment in every direction while its exact area falls towards zero',
    demoCount: 3,
  },
  {
    slug: 'turning-in-no-area',
    title: 'Turning in No Area',
    shortTitle: 'No Area',
    description:
      'Pál joins move a needle between parallel lines in as little area as you like, so it can be turned around inside a Perron tree; the catch is how far it must travel',
    demoCount: 3,
  },
  {
    slug: 'measuring-the-unmeasurable',
    title: 'Measuring the Unmeasurable',
    shortTitle: 'Dimension',
    description:
      'Zero area is not the end of the story. Box-counting and Hausdorff dimension computed live on Cantor sets, curves, random sets and Perron trees, with log–log fits',
    demoCount: 4,
  },
  {
    slug: 'the-plane-is-full',
    title: 'The Plane Is Full',
    shortTitle: 'The Plane Is Full',
    description:
      'Davies’s theorem and Córdoba’s L² argument: tubes in different directions can only overlap so much, so every planar Kakeya set has dimension 2',
    demoCount: 3,
  },
  {
    slug: 'tubes-and-the-maximal-function',
    title: 'Tubes and the Maximal Function',
    shortTitle: 'Maximal Function',
    description:
      'Thicken segments into δ-tubes, count how often they overlap, and compute the Kakeya maximal function: the real question is how heavily tubes can pile up',
    demoCount: 3,
  },
  {
    slug: 'hairbrushes-and-arithmetic',
    title: 'Hairbrushes and Arithmetic',
    shortTitle: 'Hairbrushes',
    description:
      'Bushes and Wolff’s hairbrush in ℝ³, Bourgain’s sums and differences of slices, and the record of dimension bounds in three dimensions from 1983 to 2025',
    demoCount: 4,
  },
  {
    slug: 'kakeya-over-finite-fields',
    title: 'Kakeya over Finite Fields',
    shortTitle: 'Finite Fields',
    description:
      'Lines over finite fields, the smallest Kakeya sets found by exhaustive search, and Dvir’s two-page polynomial proof run step by step on a set you choose',
    demoCount: 3,
  },
  {
    slug: 'the-polynomial-method',
    title: 'The Polynomial Method',
    shortTitle: 'Polynomial Method',
    description:
      'Why Dvir’s idea spread: curves through any set of points, the joints problem, and cap sets, and why the method does not carry straight back to ℝⁿ',
    demoCount: 3,
  },
  {
    slug: 'kakeya-and-fourier-analysis',
    title: 'Kakeya and Fourier Analysis',
    shortTitle: 'Fourier Analysis',
    description:
      'Fefferman’s ball multiplier computed with the FFT, Perron-tree rectangles that defeat it, and waves from the circle that travel along tubes: restriction and Bochner–Riesz',
    demoCount: 3,
  },
  {
    slug: 'cousins-of-kakeya',
    title: 'Cousins of Kakeya',
    shortTitle: 'Cousins',
    description:
      'Nikodym sets, Furstenberg sets and the 2023 Ren–Wang theorem, and circles that cannot hide the way segments do',
    demoCount: 3,
  },
  {
    slug: 'three-dimensions',
    title: 'Three Dimensions',
    shortTitle: 'Three Dimensions',
    description:
      'The 2025 Wang–Zahl proof: sticky and non-sticky tube families in ℝ³, planiness and grains, the Convex Wolff Axioms checked live, and induction on scales',
    demoCount: 4,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: proved in ℝ² and ℝ³, the 2026 Lean proof for every dimension, the best published bounds, finite fields, and the conjectures that imply Kakeya',
    demoCount: 3,
  },
];
