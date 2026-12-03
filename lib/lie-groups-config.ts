/**
 * Configuration for Lie Groups & Lie Algebras module pages
 */

interface LieGroupsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const LIE_GROUPS_PAGES: LieGroupsPageInfo[] = [
  {
    slug: 'what-is-a-lie-group',
    title: 'What is a Lie Group?',
    shortTitle: 'Lie Groups',
    description: 'Groups that are also smooth manifolds — where algebra meets geometry',
    demoCount: 4,
  },
  {
    slug: 'matrix-lie-groups',
    title: 'Matrix Lie Groups',
    shortTitle: 'Matrix Groups',
    description: 'GL(n), SL(n), O(n), SO(n), U(n), SU(n) as geometric objects',
    demoCount: 4,
  },
  {
    slug: 'exponential-map',
    title: 'The Exponential Map',
    shortTitle: 'Exp Map',
    description: 'exp: Lie algebra → Lie group — tangent vectors generate group elements',
    demoCount: 4,
  },
  {
    slug: 'so3-rotations',
    title: 'SO(3) and 3D Rotations',
    shortTitle: 'SO(3)',
    description: 'Axis-angle, Euler angles, gimbal lock, and SLERP interpolation',
    demoCount: 5,
  },
  {
    slug: 'su2-quaternions',
    title: 'SU(2) and Quaternions',
    shortTitle: 'Quaternions',
    description: 'Double cover of SO(3), the belt trick, and quaternion rotations',
    demoCount: 4,
  },
  {
    slug: 'lie-algebras',
    title: 'Lie Algebras',
    shortTitle: 'Algebras',
    description: 'Tangent space at identity, the Lie bracket [X,Y], and structure constants',
    demoCount: 4,
  },
  {
    slug: 'adjoint-representation',
    title: 'The Adjoint Representation',
    shortTitle: 'Adjoint Rep',
    description: 'Ad and ad — the group acts on its own algebra',
    demoCount: 4,
  },
  {
    slug: 'root-systems',
    title: 'Root Systems & Dynkin Diagrams',
    shortTitle: 'Root Systems',
    description: 'Classification of simple Lie algebras through crystallographic patterns',
    demoCount: 5,
  },
  {
    slug: 'symmetry-physics',
    title: 'Symmetry in Physics',
    shortTitle: 'Physics',
    description: 'Gauge symmetries, Noether\'s theorem, and the Standard Model',
    demoCount: 4,
  },
  {
    slug: 'group-actions',
    title: 'Lie Group Actions',
    shortTitle: 'Actions',
    description: 'Orbits, stabilizers, and homogeneous spaces',
    demoCount: 4,
  },
];

export function getLieGroupsPageInfo(slug: string): LieGroupsPageInfo | undefined {
  return LIE_GROUPS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousLieGroupsPage(slug: string): LieGroupsPageInfo | undefined {
  const index = LIE_GROUPS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return LIE_GROUPS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextLieGroupsPage(slug: string): LieGroupsPageInfo | undefined {
  const index = LIE_GROUPS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < LIE_GROUPS_PAGES.length - 1) {
    return LIE_GROUPS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalLieGroupsDemos(): number {
  return LIE_GROUPS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
