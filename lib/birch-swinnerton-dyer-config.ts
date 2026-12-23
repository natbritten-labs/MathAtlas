/**
 * Birch and Swinnerton-Dyer Module Configuration
 * Defines the structure and navigation for the Birch and Swinnerton-Dyer pages
 *
 * One of the seven Millennium Prize problems (a Lean proof of the rank part was posted in December
 * 2026; the full formula is open): how many rational points does an
 * elliptic curve have, and can a function built from counting its points modulo primes tell? The
 * module computes both sides live: rational points by chords and tangents, their heights and the
 * lattice they form, point counts modulo primes and the L-function they build, every term of the
 * conjectured formula, the Tate–Shafarevich group the formula predicts, Heegner points, the
 * statistics of ranks, and where the problem stands.
 */

interface BsdPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const BSD_PAGES: BsdPageInfo[] = [
  {
    slug: 'the-question',
    title: 'Triangles, Curves and a Prize',
    shortTitle: 'The Question',
    description:
      'Which whole numbers are the area of a right triangle with rational sides? The question turns into counting the rational points on a curve, and the Birch and Swinnerton-Dyer conjecture would answer it. This lesson lays out the problem',
    demoCount: 3,
  },
  {
    slug: 'chords-and-tangents',
    title: 'Chords and Tangents',
    shortTitle: 'Group Law',
    description:
      'A line through two rational points of a cubic curve meets it in a third. Drag points, add them, double them, and watch new rational points appear in exact fractions that grow longer at every step',
    demoCount: 3,
  },
  {
    slug: 'a-few-points-make-all',
    title: 'A Few Points Make All of Them',
    shortTitle: 'Generators',
    description:
      'Mordell proved that every rational point comes from finitely many by chords and tangents. Search for points, find each as a combination of generators, and meet the rank: the number of generators of infinite order',
    demoCount: 3,
  },
  {
    slug: 'points-of-finite-order',
    title: 'Points of Finite Order',
    shortTitle: 'Torsion',
    description:
      'Some points return to where they started after a few additions. Nagell and Lutz showed how to find them all, and Mazur proved only fifteen groups can occur. Find the torsion of any curve and see all fifteen',
    demoCount: 3,
  },
  {
    slug: 'the-experiment',
    title: 'The Experiment',
    shortTitle: 'Counting Mod p',
    description:
      'Count the points of a curve modulo each prime. Curves with many rational points have a few more points modulo primes, on average, and multiplying the surpluses together shows the rank. Rerun the 1960s computations that started it all',
    demoCount: 3,
  },
  {
    slug: 'the-l-function',
    title: 'The L-function',
    shortTitle: 'L-function',
    description:
      'The point counts assemble into one function, L(E, s). Modularity lets it be evaluated at s = 1, where the product of surpluses had been heading. Compute it, watch it vanish, and count how many times it vanishes there',
    demoCount: 3,
  },
  {
    slug: 'measuring-points',
    title: 'Measuring Points',
    shortTitle: 'Heights',
    description:
      'The height of a point measures how many digits it takes to write down. Its canonical version is a quadratic form, so the points make a lattice in space, and the volume of one cell, the regulator, enters the formula',
    demoCount: 3,
  },
  {
    slug: 'local-pieces',
    title: 'The Local Pieces',
    shortTitle: 'Period and Tamagawa',
    description:
      'The real period measures the curve over the real numbers and Tamagawa numbers measure it at the bad primes. Compute the period by Gauss’s arithmetic–geometric mean and see what happens to the curve at a bad prime',
    demoCount: 3,
  },
  {
    slug: 'the-full-formula',
    title: 'The Full Formula',
    shortTitle: 'The Formula',
    description:
      'Put every term together and solve for the one that cannot be computed directly, the order of the Tate–Shafarevich group. Curve after curve, the answer comes out a whole number, and a perfect square',
    demoCount: 3,
  },
  {
    slug: 'the-missing-points',
    title: 'Points That Are Not There',
    shortTitle: 'Sha and Descent',
    description:
      'Some curves have solutions modulo every prime and over the real numbers, but no rational points at all. Descent bounds the rank from above, and the gap it leaves is the Tate–Shafarevich group',
    demoCount: 3,
  },
  {
    slug: 'heegner-points',
    title: 'Heegner Points',
    shortTitle: 'Heegner Points',
    description:
      'A rational point built from complex analysis: sum a modular form’s series at special points and an exact fraction appears. Gross, Zagier and Kolyvagin used these points to prove that the rank is what the conjecture predicts when L vanishes at most once',
    demoCount: 3,
  },
  {
    slug: 'how-ranks-behave',
    title: 'How Ranks Behave',
    shortTitle: 'Rank Statistics',
    description:
      'Half of all curves should have rank 0, half rank 1, and almost none more. Watch the statistics of Selmer groups, follow Bhargava and Shankar’s averages, and meet the record curve, with 29 independent points',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'Published theorems cover curves whose L-function vanishes at most once. In December 2026 a Lean proof extended the rank statement to every curve; it is checked by computer and not yet refereed, and the full formula is open. What is known, what is claimed, and what a proof brings',
    demoCount: 3,
  },
];

export function getBsdPageInfo(slug: string): BsdPageInfo | undefined {
  return BSD_PAGES.find((page) => page.slug === slug);
}

export function getNextBsdPage(currentSlug: string): BsdPageInfo | undefined {
  const currentIndex = BSD_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === BSD_PAGES.length - 1) return undefined;
  return BSD_PAGES[currentIndex + 1];
}

export function getPreviousBsdPage(currentSlug: string): BsdPageInfo | undefined {
  const currentIndex = BSD_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return BSD_PAGES[currentIndex - 1];
}

export function getTotalBsdDemos(): number {
  return BSD_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
