/**
 * Classification of Finite Simple Groups Learning Path Configuration
 */

interface SimpleGroupsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const SIMPLE_GROUPS_PAGES: SimpleGroupsPageInfo[] = [
  {
    slug: 'what-are-simple-groups',
    title: 'What Are Simple Groups?',
    shortTitle: 'Simple Groups',
    description: 'The atoms of algebra — groups with no proper normal subgroups',
    demoCount: 3,
  },
  {
    slug: 'cyclic-primes',
    title: 'The Cyclic Primes',
    shortTitle: 'Cyclic',
    description: 'Z/pZ and composition series — factoring groups into simple pieces',
    demoCount: 3,
  },
  {
    slug: 'alternating-groups',
    title: 'The Alternating Groups',
    shortTitle: 'Alternating',
    description: 'Why Aₙ is simple for n ≥ 5 and what that means for polynomials',
    demoCount: 3,
  },
  {
    slug: 'lie-type',
    title: 'Groups of Lie Type',
    shortTitle: 'Lie Type',
    description: 'Matrix groups over finite fields — the 16 infinite families',
    demoCount: 3,
  },
  {
    slug: 'sporadic-groups',
    title: 'The 26 Sporadic Groups',
    shortTitle: 'Sporadic',
    description: 'From the Mathieu groups to the Monster — the exceptions that prove the rule',
    demoCount: 2,
  },
  {
    slug: 'the-proof',
    title: 'The Proof & Its History',
    shortTitle: 'The Proof',
    description: '50 years, 100+ mathematicians, 10,000+ pages — the enormous theorem',
    demoCount: 1,
  },
  {
    slug: 'moonshine',
    title: 'Connections & Moonshine',
    shortTitle: 'Moonshine',
    description: 'The Monster meets modular functions — the most surprising connection in mathematics',
    demoCount: 2,
  },
];

export function getSimpleGroupsPageInfo(slug: string): SimpleGroupsPageInfo | undefined {
  return SIMPLE_GROUPS_PAGES.find(p => p.slug === slug);
}

function getSimpleGroupsPageIndex(slug: string): number {
  return SIMPLE_GROUPS_PAGES.findIndex(p => p.slug === slug);
}

export function getPreviousSimpleGroupsPage(slug: string): SimpleGroupsPageInfo | null {
  const index = getSimpleGroupsPageIndex(slug);
  return index > 0 ? SIMPLE_GROUPS_PAGES[index - 1] : null;
}

export function getNextSimpleGroupsPage(slug: string): SimpleGroupsPageInfo | null {
  const index = getSimpleGroupsPageIndex(slug);
  return index >= 0 && index < SIMPLE_GROUPS_PAGES.length - 1
    ? SIMPLE_GROUPS_PAGES[index + 1]
    : null;
}

export function getTotalSimpleGroupsDemos(): number {
  return SIMPLE_GROUPS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
