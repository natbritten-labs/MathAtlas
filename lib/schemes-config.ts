/**
 * Schemes & Modern Algebraic Geometry Learning Path Configuration
 */

interface SchemesPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const SCHEMES_PAGES: SchemesPageInfo[] = [
  {
    slug: 'the-spectrum',
    title: 'The Spectrum of a Ring',
    shortTitle: 'Spec',
    description:
      'Every commutative ring has a geometry — Spec(Z), Spec(k[x]), and the points you never knew you were missing',
    demoCount: 2,
  },
  {
    slug: 'zariski-topology',
    title: 'The Zariski Topology on Spec',
    shortTitle: 'Zariski',
    description:
      'A topology where open sets are huge and closed sets are rare — and why that\'s exactly right',
    demoCount: 1,
  },
  {
    slug: 'structure-sheaf',
    title: 'Sheaves & the Structure Sheaf',
    shortTitle: 'Sheaves',
    description:
      'Local data that glues — how sheaves encode "functions defined on open sets" consistently',
    demoCount: 1,
  },
  {
    slug: 'affine-schemes',
    title: 'Affine Schemes',
    shortTitle: 'Affine',
    description:
      'The triple (Spec R, O, R) — assembling topology, sheaf, and ring into a geometric object',
    demoCount: 1,
  },
  {
    slug: 'gluing-schemes',
    title: 'Gluing & Projective Schemes',
    shortTitle: 'Gluing',
    description:
      'Building global schemes from affine pieces — the projective line P¹ and beyond',
    demoCount: 2,
  },
  {
    slug: 'morphisms-fiber-products',
    title: 'Morphisms & Fiber Products',
    shortTitle: 'Morphisms',
    description:
      'Maps between schemes, base change, and families of geometric objects',
    demoCount: 2,
  },
  {
    slug: 'scheme-properties',
    title: 'Properties of Schemes',
    shortTitle: 'Properties',
    description:
      'Reduced, irreducible, integral, separated, proper — the adjectives of scheme theory',
    demoCount: 1,
  },
  {
    slug: 'sheaf-cohomology',
    title: 'Sheaf Cohomology & Riemann-Roch',
    shortTitle: 'Cohomology',
    description:
      'Counting global sections, measuring obstructions, and the most powerful theorem in algebraic geometry',
    demoCount: 1,
  },
];

export function getSchemesPageInfo(slug: string): SchemesPageInfo | undefined {
  return SCHEMES_PAGES.find((p) => p.slug === slug);
}

function getSchemesPageIndex(slug: string): number {
  return SCHEMES_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousSchemesPage(slug: string): SchemesPageInfo | null {
  const index = getSchemesPageIndex(slug);
  return index > 0 ? SCHEMES_PAGES[index - 1] : null;
}

export function getNextSchemesPage(slug: string): SchemesPageInfo | null {
  const index = getSchemesPageIndex(slug);
  return index >= 0 && index < SCHEMES_PAGES.length - 1
    ? SCHEMES_PAGES[index + 1]
    : null;
}

export function getTotalSchemesDemos(): number {
  return SCHEMES_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
