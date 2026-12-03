interface ElectromagnetismPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const ELECTROMAGNETISM_PAGES: ElectromagnetismPageInfo[] = [
  {
    slug: 'electric-fields',
    title: 'Electric Fields',
    shortTitle: 'E Fields',
    description: 'Field lines, vector plots, and the superposition principle',
    demoCount: 3,
  },
  {
    slug: 'gauss-law',
    title: "Gauss's Law",
    shortTitle: "Gauss's Law",
    description: 'Electric flux, Gaussian surfaces, and conductor shielding',
    demoCount: 3,
  },
  {
    slug: 'electric-potential',
    title: 'Electric Potential',
    shortTitle: 'Potential',
    description: 'Equipotentials, E = -nabla V, and capacitors',
    demoCount: 3,
  },
  {
    slug: 'magnetic-fields',
    title: 'Magnetic Fields',
    shortTitle: 'B Fields',
    description: 'Current-generated fields, loops, and the Lorentz force',
    demoCount: 3,
  },
  {
    slug: 'ampere-faraday',
    title: "Ampere's & Faraday's Laws",
    shortTitle: 'Ampere/Faraday',
    description: 'Circulation, changing flux, and electromagnetic induction',
    demoCount: 3,
  },
  {
    slug: 'maxwell-equations',
    title: "Maxwell's Equations",
    shortTitle: 'Maxwell',
    description: 'The four equations unified, displacement current, and symmetry',
    demoCount: 3,
  },
  {
    slug: 'em-waves',
    title: 'Electromagnetic Waves',
    shortTitle: 'EM Waves',
    description: 'Wave propagation, polarization, and the EM spectrum',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Energy & Applications',
    shortTitle: 'Applications',
    description: 'Poynting vector, LC circuits, and standing waves',
    demoCount: 3,
  },
];

export function getElectromagnetismPageInfo(slug: string): ElectromagnetismPageInfo | undefined {
  return ELECTROMAGNETISM_PAGES.find((page) => page.slug === slug);
}

export function getPreviousElectromagnetismPage(slug: string): ElectromagnetismPageInfo | undefined {
  const index = ELECTROMAGNETISM_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return ELECTROMAGNETISM_PAGES[index - 1];
  }
  return undefined;
}

export function getNextElectromagnetismPage(slug: string): ElectromagnetismPageInfo | undefined {
  const index = ELECTROMAGNETISM_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < ELECTROMAGNETISM_PAGES.length - 1) {
    return ELECTROMAGNETISM_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalElectromagnetismDemos(): number {
  return ELECTROMAGNETISM_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
