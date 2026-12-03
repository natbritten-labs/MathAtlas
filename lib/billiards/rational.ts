/**
 * Rational polygons and the surfaces they unfold to.
 *
 * If every angle of a polygon is a rational multiple of π, say πmᵢ/nᵢ in
 * lowest terms, a ball inside it only ever travels in finitely many
 * directions: reflecting in the sides generates a dihedral group of 2N
 * directions, N = lcm(nᵢ). Glue 2N mirror copies of the table along their
 * sides (Katok–Zemlyakov, Fox–Kershner) and the billiard becomes straight-line
 * flow on a closed surface. Euler's formula gives its genus:
 *
 *   g = 1 + (N/2) · Σ (mᵢ − 1)/nᵢ
 *
 * The square and the equilateral triangle give a torus; the L-shaped room a
 * surface with two holes; the regular pentagon one with six.
 */

import type { Vec } from './table';

export interface RationalPolygon {
  name: string;
  vertices: Vec[];
  /** Interior angles as [m, n], meaning πm/n. */
  angles: [number, number][];
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

function reduceAngle([m, n]: [number, number]): [number, number] {
  const g = gcd(m, n);
  return [m / g, n / g];
}

/** N, the number of copies 2N, and the genus of the unfolded surface. */
export function unfoldedSurface(angles: [number, number][]): { N: number; copies: number; genus: number } {
  const reduced = angles.map(reduceAngle);
  const N = reduced.reduce((acc, [, n]) => lcm(acc, n), 1);
  const sum = reduced.reduce((acc, [m, n]) => acc + (m - 1) / n, 0);
  return { N, copies: 2 * N, genus: Math.round(1 + (N / 2) * sum) };
}

/**
 * Every direction a ball can travel in, starting at angle θ: the orbit of θ
 * under reflection in each side's direction. Stops at `cap` if the angles are
 * not rational and the orbit never closes.
 */
export function directionOrbit(vertices: Vec[], theta: number, cap = 400): number[] {
  const sideAngles = vertices.map((a, i) => {
    const b = vertices[(i + 1) % vertices.length];
    return Math.atan2(b.y - a.y, b.x - a.x);
  });
  const norm = (t: number) => ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const out: number[] = [norm(theta)];
  const same = (a: number, b: number) => {
    const d = Math.abs(a - b);
    return d < 1e-7 || Math.abs(d - 2 * Math.PI) < 1e-7;
  };
  for (let k = 0; k < out.length && out.length < cap; k++)
    for (const phi of sideAngles) {
      const next = norm(2 * phi - out[k]);
      if (!out.some((t) => same(t, next))) out.push(next);
      if (out.length >= cap) break;
    }
  return out.sort((a, b) => a - b);
}

function regular(n: number): Vec[] {
  return Array.from({ length: n }, (_, i) => ({
    x: Math.cos(-Math.PI / 2 + Math.PI / n + (2 * Math.PI * i) / n),
    y: Math.sin(-Math.PI / 2 + Math.PI / n + (2 * Math.PI * i) / n),
  }));
}

function fromAngles(alpha: number, beta: number): Vec[] {
  const gamma = Math.PI - alpha - beta;
  const b = Math.sin(beta) / Math.sin(gamma);
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: b * Math.cos(alpha), y: b * Math.sin(alpha) },
  ];
}

export const L_ROOM: Vec[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: 2 },
  { x: 0, y: 2 },
];

export const RATIONAL_POLYGONS: RationalPolygon[] = [
  {
    name: 'Square',
    vertices: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    angles: [
      [1, 2],
      [1, 2],
      [1, 2],
      [1, 2],
    ],
  },
  {
    name: 'Equilateral triangle',
    vertices: fromAngles(Math.PI / 3, Math.PI / 3),
    angles: [
      [1, 3],
      [1, 3],
      [1, 3],
    ],
  },
  {
    name: '30–60–90 triangle',
    vertices: fromAngles(Math.PI / 6, Math.PI / 2),
    angles: [
      [1, 6],
      [1, 2],
      [1, 3],
    ],
  },
  {
    name: 'L-shaped room',
    vertices: L_ROOM,
    angles: [
      [1, 2],
      [1, 2],
      [1, 2],
      [3, 2],
      [1, 2],
      [1, 2],
    ],
  },
  {
    name: 'Golden triangle',
    vertices: fromAngles((2 * Math.PI) / 5, (2 * Math.PI) / 5),
    angles: [
      [2, 5],
      [2, 5],
      [1, 5],
    ],
  },
  {
    name: 'Regular pentagon',
    vertices: regular(5),
    angles: [
      [3, 5],
      [3, 5],
      [3, 5],
      [3, 5],
      [3, 5],
    ],
  },
  {
    name: 'Heptagonal triangle',
    vertices: fromAngles(Math.PI / 7, (2 * Math.PI) / 7),
    angles: [
      [1, 7],
      [2, 7],
      [4, 7],
    ],
  },
];
