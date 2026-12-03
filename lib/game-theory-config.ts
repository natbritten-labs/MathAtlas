/**
 * Game Theory Learning Path Configuration
 * Defines the structure and navigation for the Game Theory educational pages
 */

interface GameTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GAME_THEORY_PAGES: GameTheoryPageInfo[] = [
  {
    slug: 'payoff-matrices',
    title: 'Payoff Matrices & Dominance',
    shortTitle: 'Payoffs',
    description: 'Build payoff matrices, find dominant strategies, and explore classic 2x2 games',
    demoCount: 3,
  },
  {
    slug: 'nash-equilibrium',
    title: 'Nash Equilibrium',
    shortTitle: 'Nash',
    description: 'Visualize best response functions and find mixed-strategy equilibria in real time',
    demoCount: 3,
  },
  {
    slug: 'repeated-games',
    title: 'Repeated Games & Tournaments',
    shortTitle: 'Tournaments',
    description: 'Pit strategies against each other in iterated Prisoner\'s Dilemma tournaments',
    demoCount: 3,
  },
  {
    slug: 'evolutionary',
    title: 'Evolutionary Game Theory',
    shortTitle: 'Evolution',
    description: 'Watch populations evolve via replicator dynamics and spatial strategy competition',
    demoCount: 3,
  },
  {
    slug: 'auctions',
    title: 'Auction Theory',
    shortTitle: 'Auctions',
    description: 'Compare auction formats, discover revenue equivalence, and see the winner\'s curse',
    demoCount: 3,
  },
  {
    slug: 'matching',
    title: 'Matching & Mechanism Design',
    shortTitle: 'Matching',
    description: 'Animate the Gale-Shapley algorithm and explore stable matching step by step',
    demoCount: 3,
  },
  {
    slug: 'combinatorial-games',
    title: 'Combinatorial Games & Nim',
    shortTitle: 'Nim',
    description: 'Play Nim against a Sprague-Grundy AI and explore game trees visually',
    demoCount: 3,
  },
];

export function getGameTheoryPageInfo(slug: string): GameTheoryPageInfo | undefined {
  return GAME_THEORY_PAGES.find(p => p.slug === slug);
}

function getGameTheoryPageIndex(slug: string): number {
  return GAME_THEORY_PAGES.findIndex(p => p.slug === slug);
}

export function getPreviousGameTheoryPage(slug: string): GameTheoryPageInfo | null {
  const index = getGameTheoryPageIndex(slug);
  return index > 0 ? GAME_THEORY_PAGES[index - 1] : null;
}

export function getNextGameTheoryPage(slug: string): GameTheoryPageInfo | null {
  const index = getGameTheoryPageIndex(slug);
  return index >= 0 && index < GAME_THEORY_PAGES.length - 1
    ? GAME_THEORY_PAGES[index + 1]
    : null;
}

export function getTotalGameTheoryDemos(): number {
  return GAME_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
