interface ProbabilityPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const PROBABILITY_PAGES: ProbabilityPageInfo[] = [
  {
    slug: 'random-walks',
    title: 'Random Walks',
    shortTitle: 'Random Walks',
    description: 'Animated 1D and 2D random walks converging to Brownian motion',
    demoCount: 3,
  },
  {
    slug: 'central-limit',
    title: 'Central Limit Theorem',
    shortTitle: 'CLT',
    description: 'Watch any distribution converge to a bell curve as you add samples',
    demoCount: 3,
  },
  {
    slug: 'distributions',
    title: 'Distribution Explorer',
    shortTitle: 'Distributions',
    description: 'Interactive PDF, CDF, and parameter exploration for common distributions',
    demoCount: 3,
  },
  {
    slug: 'monte-carlo',
    title: 'Monte Carlo Methods',
    shortTitle: 'Monte Carlo',
    description: 'Estimate pi, integrate curves, and simulate Buffon\'s needle',
    demoCount: 3,
  },
  {
    slug: 'law-of-large-numbers',
    title: 'Law of Large Numbers',
    shortTitle: 'LLN',
    description: 'Coin flips, sample means, and the gambler\'s ruin',
    demoCount: 3,
  },
  {
    slug: 'markov-chains',
    title: 'Markov Chains',
    shortTitle: 'Markov',
    description: 'State transitions, stationary distributions, and random walks on graphs',
    demoCount: 3,
  },
  {
    slug: 'bayes-theorem',
    title: 'Bayesian Inference',
    shortTitle: 'Bayes',
    description: 'Prior-to-posterior updating, medical tests, and Bayesian reasoning',
    demoCount: 3,
  },
];

export function getProbabilityPageInfo(slug: string): ProbabilityPageInfo | undefined {
  return PROBABILITY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousProbabilityPage(slug: string): ProbabilityPageInfo | undefined {
  const index = PROBABILITY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return PROBABILITY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextProbabilityPage(slug: string): ProbabilityPageInfo | undefined {
  const index = PROBABILITY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < PROBABILITY_PAGES.length - 1) {
    return PROBABILITY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalProbabilityDemos(): number {
  return PROBABILITY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
