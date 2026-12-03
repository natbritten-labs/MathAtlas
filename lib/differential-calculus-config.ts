/**
 * Differential Calculus Module Configuration
 * Defines the structure and navigation for the Differential Calculus pages
 *
 * Differential calculus: limits and derivatives. Watch a secant line become
 * a tangent, chase epsilons, slide ladders, fold boxes, and race Newton's
 * method to a root.
 */

interface DifferentialCalculusPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const DIFFERENTIAL_CALCULUS_PAGES: DifferentialCalculusPageInfo[] = [
  {
    slug: 'rates-of-change',
    title: 'Rates of Change',
    shortTitle: 'Rates of Change',
    description:
      'How fast is it changing right now? Secant lines that become tangents, a car’s speedometer and odometer, and curves that turn straight when you zoom in',
    demoCount: 3,
  },
  {
    slug: 'limits',
    title: 'Limits',
    shortTitle: 'Limits',
    description:
      'What a function is heading towards, whether or not it gets there. Jumps, holes, wild oscillation, the ε–δ game, and the squeeze theorem',
    demoCount: 3,
  },
  {
    slug: 'continuity',
    title: 'Continuity',
    shortTitle: 'Continuity',
    description:
      'Functions you can draw without lifting the pen. Hunting roots by bisection, a wobbly table you can always fix, and behaviour at infinity',
    demoCount: 3,
  },
  {
    slug: 'the-derivative',
    title: 'The Derivative',
    shortTitle: 'The Derivative',
    description:
      'Slope at every point becomes a new function. Trace it, draw your own curve and watch its derivative appear, and read the shape of a graph from f′ and f″',
    demoCount: 3,
  },
  {
    slug: 'differentiation-rules',
    title: 'Differentiation Rules',
    shortTitle: 'Rules',
    description:
      'Why the product rule has two terms and the chain rule multiplies. Growing rectangles, linked number lines, the number e, and a machine that differentiates anything you type',
    demoCount: 4,
  },
  {
    slug: 'related-rates',
    title: 'Implicit Differentiation and Related Rates',
    shortTitle: 'Related Rates',
    description:
      'Slopes of curves that are not graphs, a ladder sliding down a wall, and water rising in tanks of every shape',
    demoCount: 3,
  },
  {
    slug: 'optimization',
    title: 'Optimization and the Mean Value Theorem',
    shortTitle: 'Optimization',
    description:
      'The biggest box from a sheet of card, the fastest route to a swimmer, and the theorem that catches speeding drivers',
    demoCount: 3,
  },
  {
    slug: 'approximation',
    title: 'Linear Approximation and Newton’s Method',
    shortTitle: 'Approximation',
    description:
      'Tangent lines as the best local guess, Newton’s method racing to a root and painting fractals, and l’Hôpital’s rule seen up close',
    demoCount: 3,
  },
];

export function getDifferentialCalculusPageInfo(slug: string): DifferentialCalculusPageInfo | undefined {
  return DIFFERENTIAL_CALCULUS_PAGES.find((p) => p.slug === slug);
}

function getDifferentialCalculusPageIndex(slug: string): number {
  return DIFFERENTIAL_CALCULUS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousDifferentialCalculusPage(slug: string): DifferentialCalculusPageInfo | null {
  const index = getDifferentialCalculusPageIndex(slug);
  return index > 0 ? DIFFERENTIAL_CALCULUS_PAGES[index - 1] : null;
}

export function getNextDifferentialCalculusPage(slug: string): DifferentialCalculusPageInfo | null {
  const index = getDifferentialCalculusPageIndex(slug);
  return index >= 0 && index < DIFFERENTIAL_CALCULUS_PAGES.length - 1 ? DIFFERENTIAL_CALCULUS_PAGES[index + 1] : null;
}

export function getTotalDifferentialCalculusDemos(): number {
  return DIFFERENTIAL_CALCULUS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
