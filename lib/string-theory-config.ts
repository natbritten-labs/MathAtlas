/**
 * Configuration for String Theory module pages
 */

interface StringTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const STRING_THEORY_PAGES: StringTheoryPageInfo[] = [
  {
    slug: 'why-strings',
    title: 'Why Strings?',
    shortTitle: 'Why Strings',
    description: 'From point particles to strings — and why quantum gravity demands them',
    demoCount: 4,
  },
  {
    slug: 'vibrating-strings',
    title: 'The Vibrating String',
    shortTitle: 'Vibrations',
    description: 'One string, many particles — vibration modes as the periodic table of physics',
    demoCount: 4,
  },
  {
    slug: 'worldsheet',
    title: 'Worldlines to Worldsheets',
    shortTitle: 'Worldsheet',
    description: 'A string sweeps out a surface in spacetime — and interactions become topology',
    demoCount: 4,
  },
  {
    slug: 'extra-dimensions',
    title: 'Extra Dimensions',
    shortTitle: 'Extra Dims',
    description: 'Kaluza–Klein towers, winding modes, and why the math demands ten dimensions',
    demoCount: 4,
  },
  {
    slug: 'calabi-yau',
    title: 'Calabi–Yau Manifolds',
    shortTitle: 'Calabi–Yau',
    description: 'The six hidden dimensions, curled into shapes that decide the laws of physics',
    demoCount: 5,
  },
  {
    slug: 'superstrings',
    title: 'Superstrings & the Five Theories',
    shortTitle: 'Superstrings',
    description: 'Supersymmetry tames the tachyon — and five consistent theories emerge',
    demoCount: 4,
  },
  {
    slug: 'dualities',
    title: 'Dualities & M-Theory',
    shortTitle: 'Dualities',
    description: 'T-duality, S-duality, and the eleven-dimensional web connecting everything',
    demoCount: 5,
  },
  {
    slug: 'branes',
    title: 'D-Branes',
    shortTitle: 'Branes',
    description: 'The surfaces where open strings end — and where gauge theories live',
    demoCount: 5,
  },
  {
    slug: 'holography',
    title: 'Holography & AdS/CFT',
    shortTitle: 'Holography',
    description: 'A universe on the boundary — gravity in the bulk equals gauge theory on the edge',
    demoCount: 4,
  },
  {
    slug: 'black-holes-and-strings',
    title: 'Black Holes & the Landscape',
    shortTitle: 'Black Holes',
    description: 'Counting black hole microstates string by string — and the landscape of vacua',
    demoCount: 4,
  },
];

export function getStringTheoryPageInfo(slug: string): StringTheoryPageInfo | undefined {
  return STRING_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousStringTheoryPage(slug: string): StringTheoryPageInfo | undefined {
  const index = STRING_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return STRING_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextStringTheoryPage(slug: string): StringTheoryPageInfo | undefined {
  const index = STRING_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < STRING_THEORY_PAGES.length - 1) {
    return STRING_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalStringTheoryDemos(): number {
  return STRING_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
