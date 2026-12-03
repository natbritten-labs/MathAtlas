/**
 * Integral Calculus Module Configuration
 * Defines the structure and navigation for the Integral Calculus pages
 *
 * Integral calculus: area as accumulation and the theorem that
 * ties it to slope, techniques for finding antiderivatives, computers that
 * integrate anything, infinite areas that are finite, solids of revolution,
 * infinite sums, and Taylor series.
 */

interface IntegralCalculusPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const INTEGRAL_CALCULUS_PAGES: IntegralCalculusPageInfo[] = [
  {
    slug: 'area-and-the-fundamental-theorem',
    title: 'Area and the Fundamental Theorem',
    shortTitle: 'Fundamental Theorem',
    description:
      'Rectangles that fill the area under a curve, area as a function that grows, and the theorem that says slope and area undo each other',
    demoCount: 3,
  },
  {
    slug: 'techniques-of-integration',
    title: 'Techniques of Integration',
    shortTitle: 'Techniques',
    description:
      'Antiderivatives as families of curves, substitution as stretching the axis, integration by parts as two areas that fill a rectangle, and partial fractions',
    demoCount: 4,
  },
  {
    slug: 'numerical-integration',
    title: 'Numerical Integration',
    shortTitle: 'Numerical',
    description:
      'When there is no formula: trapezoids, Simpson’s parabolas, the race between rules, and throwing darts at random',
    demoCount: 3,
  },
  {
    slug: 'improper-integrals',
    title: 'Improper Integrals',
    shortTitle: 'Improper',
    description:
      'Infinite regions with finite area. The p-test, Gabriel’s horn that holds paint but cannot be painted, and the area under the bell curve',
    demoCount: 3,
  },
  {
    slug: 'volumes',
    title: 'Volumes of Revolution',
    shortTitle: 'Volumes',
    description:
      'Spin a region about an axis and slice the solid into disks, washers or shells; stack cross-sections of any shape',
    demoCount: 3,
  },
  {
    slug: 'applications-of-integration',
    title: 'Arc Length, Balance and Work',
    shortTitle: 'Applications',
    description:
      'Integrals add up more than area: the length of a curve, the balance point of a shape, and the work to pump out a tank',
    demoCount: 3,
  },
  {
    slug: 'sequences-and-series',
    title: 'Sequences and Series',
    shortTitle: 'Series',
    description:
      'Adding infinitely many numbers. Geometric series, a tower of blocks that leans arbitrarily far, convergence tests, and a series you can rearrange to any sum',
    demoCount: 4,
  },
  {
    slug: 'taylor-series',
    title: 'Taylor Series',
    shortTitle: 'Taylor Series',
    description:
      'Polynomials that hug a function more and more tightly, the hidden reason a series stops converging, and Euler’s formula built term by term',
    demoCount: 3,
  },
];

export function getIntegralCalculusPageInfo(slug: string): IntegralCalculusPageInfo | undefined {
  return INTEGRAL_CALCULUS_PAGES.find((p) => p.slug === slug);
}

function getIntegralCalculusPageIndex(slug: string): number {
  return INTEGRAL_CALCULUS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousIntegralCalculusPage(slug: string): IntegralCalculusPageInfo | null {
  const index = getIntegralCalculusPageIndex(slug);
  return index > 0 ? INTEGRAL_CALCULUS_PAGES[index - 1] : null;
}

export function getNextIntegralCalculusPage(slug: string): IntegralCalculusPageInfo | null {
  const index = getIntegralCalculusPageIndex(slug);
  return index >= 0 && index < INTEGRAL_CALCULUS_PAGES.length - 1 ? INTEGRAL_CALCULUS_PAGES[index + 1] : null;
}

export function getTotalIntegralCalculusDemos(): number {
  return INTEGRAL_CALCULUS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
