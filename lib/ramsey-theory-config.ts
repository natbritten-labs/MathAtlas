/**
 * Configuration for Ramsey Theory module pages
 */

interface RamseyTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RAMSEY_THEORY_PAGES: RamseyTheoryPageInfo[] = [
  {
    slug: 'party-problem',
    title: 'The Party Problem',
    shortTitle: 'The Party',
    description: 'Six people, and three of them are always mutual friends or mutual strangers',
    demoCount: 4,
  },
  {
    slug: 'ramseys-theorem',
    title: "Ramsey's Theorem",
    shortTitle: "Ramsey's Theorem",
    description: 'Order is unavoidable — every large enough structure contains the pattern you were avoiding',
    demoCount: 4,
  },
  {
    slug: 'probabilistic-method',
    title: 'The Probabilistic Method',
    shortTitle: 'Randomness',
    description: 'Erdős proved colourings exist without ever building one, and invented a whole technique doing it',
    demoCount: 4,
  },
  {
    slug: 'small-numbers',
    title: 'Small Ramsey Numbers',
    shortTitle: 'Small Numbers',
    description: 'We know R(4,4) is 18 and have almost no idea what R(5,5) is',
    demoCount: 4,
  },
  {
    slug: 'more-colours',
    title: 'More Than Two Colours',
    shortTitle: 'More Colours',
    description: 'Sixteen vertices, three colours, no monochromatic triangle — and one exceptional graph behind it',
    demoCount: 4,
  },
  {
    slug: 'on-the-integers',
    title: 'Ramsey on the Integers',
    shortTitle: 'Integers',
    description: 'Colour the whole number line and arithmetic patterns survive anyway',
    demoCount: 4,
  },
  {
    slug: 'happy-ending',
    title: 'The Happy Ending Problem',
    shortTitle: 'Happy Ending',
    description: 'Scatter enough points and a convex polygon appears whether you want one or not',
    demoCount: 4,
  },
  {
    slug: 'breaking-four-to-the-k',
    title: 'Breaking 4ᵏ',
    shortTitle: 'Breaking 4ᵏ',
    description: 'The 2023 result that moved a bound nobody had improved since 1935',
    demoCount: 4,
  },
  {
    slug: 'many-colours',
    title: 'Many Colours',
    shortTitle: 'Many Colours',
    description: 'With k colours the answer explodes — and for decades nobody could say how fast',
    demoCount: 4,
  },
  {
    slug: 'machine-age',
    title: 'The Machine Age',
    shortTitle: 'Machine Age',
    description: 'A $100 question of Erdős, answered in 2026 — and the answer is no',
    demoCount: 4,
  },
];

export function getRamseyTheoryPageInfo(slug: string): RamseyTheoryPageInfo | undefined {
  return RAMSEY_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousRamseyTheoryPage(slug: string): RamseyTheoryPageInfo | undefined {
  const index = RAMSEY_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return RAMSEY_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextRamseyTheoryPage(slug: string): RamseyTheoryPageInfo | undefined {
  const index = RAMSEY_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < RAMSEY_THEORY_PAGES.length - 1) {
    return RAMSEY_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalRamseyTheoryDemos(): number {
  return RAMSEY_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
