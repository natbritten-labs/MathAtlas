interface OptimizationPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const OPTIMIZATION_PAGES: OptimizationPageInfo[] = [
  {
    slug: 'convex-sets',
    title: 'Convex Sets & Functions',
    shortTitle: 'Convexity',
    description: 'Convex sets, convex functions, and Jensen\'s inequality',
    demoCount: 3,
  },
  {
    slug: 'linear-programming',
    title: 'Linear Programming',
    shortTitle: 'Linear Prog.',
    description: 'Feasible regions, the simplex method, and LP duality',
    demoCount: 3,
  },
  {
    slug: 'gradient-descent',
    title: 'Gradient Descent',
    shortTitle: 'Grad. Descent',
    description: 'Learning rates, momentum, and Adam optimizer',
    demoCount: 3,
  },
  {
    slug: 'constrained-optimization',
    title: 'Constrained Optimization',
    shortTitle: 'Constraints',
    description: 'Lagrange multipliers and KKT conditions',
    demoCount: 3,
  },
  {
    slug: 'convex-optimization',
    title: 'Convex Optimization',
    shortTitle: 'Convex Opt.',
    description: 'Convex programs, duality gap, and interior point methods',
    demoCount: 3,
  },
  {
    slug: 'combinatorial-optimization',
    title: 'Integer & Combinatorial Optimization',
    shortTitle: 'Combinatorial',
    description: 'Branch and bound, traveling salesman, and knapsack',
    demoCount: 3,
  },
  {
    slug: 'nonlinear-optimization',
    title: 'Nonlinear Optimization',
    shortTitle: 'Nonlinear',
    description: 'Loss landscapes, saddle points, and simulated annealing',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Applications',
    shortTitle: 'Applications',
    description: 'Linear regression, portfolio optimization, and optimal transport',
    demoCount: 3,
  },
];

export function getOptimizationPageInfo(slug: string): OptimizationPageInfo | undefined {
  return OPTIMIZATION_PAGES.find((page) => page.slug === slug);
}

export function getPreviousOptimizationPage(slug: string): OptimizationPageInfo | undefined {
  const index = OPTIMIZATION_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return OPTIMIZATION_PAGES[index - 1];
  }
  return undefined;
}

export function getNextOptimizationPage(slug: string): OptimizationPageInfo | undefined {
  const index = OPTIMIZATION_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < OPTIMIZATION_PAGES.length - 1) {
    return OPTIMIZATION_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalOptimizationDemos(): number {
  return OPTIMIZATION_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
