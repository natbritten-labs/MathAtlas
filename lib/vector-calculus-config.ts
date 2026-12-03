/**
 * Vector Calculus Module Configuration
 * Defines the structure and navigation for the Vector Calculus pages
 *
 * Multivariable and vector calculus: vectors and curves in space, parametric
 * and polar curves, surfaces and their slopes, gradients and Lagrange
 * multipliers, double and triple integrals, and the theorems of Green, Stokes
 * and Gauss that tie it all together.
 */

interface VectorCalculusPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const VECTOR_CALCULUS_PAGES: VectorCalculusPageInfo[] = [
  {
    slug: 'vectors-in-space',
    title: 'Vectors in Space',
    shortTitle: 'Vectors',
    description:
      'Arrows in three dimensions: the dot product that measures alignment, the cross product that measures area, and the lines and planes they describe',
    demoCount: 3,
  },
  {
    slug: 'curves-and-motion',
    title: 'Curves and Motion',
    shortTitle: 'Curves',
    description:
      'A point moving through space carries a frame with it. Tangent, normal and binormal, the circle that best fits a curve, and Kepler’s planets',
    demoCount: 3,
  },
  {
    slug: 'parametric-and-polar',
    title: 'Parametric and Polar Curves',
    shortTitle: 'Polar',
    description:
      'Curves traced by a moving point: rolling wheels, roses and spirals in polar coordinates, and the area they sweep',
    demoCount: 3,
  },
  {
    slug: 'functions-of-several-variables',
    title: 'Functions of Several Variables',
    shortTitle: 'Surfaces',
    description:
      'Landscapes z = f(x, y) and their contour maps, level surfaces in space, and limits that depend on how you approach',
    demoCount: 3,
  },
  {
    slug: 'partial-derivatives',
    title: 'Partial Derivatives',
    shortTitle: 'Partials',
    description:
      'Slice a surface to find its slope in each direction, zoom in until it becomes a plane, and point downhill with the directional derivative',
    demoCount: 3,
  },
  {
    slug: 'gradients-and-optimization',
    title: 'Gradients and Optimization',
    shortTitle: 'Optimization',
    description:
      'The gradient points uphill. Climb to peaks, tell maxima from saddles, and find the best point on a constraint with Lagrange multipliers',
    demoCount: 3,
  },
  {
    slug: 'multiple-integrals',
    title: 'Double and Triple Integrals',
    shortTitle: 'Multiple Integrals',
    description:
      'Volume under a surface by stacking prisms, slicing it either way round, and integrating in polar coordinates',
    demoCount: 3,
  },
  {
    slug: 'change-of-variables',
    title: 'Change of Variables',
    shortTitle: 'Change of Variables',
    description:
      'How a map stretches area, the Jacobian that measures it, spherical coordinates, and why balls in high dimensions are nearly empty',
    demoCount: 3,
  },
  {
    slug: 'vector-fields-and-line-integrals',
    title: 'Vector Fields and Line Integrals',
    shortTitle: 'Line Integrals',
    description:
      'Arrows at every point: flows, the work done along a path, and fields where the path does not matter',
    demoCount: 3,
  },
  {
    slug: 'greens-theorem',
    title: 'Curl, Divergence and Green’s Theorem',
    shortTitle: 'Green’s Theorem',
    description:
      'Paddle wheels that measure swirl, tiny circulations that cancel, and the planimeter, a machine that measures area by walking round it',
    demoCount: 3,
  },
  {
    slug: 'stokes-and-divergence',
    title: 'Stokes and the Divergence Theorem',
    shortTitle: 'Stokes & Gauss',
    description:
      'Flux through surfaces, sources inside a balloon, and the theorem that lets any surface with the same rim give the same answer',
    demoCount: 3,
  },
];

export function getVectorCalculusPageInfo(slug: string): VectorCalculusPageInfo | undefined {
  return VECTOR_CALCULUS_PAGES.find((p) => p.slug === slug);
}

function getVectorCalculusPageIndex(slug: string): number {
  return VECTOR_CALCULUS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousVectorCalculusPage(slug: string): VectorCalculusPageInfo | null {
  const index = getVectorCalculusPageIndex(slug);
  return index > 0 ? VECTOR_CALCULUS_PAGES[index - 1] : null;
}

export function getNextVectorCalculusPage(slug: string): VectorCalculusPageInfo | null {
  const index = getVectorCalculusPageIndex(slug);
  return index >= 0 && index < VECTOR_CALCULUS_PAGES.length - 1 ? VECTOR_CALCULUS_PAGES[index + 1] : null;
}

export function getTotalVectorCalculusDemos(): number {
  return VECTOR_CALCULUS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
