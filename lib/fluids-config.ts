/**
 * Configuration for Fluid Dynamics & Navier-Stokes module pages
 */

interface FluidPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FLUIDS_PAGES: FluidPageInfo[] = [
  {
    slug: 'intro',
    title: 'Introduction to Fluid Dynamics',
    shortTitle: 'Intro',
    description: 'What is a fluid? Viscosity, the continuum hypothesis, and compressibility',
    demoCount: 3,
  },
  {
    slug: 'velocity-fields',
    title: 'Velocity Fields & Streamlines',
    shortTitle: 'Velocity Fields',
    description: 'Eulerian vs Lagrangian descriptions, streamlines, pathlines, and streaklines',
    demoCount: 3,
  },
  {
    slug: 'navier-stokes',
    title: 'The Navier-Stokes Equations',
    shortTitle: 'Navier-Stokes',
    description: 'Term-by-term breakdown of the governing equations of fluid motion',
    demoCount: 3,
  },
  {
    slug: 'vorticity',
    title: 'Vorticity & Circulation',
    shortTitle: 'Vorticity',
    description: 'The curl of velocity, Kelvin\'s circulation theorem, and vortex dynamics',
    demoCount: 3,
  },
  {
    slug: 'potential-flow',
    title: 'Potential Flow Theory',
    shortTitle: 'Potential Flow',
    description: 'Irrotational flow, superposition of sources and sinks, and the Joukowski airfoil',
    demoCount: 4,
  },
  {
    slug: 'boundary-layers',
    title: 'Boundary Layers & Drag',
    shortTitle: 'Boundary Layers',
    description: 'The no-slip condition, boundary layer growth, separation, and drag forces',
    demoCount: 3,
  },
  {
    slug: 'turbulence',
    title: 'Turbulence & the Energy Cascade',
    shortTitle: 'Turbulence',
    description: 'Laminar-to-turbulent transition, Kolmogorov theory, and the Millennium Prize Problem',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Real-World Applications',
    shortTitle: 'Applications',
    description: 'Wind tunnels, weather patterns, blood flow, and aerodynamic design',
    demoCount: 3,
  },
];

export function getFluidPageInfo(slug: string): FluidPageInfo | undefined {
  return FLUIDS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousFluidPage(slug: string): FluidPageInfo | undefined {
  const index = FLUIDS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return FLUIDS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextFluidPage(slug: string): FluidPageInfo | undefined {
  const index = FLUIDS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < FLUIDS_PAGES.length - 1) {
    return FLUIDS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalFluidDemos(): number {
  return FLUIDS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
