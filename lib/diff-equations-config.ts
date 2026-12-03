interface DiffEquationsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const DIFF_EQUATIONS_PAGES: DiffEquationsPageInfo[] = [
  {
    slug: 'first-order',
    title: 'First-Order ODEs',
    shortTitle: 'First Order',
    description: 'Direction fields, solution curves, and separable equations',
    demoCount: 3,
  },
  {
    slug: 'second-order',
    title: 'Second-Order & Oscillators',
    shortTitle: 'Oscillators',
    description: 'Spring-mass systems, damping, and resonance',
    demoCount: 3,
  },
  {
    slug: 'phase-portraits',
    title: 'Phase Portraits',
    shortTitle: 'Phase Plane',
    description: '2D systems, trajectories, and nullclines',
    demoCount: 3,
  },
  {
    slug: 'stability',
    title: 'Stability & Equilibria',
    shortTitle: 'Stability',
    description: 'Fixed points, linearization, and classification',
    demoCount: 3,
  },
  {
    slug: 'nonlinear',
    title: 'Nonlinear Systems',
    shortTitle: 'Nonlinear',
    description: 'Predator-prey, van der Pol, and limit cycles',
    demoCount: 3,
  },
  {
    slug: 'bifurcations',
    title: 'Bifurcation Theory',
    shortTitle: 'Bifurcations',
    description: 'Saddle-node, pitchfork, and Hopf bifurcations',
    demoCount: 3,
  },
  {
    slug: 'lorenz',
    title: 'Chaos & the Lorenz Attractor',
    shortTitle: 'Chaos',
    description: 'Sensitive dependence, strange attractors, and butterfly effects',
    demoCount: 3,
  },
  {
    slug: 'numerical',
    title: 'Numerical Methods',
    shortTitle: 'Numerical',
    description: 'Euler, Runge-Kutta, and adaptive step methods',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Applications Gallery',
    shortTitle: 'Applications',
    description: 'Circuits, population dynamics, epidemics, and mechanics',
    demoCount: 4,
  },
];

export function getDiffEquationsPageInfo(slug: string): DiffEquationsPageInfo | undefined {
  return DIFF_EQUATIONS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousDiffEquationsPage(slug: string): DiffEquationsPageInfo | undefined {
  const index = DIFF_EQUATIONS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return DIFF_EQUATIONS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextDiffEquationsPage(slug: string): DiffEquationsPageInfo | undefined {
  const index = DIFF_EQUATIONS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < DIFF_EQUATIONS_PAGES.length - 1) {
    return DIFF_EQUATIONS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalDiffEquationsDemos(): number {
  return DIFF_EQUATIONS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
