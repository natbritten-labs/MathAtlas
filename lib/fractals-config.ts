/**
 * Configuration for Fractals & Chaos Theory module pages
 */

interface FractalsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FRACTALS_PAGES: FractalsPageInfo[] = [
  {
    slug: 'intro',
    title: 'Introduction to Fractals',
    shortTitle: 'Intro',
    description: 'Self-similarity, fractal dimension, and fractals in nature',
    demoCount: 3,
  },
  {
    slug: 'mandelbrot',
    title: 'The Mandelbrot Set',
    shortTitle: 'Mandelbrot',
    description: 'Infinite complexity from z² + c - zoom forever into mathematical beauty',
    demoCount: 4,
  },
  {
    slug: 'julia',
    title: 'Julia Sets',
    shortTitle: 'Julia',
    description: 'Each point in Mandelbrot has its own Julia set - explore the connection',
    demoCount: 4,
  },
  {
    slug: 'lorenz',
    title: 'Lorenz Attractor',
    shortTitle: 'Lorenz',
    description: 'The butterfly that started chaos theory - sensitivity to initial conditions',
    demoCount: 3,
  },
  {
    slug: 'bifurcation',
    title: 'Bifurcation & Chaos',
    shortTitle: 'Bifurcation',
    description: 'Period doubling, the Feigenbaum constant, and the road to chaos',
    demoCount: 4,
  },
  {
    slug: 'attractors',
    title: 'Strange Attractors',
    shortTitle: 'Attractors',
    description: 'Rössler, Hénon, Clifford - beautiful patterns from simple equations',
    demoCount: 3,
  },
  {
    slug: 'cellular-automata',
    title: 'Cellular Automata',
    shortTitle: 'Automata',
    description: "Conway's Game of Life, Wolfram's rules, and emergent complexity",
    demoCount: 4,
  },
  {
    slug: 'fractal-geometry',
    title: 'Fractal Geometry',
    shortTitle: 'Geometry',
    description: 'Sierpinski, Koch, Menger - constructing infinite detail',
    demoCount: 4,
  },
];

export function getFractalsPageInfo(slug: string): FractalsPageInfo | undefined {
  return FRACTALS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousFractalsPage(slug: string): FractalsPageInfo | undefined {
  const index = FRACTALS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return FRACTALS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextFractalsPage(slug: string): FractalsPageInfo | undefined {
  const index = FRACTALS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < FRACTALS_PAGES.length - 1) {
    return FRACTALS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalFractalsDemos(): number {
  return FRACTALS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}

