/**
 * Composition series and solvability data for Galois Theory
 * Pre-computed composition factors for common groups
 */

interface CompositionFactor {
  groupName: string;
  order: number;
  isAbelian: boolean;
}

/**
 * Pre-computed composition series for notable groups.
 * Each series lists the successive quotient factors from top to bottom.
 * A group is solvable iff every composition factor is abelian (cyclic of prime order).
 */
export const COMPOSITION_SERIES: Record<string, CompositionFactor[]> = {
  S3: [
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
    { groupName: 'Z/3Z', order: 3, isAbelian: true },
  ],
  S4: [
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
    { groupName: 'Z/3Z', order: 3, isAbelian: true },
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
  ],
  A4: [
    { groupName: 'Z/3Z', order: 3, isAbelian: true },
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
  ],
  S5: [
    { groupName: 'Z/2Z', order: 2, isAbelian: true },
    { groupName: 'A5', order: 60, isAbelian: false },
  ],
  A5: [
    { groupName: 'A5', order: 60, isAbelian: false },
  ],
};

/**
 * Composition series as chains of subgroups (for display).
 * Each entry lists the subgroup names from the full group down to {e}.
 */
export const COMPOSITION_CHAINS: Record<string, string[]> = {
  S3: ['S3', 'A3', '{e}'],
  S4: ['S4', 'A4', 'V4', 'Z/2Z', '{e}'],
  A4: ['A4', 'V4', 'Z/2Z', '{e}'],
  S5: ['S5', 'A5', '{e}'],
  A5: ['A5', '{e}'],
};

/**
 * Group orders for display
 */
export const GROUP_ORDERS: Record<string, number> = {
  S3: 6,
  S4: 24,
  A4: 12,
  S5: 120,
  A5: 60,
};

/**
 * A group name as shown on screen: "S3" becomes "S₃". The plain names stay
 * the lookup keys for the tables above.
 */
export function groupLabel(name: string): string {
  return name.replace(/\b([A-Z])(\d+)\b/g, (_, letter: string, digits: string) =>
    letter + digits.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
  );
}

/**
 * Check whether a group (by name) is solvable.
 * A group is solvable iff all composition factors are abelian.
 */
export function isSolvableGroup(name: string): boolean {
  const factors = COMPOSITION_SERIES[name];
  if (!factors) return false;
  return factors.every((f) => f.isAbelian);
}

/**
 * Pre-computed derived (commutator) series for display.
 * Each entry maps group name -> list of { name, order } for successive derived subgroups.
 */
interface DerivedStep {
  name: string;
  order: number;
}

export const DERIVED_SERIES: Record<string, DerivedStep[]> = {
  S3: [
    { name: 'S3', order: 6 },
    { name: 'A3 = Z/3Z', order: 3 },
    { name: '{e}', order: 1 },
  ],
  S4: [
    { name: 'S4', order: 24 },
    { name: 'A4', order: 12 },
    { name: 'V4', order: 4 },
    { name: '{e}', order: 1 },
  ],
  A4: [
    { name: 'A4', order: 12 },
    { name: 'V4', order: 4 },
    { name: '{e}', order: 1 },
  ],
  S5: [
    { name: 'S5', order: 120 },
    { name: 'A5', order: 60 },
    { name: 'A5', order: 60 },
  ],
  A5: [
    { name: 'A5', order: 60 },
    { name: 'A5', order: 60 },
  ],
};

/**
 * Radical tower data for solvable polynomials.
 * Each step shows the field extension and the root adjoined.
 */
interface TowerStep {
  field: string;
  adjoin: string;
  galoisGroup: string;
  groupOrder: number;
}

export interface RadicalTower {
  polynomial: string;
  degree: number;
  steps: TowerStep[];
}

export const RADICAL_TOWERS: RadicalTower[] = [
  {
    polynomial: 'x² - 2',
    degree: 2,
    steps: [
      { field: 'Q', adjoin: '', galoisGroup: '', groupOrder: 1 },
      { field: 'Q(√2)', adjoin: '√2', galoisGroup: 'Z/2Z', groupOrder: 2 },
    ],
  },
  {
    polynomial: 'x³ - 2',
    degree: 3,
    steps: [
      { field: 'Q', adjoin: '', galoisGroup: '', groupOrder: 1 },
      { field: 'Q(ω)', adjoin: 'ω (cube root of unity)', galoisGroup: 'Z/2Z', groupOrder: 2 },
      { field: 'Q(ω, ∛2)', adjoin: '∛2', galoisGroup: 'Z/3Z', groupOrder: 3 },
    ],
  },
  {
    polynomial: 'x⁴ - 1',
    degree: 4,
    steps: [
      { field: 'Q', adjoin: '', galoisGroup: '', groupOrder: 1 },
      { field: 'Q(i)', adjoin: 'i = √(-1)', galoisGroup: 'Z/2Z', groupOrder: 2 },
    ],
  },
];
