/**
 * Beautiful Varieties Gallery Configuration
 * Defines the structure and navigation for the Beautiful Varieties educational pages
 *
 * A museum-style gallery module: each lesson is one show-stopping object
 * from algebraic geometry, rendered in full glory with minimal prerequisites.
 */

interface BeautifulVarietiesPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
  icon: string;
  color: string;
}

export const BEAUTIFUL_VARIETIES_PAGES: BeautifulVarietiesPageInfo[] = [
  {
    slug: 'record-surfaces',
    title: 'The World-Record Surfaces',
    shortTitle: 'Record Surfaces',
    description:
      'Togliatti, Labs, Endraß, Barth, Sarti — the surfaces holding the world records for singular points',
    demoCount: 3,
    icon: '1',
    color: 'fuchsia',
  },
  {
    slug: 'amoebas-and-tropical-curves',
    title: 'Amoebas & Tropical Curves',
    shortTitle: 'Tropical',
    description:
      'Take logarithms of a curve and watch it cast an amoeba-shaped shadow that crystallizes into piecewise-linear bones',
    demoCount: 3,
    icon: '2',
    color: 'purple',
  },
  {
    slug: '3264-conics',
    title: 'The 3264 Conics',
    shortTitle: '3264 Conics',
    description:
      'How many conics are tangent to five given conics? Steiner guessed 7776. The truth is stranger — and all of them can be real',
    demoCount: 3,
    icon: '3',
    color: 'fuchsia',
  },
  {
    slug: 'hesse-configuration',
    title: 'The Hesse Configuration',
    shortTitle: 'Hesse',
    description:
      'Nine inflection points on twelve lines — a configuration so symmetric it cannot be drawn with real straight lines',
    demoCount: 3,
    icon: '4',
    color: 'purple',
  },
  {
    slug: 'ade-singularities',
    title: 'The ADE Singularities',
    shortTitle: 'ADE',
    description:
      'A sculptural gallery of the du Val singularities — and the Dynkin diagrams hiding inside each one',
    demoCount: 3,
    icon: '5',
    color: 'fuchsia',
  },
  {
    slug: 'curves-are-doughnuts',
    title: 'Elliptic Curves Are Doughnuts',
    shortTitle: 'Doughnuts',
    description:
      'A lattice in the complex plane rolls up into a torus, and the torus is secretly a cubic curve',
    demoCount: 3,
    icon: '6',
    color: 'purple',
  },
  {
    slug: 'polygons-are-spaces',
    title: 'Polygons That Are Spaces',
    shortTitle: 'Toric',
    description:
      'A triangle is the projective plane, a square is a product of lines — the magic dictionary of toric varieties',
    demoCount: 3,
    icon: '7',
    color: 'fuchsia',
  },
  {
    slug: 'real-curve-zoo',
    title: "The Real Curve Zoo & Hilbert's 16th",
    shortTitle: 'Curve Zoo',
    description:
      'How many ovals can a plane curve have, and how can they nest? A zoo of wild curves ending at an open problem',
    demoCount: 3,
    icon: '8',
    color: 'purple',
  },
];

export function getBeautifulVarietiesPageInfo(
  slug: string
): BeautifulVarietiesPageInfo | undefined {
  return BEAUTIFUL_VARIETIES_PAGES.find((p) => p.slug === slug);
}

function getBeautifulVarietiesPageIndex(slug: string): number {
  return BEAUTIFUL_VARIETIES_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousBeautifulVarietiesPage(
  slug: string
): BeautifulVarietiesPageInfo | null {
  const index = getBeautifulVarietiesPageIndex(slug);
  return index > 0 ? BEAUTIFUL_VARIETIES_PAGES[index - 1] : null;
}

export function getNextBeautifulVarietiesPage(
  slug: string
): BeautifulVarietiesPageInfo | null {
  const index = getBeautifulVarietiesPageIndex(slug);
  return index >= 0 && index < BEAUTIFUL_VARIETIES_PAGES.length - 1
    ? BEAUTIFUL_VARIETIES_PAGES[index + 1]
    : null;
}

export function getTotalBeautifulVarietiesDemos(): number {
  return BEAUTIFUL_VARIETIES_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
