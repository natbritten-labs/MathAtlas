/**
 * S₃ acting on a triangle and D₄ acting on a square, with their standard 2D
 * representations.
 *
 * Everything here is in ordinary maths coordinates (y up), so a rotation
 * matrix [[cos θ, -sin θ], [sin θ, cos θ]] with θ > 0 turns anticlockwise.
 * The demos convert to the canvas (y down) in one place, `toScreen`, so the
 * shape, the basis-vector arrows and the printed matrix all show the same
 * action turning the same way.
 */

import type { Point } from '@/lib/group-theory/geometry';
import { interpolateSymmetry } from '@/lib/group-theory/rigid-motion';

type Matrix = [number, number, number, number]; // row-major [a, b, c, d]

const S3 = Math.sqrt(3) / 2;

/** Maths coordinates to canvas coordinates: centre (cx, cy), y flipped. */
export function toScreen(p: Point, cx: number, cy: number, scale: number): Point {
  return { x: cx + p.x * scale, y: cy - p.y * scale };
}

export function applyMatrix(m: Matrix, p: Point): Point {
  return { x: m[0] * p.x + m[1] * p.y, y: m[2] * p.x + m[3] * p.y };
}

/** The columns of a matrix: the images of e₁ and e₂. */
const columns = (m: Matrix): Point[] => [{ x: m[0], y: m[2] }, { x: m[1], y: m[3] }];
const BASIS: Point[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }];

/**
 * Vertex 1 at the top, then vertices 2 and 3 anticlockwise, so (123) is the
 * anticlockwise turn by 120°, like r in Group Theory.
 */
export const TRIANGLE_VERTICES: Point[] = [
  { x: 0, y: 1 },
  { x: -S3, y: -0.5 },
  { x: S3, y: -0.5 },
];

export interface S3Element {
  name: string;
  /** Vertex i moves to vertex permutation[i]'s place; the matrix does the same. */
  permutation: number[];
  /** The standard representation, in maths coordinates. */
  matrix2d: Matrix;
  character: { trivial: number; sign: number; standard: number };
}

export const S3_ELEMENTS: S3Element[] = [
  { name: 'e (identity)', permutation: [0, 1, 2], matrix2d: [1, 0, 0, 1], character: { trivial: 1, sign: 1, standard: 2 } },
  { name: '(12) swap', permutation: [1, 0, 2], matrix2d: [0.5, -S3, -S3, -0.5], character: { trivial: 1, sign: -1, standard: 0 } },
  { name: '(13) swap', permutation: [2, 1, 0], matrix2d: [0.5, S3, S3, -0.5], character: { trivial: 1, sign: -1, standard: 0 } },
  { name: '(23) swap', permutation: [0, 2, 1], matrix2d: [-1, 0, 0, 1], character: { trivial: 1, sign: -1, standard: 0 } },
  { name: '(123) rotate', permutation: [1, 2, 0], matrix2d: [-0.5, -S3, S3, -0.5], character: { trivial: 1, sign: 1, standard: -1 } },
  { name: '(132) rotate', permutation: [2, 0, 1], matrix2d: [-0.5, S3, -S3, -0.5], character: { trivial: 1, sign: 1, standard: -1 } },
];

/** A frame of an animation, in maths coordinates. */
interface ActionFrame {
  vertices: Point[];
  /** The matrix's columns mid-motion: the moving images of e₁ and e₂. */
  columns: Point[];
}

const LINEAR = (t: number) => t;

/** S₃ element `el` a fraction `t` (already eased) of the way through. */
export function s3Frame(el: S3Element, t: number): ActionFrame {
  // ±120° either way, so the shorter way round is the matrix's own angle.
  return {
    vertices: interpolateSymmetry(TRIANGLE_VERTICES, el.permutation.map(j => TRIANGLE_VERTICES[j]), t, { ease: LINEAR }),
    columns: interpolateSymmetry(BASIS, columns(el.matrix2d), t, { ease: LINEAR }),
  };
}

export const SQUARE_VERTICES: Point[] = [
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
];

export interface D4Element {
  name: string;
  label: string;
  matrix: Matrix;
  type: 'rotation' | 'reflection';
}

// r is the quarter-turn anticlockwise; products are matrix products, so rs means s first, then r.
export const D4_ELEMENTS: D4Element[] = [
  { name: 'e', label: 'Identity', matrix: [1, 0, 0, 1], type: 'rotation' },
  { name: 'r', label: 'Rotate 90', matrix: [0, -1, 1, 0], type: 'rotation' },
  { name: 'r²', label: 'Rotate 180', matrix: [-1, 0, 0, -1], type: 'rotation' },
  { name: 'r³', label: 'Rotate 270', matrix: [0, 1, -1, 0], type: 'rotation' },
  { name: 's', label: 'Reflect x', matrix: [1, 0, 0, -1], type: 'reflection' },
  { name: 'rs', label: 'Reflect y=x', matrix: [0, 1, 1, 0], type: 'reflection' },
  { name: 'r²s', label: 'Reflect y', matrix: [-1, 0, 0, 1], type: 'reflection' },
  { name: 'r³s', label: 'Reflect y=-x', matrix: [0, -1, -1, 0], type: 'reflection' },
];

/** D₄ element `el` a fraction `t` (already eased) of the way through. */
export function d4Frame(el: D4Element, t: number): ActionFrame {
  // Turn anticlockwise, so r³ sweeps 270° as its label says.
  const motion = { turn: 1 as const, ease: LINEAR };
  return {
    vertices: interpolateSymmetry(SQUARE_VERTICES, SQUARE_VERTICES.map(v => applyMatrix(el.matrix, v)), t, motion),
    columns: interpolateSymmetry(BASIS, columns(el.matrix), t, motion),
  };
}
