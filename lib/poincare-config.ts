/**
 * Poincaré Conjecture Module Configuration
 * Defines the structure and navigation for the Poincaré Conjecture pages
 *
 * Every closed, simply connected 3-manifold is the 3-sphere: the question, the tools to state it
 * (manifolds, surfaces, the fundamental group, the 3-sphere), Poincaré's homology sphere, building
 * 3-manifolds, why higher dimensions fell first, Thurston's eight geometries, Hamilton's Ricci flow,
 * singularities and surgery, Perelman's proof, geometrisation at work, and what remains open.
 */

interface PoincarePageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const POINCARE_PAGES: PoincarePageInfo[] = [
  {
    slug: 'the-question',
    title: 'The Question',
    shortTitle: 'Question',
    description: 'Loops that slide off a sphere but snag on a doughnut, and what Poincaré asked about three-dimensional space',
    demoCount: 3,
  },
  {
    slug: 'manifolds',
    title: 'Manifolds',
    shortTitle: 'Manifolds',
    description: 'Spaces that look flat up close: walking in a flat torus world, charts and atlases, and counting dimensions',
    demoCount: 3,
  },
  {
    slug: 'surfaces-classified',
    title: 'Surfaces, Classified',
    shortTitle: 'Surfaces',
    description: 'Gluing polygons from words, the Euler characteristic, orientability, and the complete list of closed surfaces',
    demoCount: 3,
  },
  {
    slug: 'the-fundamental-group',
    title: 'The Fundamental Group',
    shortTitle: 'π₁',
    description: 'Loops up to deformation: winding numbers, the torus, the figure eight, and reading π₁ off a gluing word',
    demoCount: 3,
  },
  {
    slug: 'the-three-sphere',
    title: 'The 3-Sphere',
    shortTitle: 'S³',
    description: 'Flying through the 3-sphere by stereographic projection, two solid tori glued together, and linked great circles',
    demoCount: 3,
  },
  {
    slug: 'poincares-homology-sphere',
    title: 'Poincaré’s Homology Sphere',
    shortTitle: 'Homology Sphere',
    description: 'Poincaré’s 1904 counterexample to his own first guess: a dodecahedron glued with a twist and its group of 120 elements',
    demoCount: 3,
  },
  {
    slug: 'building-three-manifolds',
    title: 'Building 3-Manifolds',
    shortTitle: 'Building',
    description: 'The 3-torus from a cube, lens spaces, Heegaard splittings, and Dehn surgery on knots',
    demoCount: 3,
  },
  {
    slug: 'higher-dimensions-first',
    title: 'Higher Dimensions First',
    shortTitle: 'Higher Dimensions',
    description: 'Why dimensions five and up fell in 1961 and four in 1982: room to untangle, and knots that come undone in four dimensions',
    demoCount: 3,
  },
  {
    slug: 'the-eight-geometries',
    title: 'The Eight Geometries',
    shortTitle: 'Eight Geometries',
    description: 'Thurston’s geometrisation conjecture: flying through flat, spherical and hyperbolic 3-manifolds from the inside',
    demoCount: 3,
  },
  {
    slug: 'ricci-flow',
    title: 'Ricci Flow',
    shortTitle: 'Ricci Flow',
    description: 'Hamilton’s idea of letting curvature spread out like heat, rounding a bumpy shape into a sphere',
    demoCount: 3,
  },
  {
    slug: 'singularities-and-surgery',
    title: 'Singularities and Surgery',
    shortTitle: 'Surgery',
    description: 'Necks that pinch, cutting and capping them, and restarting the flow',
    demoCount: 3,
  },
  {
    slug: 'perelmans-proof',
    title: 'Perelman’s Proof',
    shortTitle: 'Perelman',
    description: 'Perelman’s 2002–2003 papers: a quantity that only increases, no local collapsing, and a space that flows away to nothing',
    demoCount: 3,
  },
  {
    slug: 'geometrisation-in-action',
    title: 'Geometrisation in Action',
    shortTitle: 'In Action',
    description: 'The figure-eight knot complement from two ideal tetrahedra, its hyperbolic volume, and how the proof was checked',
    demoCount: 3,
  },
  {
    slug: 'what-remains',
    title: 'What Remains',
    shortTitle: 'What Remains',
    description: 'The smooth four-dimensional Poincaré conjecture, exotic spheres, and what the proof opened up',
    demoCount: 3,
  },
];

export function getPoincarePageInfo(slug: string): PoincarePageInfo | undefined {
  return POINCARE_PAGES.find((p) => p.slug === slug);
}

export function getPreviousPoincarePage(slug: string): PoincarePageInfo | undefined {
  const index = POINCARE_PAGES.findIndex((p) => p.slug === slug);
  return index > 0 ? POINCARE_PAGES[index - 1] : undefined;
}

export function getNextPoincarePage(slug: string): PoincarePageInfo | undefined {
  const index = POINCARE_PAGES.findIndex((p) => p.slug === slug);
  return index >= 0 && index < POINCARE_PAGES.length - 1 ? POINCARE_PAGES[index + 1] : undefined;
}

export function getTotalPoincareDemos(): number {
  return POINCARE_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
