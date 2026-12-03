/**
 * Cycle Analysis and Notation for Rubik's Cube
 *
 * This module provides utilities for analyzing piece cycles,
 * understanding move structure, and calculating group properties.
 */

import type { Move, Face } from '../types';
import { RubiksCube } from '../core/cube';
import { applyMove } from '../core/moves';

/**
 * Represents a piece position on the cube
 */
interface PiecePosition {
  face: Face;
  index: number;
}

/**
 * Represents a cycle of piece positions
 */
interface Cycle {
  positions: PiecePosition[];
  length: number;
}

/**
 * Complete cycle structure of a move
 */
interface CycleStructure {
  move: Move;
  cornerCycles: Cycle[];
  edgeCycles: Cycle[];
  totalCycles: number;
  affectedPieces: number;
}

/**
 * Famous cube patterns with their formulas
 */
export interface CubePattern {
  name: string;
  formula: Move[];
  description: string;
  category: 'symmetric' | 'checkerboard' | 'stripes' | 'dots' | 'other';
  moveCount: number;
}

/**
 * Subgroup information
 */
export interface Subgroup {
  name: string;
  generators: Move[];
  description: string;
  order: number | 'finite';
  examples: Move[][];
}

// Famous cube patterns
export const FAMOUS_PATTERNS: CubePattern[] = [
  {
    name: 'Superflip',
    formula: ['U', 'R2', 'F', 'B', 'R', 'B2', 'R', 'U2', 'L', 'B2', 'R', "U'", "D'", 'R2', 'F', "R'", 'L', 'B2', 'U2', 'F2'],
    description: 'All edges flipped, all corners solved. This pattern is exactly 20 moves from solved (God\'s Number)!',
    category: 'other',
    moveCount: 20,

  },
  {
    name: 'Checkerboard',
    formula: ['U2', 'D2', 'F2', 'B2', 'L2', 'R2'],
    description: 'Classic checkerboard pattern on all faces. Beautiful and symmetric!',
    category: 'checkerboard',
    moveCount: 6,

  },
  {
    name: '6-Spot',
    formula: ['U', "D'", 'R', "L'", 'F', "B'", 'U', "D'"],
    description: 'Creates dots in the center of each face. Simple but striking!',
    category: 'dots',
    moveCount: 8,

  },
  {
    name: 'Cube in a Cube',
    formula: ['F', 'L', 'F', "U'", 'R', 'U', 'F2', 'L2', "U'", "L'", 'B', "D'", "B'", 'L2', 'U'],
    description: 'A small cube pattern inside the larger cube. Mind-bending!',
    category: 'other',
    moveCount: 15,

  },
  {
    name: 'Anaconda',
    formula: ['L', 'U', "B'", "U'", 'R', "L'", 'B', "R'", 'F', "B'", 'D', 'R', "D'", "F'"],
    description: 'Snake-like pattern wrapping around the cube.',
    category: 'other',
    moveCount: 14,

  },
  {
    name: 'Six Crosses',
    formula: ['U', 'F', "B'", 'L2', 'U2', 'L2', "F'", 'B', 'U2', 'L2', 'U'],
    description: 'Cross (plus-sign) patterns on all six faces.',
    category: 'other',
    moveCount: 11,

  },
  {
    name: 'Kilt',
    formula: ["U'", 'R2', 'L2', 'F2', 'B2', "U'", 'R', 'L', 'F', "B'", 'U', 'F2', 'D2', 'R2', 'L2', 'F2', 'U2', 'F2', "U'", 'F2'],
    description: 'Creates a plaid/kilt pattern on the cube faces.',
    category: 'other',
    moveCount: 20,

  },
  {
    name: 'Vertical Stripes',
    formula: ['F', 'U', 'F', 'R', 'L2', 'B', "D'", 'R', 'D2', 'L', "D'", 'B', 'R2', 'L', 'F', 'U', 'F'],
    description: 'Vertical stripe pattern across faces.',
    category: 'stripes',
    moveCount: 17,

  },
];

/**
 * Common subgroups of the Rubik's Cube group
 */
export const SUBGROUPS: Subgroup[] = [
  {
    name: '⟨R⟩ - Single Face',
    generators: ['R'],
    description: 'Only R moves. This is a cyclic group of order 4 (R⁴ = identity).',
    order: 4,
    examples: [['R'], ['R2'], ["R'"], ['R', 'R', 'R', 'R']],
  },
  {
    name: '⟨R, U⟩ - 2-Gen',
    generators: ['R', 'U'],
    description: 'Only R and U moves. Like every subgroup of the finite cube group, it is finite: it has 73,483,200 elements - a tiny fraction of all cube positions, so most scrambles cannot be solved with R and U alone.',
    order: 73483200,
    examples: [['R', 'U'], ['R', 'U', "R'", "U'"], ['R', 'U2', 'R', 'U']],
  },
  {
    name: '⟨R2, U2, F2⟩ - Half Turns',
    generators: ['R2', 'U2', 'F2'],
    description: 'Only 180-degree moves of three faces. Every generator is its own inverse!',
    order: 2592,
    examples: [['R2', 'U2'], ['F2', 'R2', 'U2', 'F2']],
  },
  {
    name: '⟨R, L, F, B⟩ - No U/D',
    generators: ['R', 'L', 'F', 'B'],
    description: 'All moves except U and D. A finite (but astronomically large) subgroup of the cube group.',
    order: 'finite',
    examples: [['R', 'F'], ['L', 'B', 'R', 'F']],
  },
];

/**
 * Calculate the cycle structure of a move
 * For simplicity, we track which stickers move to which positions
 */
export function analyzeCycles(move: Move): CycleStructure {
  const cube = new RubiksCube();
  const original = cube.getState();

  applyMove(cube, move);
  const after = cube.getState();

  // Track which positions changed
  const changedPositions: PiecePosition[] = [];

  const faces: Face[] = ['U', 'D', 'L', 'R', 'F', 'B'];
  faces.forEach(face => {
    for (let i = 0; i < 9; i++) {
      if (original[face][i] !== after[face][i]) {
        changedPositions.push({ face, index: i });
      }
    }
  });

  return {
    move,
    cornerCycles: [], // Simplified for now
    edgeCycles: [], // Simplified for now
    totalCycles: changedPositions.length > 0 ? 1 : 0,
    affectedPieces: changedPositions.length,
  };
}

/**
 * Get a human-readable description of a move's cycle structure
 */
export function describeCycles(move: Move): string {
  const analysis = analyzeCycles(move);

  if (analysis.affectedPieces === 0) {
    return 'No pieces affected (identity)';
  }

  // Corners are at indices: 0, 2, 6, 8
  // Edges are at indices: 1, 3, 5, 7
  // Center is at index: 4

  const cornerIndices = [0, 2, 6, 8];
  const edgeIndices = [1, 3, 5, 7];

  let corners = 0;
  let edges = 0;

  const faces: Face[] = ['U', 'D', 'L', 'R', 'F', 'B'];
  const cube = new RubiksCube();
  const original = cube.getState();
  applyMove(cube, move);
  const after = cube.getState();

  faces.forEach(face => {
    cornerIndices.forEach(i => {
      if (original[face][i] !== after[face][i]) corners++;
    });
    edgeIndices.forEach(i => {
      if (original[face][i] !== after[face][i]) edges++;
    });
  });

  return `Affects ${corners} corner stickers and ${edges} edge stickers`;
}

/**
 * Calculate the total number of possible cube states
 * This is the order of the Rubik's Cube group
 */
export const CUBE_GROUP_ORDER = BigInt('43252003274489856000');

/**
 * Get breakdown of how the cube group order is calculated
 */
export function getGroupOrderCalculation(): {
  step: string;
  value: string;
  explanation: string;
}[] {
  return [
    {
      step: 'Corner Positions',
      value: '8!',
      explanation: '8 corners can be arranged in 8! = 40,320 ways',
    },
    {
      step: 'Corner Orientations',
      value: '3^7',
      explanation: 'Each corner has 3 orientations, but the last is determined by the others (3^7 = 2,187)',
    },
    {
      step: 'Edge Positions',
      value: '12!',
      explanation: '12 edges can be arranged in 12! = 479,001,600 ways',
    },
    {
      step: 'Edge Orientations',
      value: '2^11',
      explanation: 'Each edge has 2 orientations, but the last is determined by the others (2^11 = 2,048)',
    },
    {
      step: 'Parity Constraint',
      value: '÷ 2',
      explanation: 'Corner and edge permutations must have the same parity (divide by 2)',
    },
    {
      step: 'Total',
      value: '43,252,003,274,489,856,000',
      explanation: '(8! × 3^7 × 12! × 2^11) ÷ 2 = 43 quintillion possible states',
    },
  ];
}

/**
 * Get a pattern by name
 */
export function getPattern(name: string): CubePattern | undefined {
  return FAMOUS_PATTERNS.find(p => p.name.toLowerCase() === name.toLowerCase());
}

/**
 * Get patterns by category
 */
export function getPatternsByCategory(category: CubePattern['category']): CubePattern[] {
  return FAMOUS_PATTERNS.filter(p => p.category === category);
}

/**
 * Get a subgroup by name
 */
export function getSubgroup(name: string): Subgroup | undefined {
  return SUBGROUPS.find(s => s.name.toLowerCase().includes(name.toLowerCase()));
}
