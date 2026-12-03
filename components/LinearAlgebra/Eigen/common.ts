/**
 * Pieces shared by the Eigenvectors demos: the preset matrices of the first two demos, number
 * formatting for eigenvalues (real or a complex pair), and the board conversions.
 */
import type { Vec as P } from '@/lib/geometry/core';
import type { Complex } from '@/lib/linear-algebra/decompositions';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import type { Eigen2 } from '@/lib/linear-algebra/eigen-explore';

export interface MatrixPreset {
  id: string;
  label: string;
  matrix: Matrix;
}

/** Entries are kept to tenths so the reader can type them back in. */
export const PRESETS: MatrixPreset[] = [
  {
    id: 'stretch',
    label: 'Stretch and squash',
    matrix: [
      [1.5, 1],
      [0.5, 1],
    ],
  },
  {
    id: 'shear',
    label: 'Shear',
    matrix: [
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'rotation',
    label: 'Rotation',
    matrix: [
      [0.8, -0.6],
      [0.6, 0.8],
    ],
  },
  {
    id: 'reflection',
    label: 'Reflection',
    matrix: [
      [0.6, 0.8],
      [0.8, -0.6],
    ],
  },
  {
    id: 'projection',
    label: 'Projection',
    matrix: [
      [0.8, 0.4],
      [0.4, 0.2],
    ],
  },
];

export const LIMIT = 3;

/** Round a matrix entry the reader drags to tenths, within ±LIMIT. */
export const snapEntry = (x: number) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, x)) * 10) / 10;

export const matrixFromColumns = (a1: P, a2: P): Matrix => [
  [a1.x, a2.x],
  [a1.y, a2.y],
];

export const columnsOf = (m: Matrix): { a1: P; a2: P } => ({ a1: { x: m[0][0], y: m[1][0] }, a2: { x: m[0][1], y: m[1][1] } });

export const applyTo = (m: Matrix, p: P): P => ({ x: m[0][0] * p.x + m[0][1] * p.y, y: m[1][0] * p.x + m[1][1] * p.y });

/** One eigenvalue: a real number, or a ± bi. */
export function fmtComplex(c: Complex, digits = 3): string {
  if (c.im === 0) return fmt(c.re, digits);
  const sign = c.im < 0 ? '−' : '+';
  return `${fmt(c.re, digits)} ${sign} ${fmt(Math.abs(c.im), digits)}i`;
}

/** Both eigenvalues in a short phrase: "2 and 0.5", "1 (twice)", "0.8 ± 0.6i". */
export function describeValues(e: Eigen2, digits = 3): string {
  const [l1, l2] = e.values;
  if (e.kind === 'complex') return `${fmt(l1.re, digits)} ± ${fmt(l1.im, digits)}i`;
  if (e.kind === 'distinct') return `${fmt(l1.re, digits)} and ${fmt(l2.re, digits)}`;
  return `${fmt(l1.re, digits)} (twice)`;
}

/** A vector as "(x, y)". */
export const fmtVec = (x: number, y: number, digits = 2) => `(${fmt(x, digits)}, ${fmt(y, digits)})`;
