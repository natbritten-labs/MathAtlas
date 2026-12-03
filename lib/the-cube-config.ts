/**
 * The Cube (Easter Egg) Configuration
 * Preserved original Rubik's Cube group theory experience at /the-cube
 */

interface PageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const THE_CUBE_PAGES: PageInfo[] = [
  {
    slug: 'basics',
    title: 'Group Theory Basics',
    shortTitle: 'Basics',
    description: 'Learn the four fundamental properties that make Rubik\'s Cube a mathematical group',
    demoCount: 4,
  },
  {
    slug: 'properties',
    title: 'Group Properties',
    shortTitle: 'Properties',
    description: 'Discover how the Rubik\'s Cube group behaves: order, commutativity, and simplification',
    demoCount: 3,
  },
  {
    slug: 'algorithms',
    title: 'Algorithmic Tools',
    shortTitle: 'Algorithms',
    description: 'Master commutators and conjugates - the building blocks of speedcubing algorithms',
    demoCount: 2,
  },
  {
    slug: 'structure',
    title: 'Group Structure',
    shortTitle: 'Structure',
    description: 'Explore subgroups, patterns, cycles, and the massive size of the cube group',
    demoCount: 4,
  },
  {
    slug: 'advanced',
    title: 'Advanced Theory',
    shortTitle: 'Advanced',
    description: 'Dive deep into normal subgroups, cosets, quotient groups, and Cayley graphs',
    demoCount: 3,
  },
];

export function getTheCubePageInfo(slug: string): PageInfo | undefined {
  return THE_CUBE_PAGES.find(p => p.slug === slug);
}

function getTheCubePageIndex(slug: string): number {
  return THE_CUBE_PAGES.findIndex(p => p.slug === slug);
}

export function getPreviousTheCubePage(slug: string): PageInfo | null {
  const index = getTheCubePageIndex(slug);
  return index > 0 ? THE_CUBE_PAGES[index - 1] : null;
}

export function getNextTheCubePage(slug: string): PageInfo | null {
  const index = getTheCubePageIndex(slug);
  return index >= 0 && index < THE_CUBE_PAGES.length - 1
    ? THE_CUBE_PAGES[index + 1]
    : null;
}
