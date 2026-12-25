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
    title: 'Shapes from Equations',
    shortTitle: 'Shapes',
    description: 'Type any equation in x and y and see its exact curve, with every oval, branch and crossing counted. Then build curves with many ovals.',
    demoCount: 3,
  },
  {
    slug: 'conics-and-pascal',
    title: 'Conics and Pascal’s Hexagon',
    shortTitle: 'Conics',
    description: 'Five points fix a conic. Drag six points on one and watch Pascal’s line refuse to bend.',
    demoCount: 3,
  },
  {
    slug: 'curves-with-parametrisations',
    title: 'Curves You Can Drive Along',
    shortTitle: 'Parametrisations',
    description: 'Spin a line to sweep out a curve, find the hidden double point of a Bézier curve, and meet the number that stops you: the genus.',
    demoCount: 3,
  },
  {
    slug: 'projective-space',
    title: 'The Line at Infinity',
    shortTitle: 'Infinity',
    description: 'Tilt a plane until its horizon is a line like any other. Parallels meet, and all conics become one.',
    demoCount: 3,
  },
  {
    slug: 'algebraic-surfaces',
    title: 'The Surface Studio',
    shortTitle: 'Surfaces',
    description: 'Type a polynomial in x, y and z and see its surface traced pixel by pixel. Cut it, slice it, bend it into another.',
    demoCount: 4,
  },
  {
    slug: 'bezouts-theorem',
    title: 'Bézout’s Theorem',
    shortTitle: 'Bézout',
    description: 'Two curves of degrees m and n meet in mn points. See all of them: real, complex, repeated and at infinity.',
    demoCount: 3,
  },
  {
    slug: 'moving-equations-around',
    title: 'Moving Equations Around',
    shortTitle: 'Gröbner bases',
    description: 'One algorithm solves systems, steers a robot arm, finds the curve a linkage draws and proves theorems of geometry.',
    demoCount: 4,
  },
  {
    slug: 'nullstellensatz',
    title: 'The Nullstellensatz',
    shortTitle: 'Nullstellensatz',
    description: 'When equations have no solution at all, there is a certificate. Find it, and use it to prove a map needs four colours.',
    demoCount: 3,
  },
  {
    slug: 'algebra-geometry-dictionary',
    title: 'The Algebra–Geometry Dictionary',
    shortTitle: 'Dictionary',
    description: 'Every move with shapes is a move with equations. Work both sides at once, and split a curve into its pieces.',
    demoCount: 3,
  },
  {
    slug: 'singularities-blowups',
    title: 'Singularities and Blow-ups',
    shortTitle: 'Blow-ups',
    description: 'Lift a crossing off the plane until its branches come apart, repeat until smooth, and see the knot around a singular point.',
    demoCount: 3,
  },
  {
    slug: 'elliptic-curves',
    title: 'Adding Points on a Cubic',
    shortTitle: 'Adding points',
    description: 'Draw a line through two points of a cubic to add them. Do it with real numbers, across all curves, and on a clock.',
    demoCount: 3,
  },
  {
    slug: 'cubic-curves-and-nine-points',
    title: 'Cubic Curves and Nine Points',
    shortTitle: 'Nine points',
    description: 'Every cubic through eight points passes through a ninth. That one fact makes addition on a cubic work.',
    demoCount: 3,
  },
  {
    slug: 'genus-and-riemann-surfaces',
    title: 'Genus and Riemann Surfaces',
    shortTitle: 'Genus',
    description: 'Walk round a branch point and see the solutions change places. Glue the sheets, count the holes.',
    demoCount: 3,
  },
  {
    slug: 'families-and-moduli',
    title: 'Families and Moduli',
    shortTitle: 'Moduli',
    description: 'Curves come in families, and the families have shapes of their own. Travel through them and see what comes back changed.',
    demoCount: 3,
  },
  {
    slug: '27-lines',
    title: 'The 27 Lines on a Cubic Surface',
    shortTitle: '27 lines',
    description: 'Move six points in the plane and watch a cubic surface change with all of its 27 straight lines.',
    demoCount: 4,
  },
  {
    slug: 'counting-over-finite-fields',
    title: 'Counting over Finite Fields',
    shortTitle: 'Counting',
    description: 'Count the solutions of an equation on a clock, and find the shape of the complex curve written in the counts.',
    demoCount: 3,
  },
  {
    slug: 'where-it-leads',
    title: 'Where It Leads',
    shortTitle: 'Where it leads',
    description: 'Curves through fat points, surfaces with parts contracted, and what has been proved lately. Every status is dated.',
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
