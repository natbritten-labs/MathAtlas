/**
 * Cosets - Visualize quotient groups and equivalence classes
 *
 * A coset is a partition of a group based on a subgroup.
 * Left coset: gH = {gh | h ∈ H}
 * Right coset: Hg = {hg | h ∈ H}
 */

import { Move } from '../types';
import { RubiksCube } from '../core/cube';
import { applyMoves, parseNotation } from '@/lib/solver';
import { areCubeStatesEqual } from './comparison';

interface Coset {
  representative: Move[];
  elements: Move[][];
  size: number;
  color: string; // For visualization
}

interface QuotientGroup {
  name: string;
  description: string;
  subgroup: Move[][];
  cosets: Coset[];
  quotientSize: number;
}

/**
 * Generate left cosets of a subgroup
 * g H = { g h | h in H }
 */
function generateLeftCosets(
  subgroupElements: Move[][],
  representatives: Move[][]
): Coset[] {
  const colors = [
    '#3b82f6', // blue
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#ec4899', // pink
    '#06b6d4', // cyan
    '#f97316', // orange
  ];

  return representatives.map((rep, index) => {
    // Generate all elements g·h for this coset
    const elements = subgroupElements.map(h => [...rep, ...h]);

    return {
      representative: rep,
      elements,
      size: elements.length,
      color: colors[index % colors.length]
    };
  });
}

/**
 * Find which coset an element belongs to
 */
function findCoset(element: Move[], cosets: Coset[]): number {
  // Check each coset to see if element is in it
  for (let i = 0; i < cosets.length; i++) {
    const cube1 = new RubiksCube();
    applyMoves(cube1, element);
    const state1 = cube1.getState();

    // Check if element produces same state as any element in this coset
    for (const cosetElement of cosets[i].elements) {
      const cube2 = new RubiksCube();
      applyMoves(cube2, cosetElement);
      const state2 = cube2.getState();

      if (areCubeStatesEqual(state1, state2)) {
        return i;
      }
    }
  }

  return -1; // Not found
}

/**
 * Get example quotient groups
 */
export function getQuotientGroups(): QuotientGroup[] {
  return [
    {
      name: 'Cosets of ⟨R2⟩',
      description: 'Cosets of the order-2 subgroup ⟨R2⟩. Since each coset has 2 elements, the cube group splits into |G| / 2 ≈ 2.2 × 10¹⁹ cosets — two sample cosets are shown here. ⟨R2⟩ is not normal in G, so these cosets do not form a quotient group.',
      subgroup: [
        [], // identity
        parseNotation('R2'),
      ],
      cosets: generateLeftCosets(
        [[], parseNotation('R2')],
        [
          [], // Identity coset (the subgroup itself)
          parseNotation('R'), // R coset
        ]
      ),
      quotientSize: 2
    },
    {
      name: 'Cosets of ⟨R⟩',
      description: 'Cosets of the order-4 subgroup ⟨R⟩. Each coset has 4 elements, so there are |G| / 4 ≈ 1.1 × 10¹⁹ cosets in total — two samples are shown here. ⟨R⟩ is not normal in G, so these cosets do not form a quotient group.',
      subgroup: [
        [],
        parseNotation('R'),
        parseNotation('R2'),
        parseNotation('R\''),
      ],
      cosets: generateLeftCosets(
        [[], parseNotation('R'), parseNotation('R2'), parseNotation('R\'')],
        [
          [], // Identity coset
          parseNotation('U'), // Example from another coset
        ]
      ),
      quotientSize: 2
    },
    {
      name: 'Even / Odd Permutations',
      description: 'The subgroup of states with an even corner permutation has index 2, so there are exactly 2 cosets: even and odd. This subgroup is normal, so here the cosets genuinely form a quotient group of order 2. (Two sample elements of each coset are shown.)',
      subgroup: [
        [],
        parseNotation('R U R\' U\''), // Sexy move (even permutation)
      ],
      cosets: [
        {
          representative: [],
          elements: [[], parseNotation('R U R\' U\'')],
          size: 2,
          color: '#3b82f6'
        },
        {
          representative: parseNotation('R'),
          elements: [parseNotation('R'), parseNotation('R R U R\' U\'')],
          size: 2,
          color: '#ef4444'
        }
      ],
      quotientSize: 2
    }
  ];
}

/**
 * Explain what a coset represents
 */
export function explainCoset(coset: Coset, subgroupName: string): string {
  const repStr = coset.representative.length > 0
    ? coset.representative.join(' ')
    : '(identity)';

  return `This coset is represented by ${repStr}. It contains all cube states that can be ` +
    `reached by first applying ${repStr}, then any move from ${subgroupName}. ` +
    `All states in this coset are "equivalent" in the quotient group.`;
}

/**
 * Get educational content about cosets
 */
export function getCosetsContent(): {
  title: string;
  definition: string;
  intuition: string;
  examples: string[];
  properties: string[];
} {
  return {
    title: 'Cosets and Quotient Groups',
    definition: 'Given a subgroup H of group G and an element g ∈ G, the left coset is ' +
      'gH = {gh | h ∈ H}. The set of all cosets forms the quotient group G/H (when H is normal).',
    intuition: 'Cosets partition the group into "equivalent" chunks. Think of it like dividing ' +
      'cube states into categories based on certain features. For example, we could group all ' +
      'states by "how scrambled the top face is", ignoring everything else.',
    examples: [
      'Cosets of ⟨R⟩ (order 4): the cube group splits into |G| / 4 ≈ 1.1 × 10¹⁹ cosets of size 4',
      'Cosets of ⟨R2⟩ (order 2): the cube group splits into |G| / 2 ≈ 2.2 × 10¹⁹ cosets of size 2',
      'Even/Odd corner permutations: exactly 2 cosets (index 2, and this subgroup is normal)',
      'G / {e}: Every element is its own coset (trivial quotient)'
    ],
    properties: [
      'All cosets of H have the same size as H',
      'Cosets partition G - every element is in exactly one coset',
      'If H is normal, the cosets form a group (quotient group)',
      'The number of cosets is called the index [G:H]',
      'Lagrange\'s Theorem: |G| = |H| × [G:H]'
    ]
  };
}

/**
 * Visualize how cosets partition the group
 */
export function visualizeCosetPartition(
  cosets: Coset[]
): {
  totalElements: number;
  cosetSizes: number[];
  description: string;
} {
  const totalElements = cosets.reduce((sum, coset) => sum + coset.size, 0);
  const cosetSizes = cosets.map(c => c.size);

  const description = `Each coset shown has ${cosetSizes[0]} elements — the same size as the ` +
    `subgroup H (all cosets of a subgroup have equal size). ` +
    `Showing ${cosets.length} sample cosets: ${totalElements} = ${cosets.length} × ${cosetSizes[0]} elements displayed.`;

  return {
    totalElements,
    cosetSizes,
    description
  };
}

/**
 * Get the multiplication table for a quotient group
 */
export function getQuotientGroupTable(quotientGroup: QuotientGroup): {
  labels: string[];
  table: number[][];
} {
  const labels = quotientGroup.cosets.map((c, _i) =>
    c.representative.length > 0 ? c.representative.join(' ') : 'e'
  );

  // For small quotient groups, compute the multiplication table
  // coset(g) * coset(h) = coset(gh)
  const table: number[][] = [];

  for (let i = 0; i < quotientGroup.cosets.length; i++) {
    const row: number[] = [];
    for (let j = 0; j < quotientGroup.cosets.length; j++) {
      // Multiply representatives
      const product = [
        ...quotientGroup.cosets[i].representative,
        ...quotientGroup.cosets[j].representative
      ];

      // Find which coset this product belongs to.
      // -1 means the product lands outside the sample cosets listed here
      // (possible because only a few of the astronomically many cosets are shown).
      const cosetIndex = findCoset(product, quotientGroup.cosets);
      row.push(cosetIndex);
    }
    table.push(row);
  }

  return { labels, table };
}
