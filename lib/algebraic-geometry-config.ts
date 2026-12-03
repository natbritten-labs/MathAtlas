/**
 * Algebraic Geometry Learning Path Configuration
 * Defines the structure and navigation for the Algebraic Geometry educational pages
 */

interface AlgebraicGeometryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const ALGEBRAIC_GEOMETRY_PAGES: AlgebraicGeometryPageInfo[] = [
  {
    slug: 'affine-varieties',
    title: 'Affine Varieties & Coordinate Rings',
    shortTitle: 'Varieties',
    description:
      'From polynomials to geometry — zero sets in affine space and their coordinate rings',
    demoCount: 3,
  },
  {
    slug: 'projective-space',
    title: 'Projective Space & Homogeneous Coordinates',
    shortTitle: 'Projective',
    description:
      'Lines through the origin, points at infinity, and the projective plane',
    demoCount: 3,
  },
  {
    slug: 'algebraic-surfaces',
    title: 'Algebraic Surfaces in 3D',
    shortTitle: 'Surfaces',
    description:
      'The Cayley cubic, Clebsch diagonal, Barth sextic, and Kummer surface — rendered in full glory',
    demoCount: 4,
  },
  {
    slug: 'bezouts-theorem',
    title: "Bézout's Theorem & Intersection Theory",
    shortTitle: 'Bézout',
    description:
      'When two curves of degrees m and n meet, count mn points — if you look in the right place',
    demoCount: 3,
  },
  {
    slug: 'elliptic-curves',
    title: 'Elliptic Curves & the Group Law',
    shortTitle: 'Elliptic Curves',
    description:
      'Point addition, the chord-tangent construction, and the group structure on a cubic',
    demoCount: 4,
  },
  {
    slug: 'algebra-geometry-dictionary',
    title: 'The Algebra–Geometry Dictionary',
    shortTitle: 'Dictionary',
    description:
      'Rings ↔ spaces, ideals ↔ subvarieties, primes ↔ irreducibles — the Rosetta Stone of algebraic geometry',
    demoCount: 1,
  },
  {
    slug: 'nullstellensatz',
    title: 'The Nullstellensatz & Ideal-Variety Correspondence',
    shortTitle: 'Nullstellensatz',
    description:
      "Hilbert's theorem connecting algebra and geometry — ideals correspond to varieties",
    demoCount: 3,
  },
  {
    slug: 'singularities-blowups',
    title: 'Singularities & Blow-ups',
    shortTitle: 'Blow-ups',
    description:
      'Resolving singular points by replacing them with projective lines — watch singularities untangle',
    demoCount: 4,
  },
  {
    slug: '27-lines',
    title: 'The 27 Lines on a Cubic Surface',
    shortTitle: '27 Lines',
    description:
      'Every smooth cubic surface contains exactly 27 lines — find them all',
    demoCount: 3,
  },
];

export function getAlgebraicGeometryPageInfo(
  slug: string
): AlgebraicGeometryPageInfo | undefined {
  return ALGEBRAIC_GEOMETRY_PAGES.find((p) => p.slug === slug);
}

function getAlgebraicGeometryPageIndex(slug: string): number {
  return ALGEBRAIC_GEOMETRY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousAlgebraicGeometryPage(
  slug: string
): AlgebraicGeometryPageInfo | null {
  const index = getAlgebraicGeometryPageIndex(slug);
  return index > 0 ? ALGEBRAIC_GEOMETRY_PAGES[index - 1] : null;
}

export function getNextAlgebraicGeometryPage(
  slug: string
): AlgebraicGeometryPageInfo | null {
  const index = getAlgebraicGeometryPageIndex(slug);
  return index >= 0 && index < ALGEBRAIC_GEOMETRY_PAGES.length - 1
    ? ALGEBRAIC_GEOMETRY_PAGES[index + 1]
    : null;
}

export function getTotalAlgebraicGeometryDemos(): number {
  return ALGEBRAIC_GEOMETRY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
