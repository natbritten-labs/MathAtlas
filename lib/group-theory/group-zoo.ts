/**
 * Catalog of all groups up to order 8 (14 groups)
 * With metadata, properties, and layout hints
 */

import {
  cyclicGroup,
  dihedralGroup,
  symmetricGroup3,
  klein4,
  generateGroup,
  type Permutation,
} from '@/lib/galois/groups';
import type { GroupDef } from './types';

/**
 * Quaternion group Q8 as permutations on 8 elements
 */
export function quaternionGroup(): Permutation[] {
  // Q8 = {1, -1, i, -i, j, -j, k, -k}
  // Represented as permutations on 8 points
  const i: Permutation = [2, 3, 1, 0, 6, 7, 5, 4]; // i
  const j: Permutation = [4, 5, 7, 6, 1, 0, 2, 3]; // j
  return generateGroup([i, j]);
}

export interface GroupZooEntry {
  def: GroupDef;
  getElements: () => Permutation[];
  generatorLabels: string[];
  properties: {
    abelian: boolean;
    cyclic: boolean;
    simple: boolean;
    centerSize: number;
  };
}

export const GROUP_ZOO: GroupZooEntry[] = [
  // Order 1
  {
    def: {
      name: 'Trivial Group',
      shortName: 'Z1',
      order: 1,
      generators: [[0]],
      isAbelian: true,
      isCyclic: true,
      description: 'The group with just one element -- the identity.',
    },
    getElements: () => cyclicGroup(1),
    generatorLabels: ['e'],
    properties: { abelian: true, cyclic: true, simple: false, centerSize: 1 },
  },
  // Order 2
  {
    def: {
      name: 'Cyclic Group of Order 2',
      shortName: 'Z2',
      order: 2,
      generators: [[1, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'The simplest non-trivial group. On/off, flip, parity.',
    },
    getElements: () => cyclicGroup(2),
    generatorLabels: ['a'],
    properties: { abelian: true, cyclic: true, simple: true, centerSize: 2 },
  },
  // Order 3
  {
    def: {
      name: 'Cyclic Group of Order 3',
      shortName: 'Z3',
      order: 3,
      generators: [[1, 2, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'Rotations of an equilateral triangle (without reflections).',
    },
    getElements: () => cyclicGroup(3),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: true, centerSize: 3 },
  },
  // Order 4: Z4
  {
    def: {
      name: 'Cyclic Group of Order 4',
      shortName: 'Z4',
      order: 4,
      generators: [[1, 2, 3, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'Rotations of a square (without reflections).',
    },
    getElements: () => cyclicGroup(4),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: false, centerSize: 4 },
  },
  // Order 4: V4
  {
    def: {
      name: 'Klein Four-Group',
      shortName: 'V4',
      order: 4,
      generators: [[1, 0, 3, 2], [2, 3, 0, 1]],
      isAbelian: true,
      isCyclic: false,
      description: 'Four elements, every non-identity element has order 2. The symmetries of a rectangle.',
    },
    getElements: () => klein4(),
    generatorLabels: ['a', 'b'],
    properties: { abelian: true, cyclic: false, simple: false, centerSize: 4 },
  },
  // Order 5
  {
    def: {
      name: 'Cyclic Group of Order 5',
      shortName: 'Z5',
      order: 5,
      generators: [[1, 2, 3, 4, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'Rotations of a regular pentagon.',
    },
    getElements: () => cyclicGroup(5),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: true, centerSize: 5 },
  },
  // Order 6: Z6
  {
    def: {
      name: 'Cyclic Group of Order 6',
      shortName: 'Z6',
      order: 6,
      generators: [[1, 2, 3, 4, 5, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'Rotations of a regular hexagon. Isomorphic to Z2 x Z3.',
    },
    getElements: () => cyclicGroup(6),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: false, centerSize: 6 },
  },
  // Order 6: S3 = D3
  {
    def: {
      name: 'Symmetric Group S3',
      shortName: 'S3',
      order: 6,
      generators: [[1, 0, 2], [1, 2, 0]],
      isAbelian: false,
      isCyclic: false,
      description: 'All symmetries of an equilateral triangle. The smallest non-abelian group.',
    },
    getElements: () => symmetricGroup3(),
    generatorLabels: ['s', 'r'],
    properties: { abelian: false, cyclic: false, simple: false, centerSize: 1 },
  },
  // Order 7
  {
    def: {
      name: 'Cyclic Group of Order 7',
      shortName: 'Z7',
      order: 7,
      generators: [[1, 2, 3, 4, 5, 6, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'Rotations of a regular heptagon.',
    },
    getElements: () => cyclicGroup(7),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: true, centerSize: 7 },
  },
  // Order 8: Z8
  {
    def: {
      name: 'Cyclic Group of Order 8',
      shortName: 'Z8',
      order: 8,
      generators: [[1, 2, 3, 4, 5, 6, 7, 0]],
      isAbelian: true,
      isCyclic: true,
      description: 'The cyclic group of order 8.',
    },
    getElements: () => cyclicGroup(8),
    generatorLabels: ['r'],
    properties: { abelian: true, cyclic: true, simple: false, centerSize: 8 },
  },
  // Order 8: Z4 x Z2
  {
    def: {
      name: 'Z4 x Z2',
      shortName: 'Z4xZ2',
      order: 8,
      generators: [[1, 2, 3, 0, 4, 5, 6, 7], [0, 1, 2, 3, 5, 4, 7, 6]],
      isAbelian: true,
      isCyclic: false,
      description: 'Direct product of Z4 and Z2. Abelian but not cyclic.',
    },
    getElements: () => generateGroup([
      [1, 2, 3, 0, 4, 5, 6, 7],
      [0, 1, 2, 3, 5, 4, 7, 6],
    ]),
    generatorLabels: ['a', 'b'],
    properties: { abelian: true, cyclic: false, simple: false, centerSize: 8 },
  },
  // Order 8: Z2 x Z2 x Z2
  {
    def: {
      name: 'Z2 x Z2 x Z2',
      shortName: 'Z2³',
      order: 8,
      generators: [[1, 0, 2, 3, 4, 5, 6, 7], [0, 1, 3, 2, 4, 5, 6, 7], [0, 1, 2, 3, 5, 4, 6, 7]],
      isAbelian: true,
      isCyclic: false,
      description: 'Every non-identity element has order 2. The elementary abelian 2-group.',
    },
    getElements: () => generateGroup([
      [1, 0, 2, 3, 4, 5, 6, 7],
      [0, 1, 3, 2, 4, 5, 6, 7],
      [0, 1, 2, 3, 5, 4, 6, 7],
    ]),
    generatorLabels: ['a', 'b', 'c'],
    properties: { abelian: true, cyclic: false, simple: false, centerSize: 8 },
  },
  // Order 8: D4
  {
    def: {
      name: 'Dihedral Group D4',
      shortName: 'D4',
      order: 8,
      generators: [[1, 2, 3, 0], [0, 3, 2, 1]],
      isAbelian: false,
      isCyclic: false,
      description: 'Symmetries of a square. 4 rotations and 4 reflections.',
    },
    getElements: () => dihedralGroup(4),
    generatorLabels: ['r', 's'],
    properties: { abelian: false, cyclic: false, simple: false, centerSize: 2 },
  },
  // Order 8: Q8
  {
    def: {
      name: 'Quaternion Group',
      shortName: 'Q8',
      order: 8,
      generators: [[2, 3, 1, 0, 6, 7, 5, 4], [4, 5, 7, 6, 1, 0, 2, 3]],
      isAbelian: false,
      isCyclic: false,
      description: 'The quaternion group {±1, ±i, ±j, ±k}. Non-abelian but every subgroup is normal.',
    },
    getElements: () => quaternionGroup(),
    generatorLabels: ['i', 'j'],
    properties: { abelian: false, cyclic: false, simple: false, centerSize: 2 },
  },
];
