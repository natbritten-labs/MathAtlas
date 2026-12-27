interface DiffEquationsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const DIFF_EQUATIONS_PAGES: DiffEquationsPageInfo[] = [
  {
    slug: 'the-law-of-change',
    title: 'The Law of Change',
    shortTitle: 'Law of Change',
    description: 'Type any law and watch thousands of specks obey it, pull a parachute, and draw a solution by hand',
    demoCount: 3,
  },
  {
    slug: 'first-order',
    title: 'First-Order Equations',
    shortTitle: 'First Order',
    description: 'Balance two areas to solve an equation, time doses of medicine, and turn a landscape into a stream',
    demoCount: 3,
  },
  {
    slug: 'when-the-future-forks',
    title: 'When the Future Forks',
    shortTitle: 'Forking Futures',
    description: 'A bucket that forgets its past, a recipe that builds solutions, and laws that run out of future',
    demoCount: 3,
  },
  {
    slug: 'growth-and-limits',
    title: 'Growth and Its Limits',
    shortTitle: 'Growth',
    description: 'Fit yeast and a nation with one curve, fish a lake to the brink, and draw your own rule of growth',
    demoCount: 3,
  },
  {
    slug: 'second-order',
    title: 'Second-Order Equations and Oscillators',
    shortTitle: 'Oscillators',
    description: 'Drag the two roots that decide a swing, drive a car over a road you draw, and mix solutions',
    demoCount: 3,
  },
  {
    slug: 'pushing-back',
    title: 'Resonance: Towers and Bridges',
    shortTitle: 'Resonance',
    description: 'Shake a tower until it breaks, tune a hanging mass to save it, and march a crowd over a bridge',
    demoCount: 3,
  },
  {
    slug: 'linear-systems',
    title: 'Linear Systems',
    shortTitle: 'Linear Systems',
    description: 'Fold the plane with four numbers, see why order matters, and connect tanks with pipes',
    demoCount: 3,
  },
  {
    slug: 'phase-portraits',
    title: 'Phase Portraits',
    shortTitle: 'Phase Plane',
    description: 'Rival species, a switch built from two genes, and the whole infinite plane inside a disc',
    demoCount: 3,
  },
  {
    slug: 'stability',
    title: 'Stability',
    shortTitle: 'Stability',
    description: 'Look at a point of rest through a microscope, catch a flow in a bowl, and tame a shower that answers late',
    demoCount: 3,
  },
  {
    slug: 'nonlinear',
    title: 'Living Systems and Limit Cycles',
    shortTitle: 'Living Systems',
    description: 'Hunt foxes and rabbits, count animals one by one, build a fence round a flow, and kick a heartbeat',
    demoCount: 4,
  },
  {
    slug: 'bifurcations',
    title: 'Bifurcations',
    shortTitle: 'Bifurcations',
    description: 'A folded surface with a cliff, a law of your own that splits, and a chemical clock that starts to tick',
    demoCount: 3,
  },
  {
    slug: 'kicks-and-responses',
    title: 'Kicks and Responses',
    shortTitle: 'Kicks',
    description: 'One tap tells everything about a machine: draw a push, move its poles, and find hidden rates of decay',
    demoCount: 3,
  },
  {
    slug: 'power-series-solutions',
    title: 'Power-Series Solutions',
    shortTitle: 'Power Series',
    description: 'Build a solution from powers, hunt the edge of the rainbow, and shake a hanging chain',
    demoCount: 3,
  },
  {
    slug: 'aiming-at-a-target',
    title: 'Aiming at a Target',
    shortTitle: 'Boundary Values',
    description: 'Throw through the wind, press a ruler until it bends, and tune a string of uneven thickness',
    demoCount: 3,
  },
  {
    slug: 'balancing-acts',
    title: 'Balancing Acts',
    shortTitle: 'Control',
    description: 'Balance a broom by hand and by feedback, hold a pendulum upside down by shaking it, and steady a drone',
    demoCount: 3,
  },
  {
    slug: 'lorenz',
    title: 'The Lorenz Equations',
    shortTitle: 'Lorenz',
    description: 'From warm air to three equations, two basins with a tangled border, and boxes that prove chaos',
    demoCount: 3,
  },
  {
    slug: 'numerical',
    title: 'Numerical Methods',
    shortTitle: 'Numerical',
    description: 'Race the solvers at equal cost, keep planets on course for centuries, and tame a stiff equation',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Epidemics, Slingshots and Pursuit',
    shortTitle: 'Applications',
    description: 'Hold back an epidemic, borrow speed from Jupiter, and run from a dog that always runs at you',
    demoCount: 3,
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
