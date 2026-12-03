interface SymmetryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const SYMMETRY_PAGES: SymmetryPageInfo[] = [
  {
    slug: 'kaleidoscopes',
    title: 'Kaleidoscopes & Reflection Groups',
    shortTitle: 'Kaleidoscopes',
    description: 'Interactive kaleidoscope drawing with dihedral group symmetry',
    demoCount: 3,
  },
  {
    slug: 'frieze-patterns',
    title: 'Frieze Patterns',
    shortTitle: 'Friezes',
    description: 'The 7 frieze groups: translations, reflections, and glide reflections',
    demoCount: 3,
  },
  {
    slug: 'wallpaper-groups',
    title: 'Wallpaper Groups',
    shortTitle: 'Wallpaper',
    description: 'Paint a motif and watch it tile the plane in all 17 wallpaper symmetries',
    demoCount: 3,
  },
  {
    slug: 'tessellations',
    title: 'Regular & Semi-Regular Tessellations',
    shortTitle: 'Tessellations',
    description: 'Platonic and Archimedean tilings with interactive vertex figure explorer',
    demoCount: 3,
  },
  {
    slug: 'penrose-tilings',
    title: 'Penrose Tilings',
    shortTitle: 'Penrose',
    description: 'Aperiodic kites & darts with inflation, deflation, and matching rules',
    demoCount: 3,
  },
  {
    slug: 'islamic-patterns',
    title: 'Islamic Geometric Art',
    shortTitle: 'Islamic Art',
    description: 'Star polygons, rosette construction, and compass-and-straightedge geometry',
    demoCount: 3,
  },
  {
    slug: 'escher-tilings',
    title: 'Escher Metamorphosis',
    shortTitle: 'Escher',
    description: 'Deformable tiles that morph between shapes while preserving tessellation',
    demoCount: 3,
  },
  {
    slug: 'quasicrystals',
    title: 'Quasicrystals & Aperiodic Order',
    shortTitle: 'Quasicrystals',
    description: 'Cut-and-project method, forbidden symmetries, and diffraction patterns',
    demoCount: 3,
  },
];

export function getSymmetryPageInfo(slug: string): SymmetryPageInfo | undefined {
  return SYMMETRY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousSymmetryPage(slug: string): SymmetryPageInfo | undefined {
  const index = SYMMETRY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return SYMMETRY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextSymmetryPage(slug: string): SymmetryPageInfo | undefined {
  const index = SYMMETRY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < SYMMETRY_PAGES.length - 1) {
    return SYMMETRY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalSymmetryDemos(): number {
  return SYMMETRY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
