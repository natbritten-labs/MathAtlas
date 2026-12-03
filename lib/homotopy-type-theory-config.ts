/**
 * Homotopy Type Theory Module Configuration
 * Defines the structure and navigation for the Homotopy Type Theory educational pages
 *
 * The foundations of mathematics rebuilt out of paths: equality as a space,
 * univalence, higher inductive types, and the winding number as transport.
 * Geometry-first, with the formal type theory one toggle away.
 */

interface HomotopyTypeTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const HOMOTOPY_TYPE_THEORY_PAGES: HomotopyTypeTheoryPageInfo[] = [
  {
    slug: 'equality-is-a-space',
    title: 'Equality Is a Space',
    shortTitle: 'Equality',
    description:
      'A proof that two things are equal is a path between them — and there can be many genuinely different proofs',
    demoCount: 3,
  },
  {
    slug: 'rules-of-the-game',
    title: 'The Rules of the Game',
    shortTitle: 'Type Theory',
    description:
      'Types, constructors, and propositions-as-types: proving a theorem is the same as building an element',
    demoCount: 3,
  },
  {
    slug: 'the-rope-and-the-pole',
    title: 'The Rope and the Pole',
    shortTitle: 'Path Induction',
    description:
      'Path induction says every path with a free end reels in to reflexivity — so why can’t every loop?',
    demoCount: 3,
  },
  {
    slug: 'transport',
    title: 'Transport',
    shortTitle: 'Transport',
    description:
      'Type families are fibrations: carry a point along a path and the fiber may come back twisted',
    demoCount: 3,
  },
  {
    slug: 'univalence',
    title: 'Univalence',
    shortTitle: 'Univalence',
    description:
      'Voevodsky’s axiom: a path between types is an equivalence, and isomorphic structures really are equal',
    demoCount: 3,
  },
  {
    slug: 'the-ladder-of-types',
    title: 'The Ladder of Types',
    shortTitle: 'n-Types',
    description:
      'Propositions, sets, and groupoids are rungs of one homotopical ladder — and truncation moves you down it',
    demoCount: 3,
  },
  {
    slug: 'spaces-from-scratch',
    title: 'Spaces from Scratch',
    shortTitle: 'Higher Inductive',
    description:
      'One point and one loop make a circle: higher inductive types build spaces from generators',
    demoCount: 3,
  },
  {
    slug: 'the-winding-number',
    title: 'The Winding Number',
    shortTitle: 'π₁(S¹)',
    description:
      'Transporting the number zero around the circle proves π₁(S¹) = ℤ — with univalence doing the twisting',
    demoCount: 3,
  },
  {
    slug: 'the-sphere-table',
    title: 'The Sphere Table',
    shortTitle: 'Spheres',
    description:
      'The homotopy groups of spheres: a periodic table of ℤs and ℤ₂s, with cells no human being knows',
    demoCount: 3,
  },
  {
    slug: 'numbers-reborn',
    title: 'Numbers Reborn',
    shortTitle: 'Numbers',
    description:
      'The real numbers and Conway’s surreals rebuilt as data types — the foundation Conway asked for in 1976',
    demoCount: 3,
  },
];

export function getHomotopyTypeTheoryPageInfo(
  slug: string
): HomotopyTypeTheoryPageInfo | undefined {
  return HOMOTOPY_TYPE_THEORY_PAGES.find((p) => p.slug === slug);
}

function getHomotopyTypeTheoryPageIndex(slug: string): number {
  return HOMOTOPY_TYPE_THEORY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousHomotopyTypeTheoryPage(
  slug: string
): HomotopyTypeTheoryPageInfo | null {
  const index = getHomotopyTypeTheoryPageIndex(slug);
  return index > 0 ? HOMOTOPY_TYPE_THEORY_PAGES[index - 1] : null;
}

export function getNextHomotopyTypeTheoryPage(
  slug: string
): HomotopyTypeTheoryPageInfo | null {
  const index = getHomotopyTypeTheoryPageIndex(slug);
  return index >= 0 && index < HOMOTOPY_TYPE_THEORY_PAGES.length - 1
    ? HOMOTOPY_TYPE_THEORY_PAGES[index + 1]
    : null;
}

export function getTotalHomotopyTypeTheoryDemos(): number {
  return HOMOTOPY_TYPE_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
