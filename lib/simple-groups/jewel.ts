/**
 * The jewel in the Simple Groups room: the sixty turns of `icosahedral.ts` as
 * quaternions, the nearest of them to any way of holding it, and the sums
 * that show why the group cannot be split.
 */
import { CUBES, DODECA_VERTICES, ROTATIONS, ROTATION_CLASSES, analyseUnion, composeRotations, type RotationKind } from './icosahedral';

/** x, y, z, w */
export type Quat = readonly [number, number, number, number];

/** The sixty turns as unit quaternions, in the order of ROTATIONS. A turn and its negative are the same turn. */
export const TURNS: readonly Quat[] = ROTATIONS.map(({ axis, angle }) => {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
});

/** Which of the sixty is closest to q, and the angle in radians still to go */
export function nearestTurn(q: Quat): { turn: number; angle: number } {
  let turn = 0, best = -1;
  TURNS.forEach((t, i) => {
    const d = Math.abs(t[0] * q[0] + t[1] * q[1] + t[2] * q[2] + t[3] * q[3]);
    if (d > best) { best = d; turn = i; }
  });
  return { turn, angle: 2 * Math.acos(Math.min(1, best)) };
}

/** The one turn that carries position a to position b: undo a, then do b */
export function turnBetween(a: number, b: number): number {
  for (let h = 0; h < ROTATIONS.length; h++) if (composeRotations(h, a) === b) return h;
  throw new Error('The sixty turns are a group, so one of them leads from a to b');
}

/** Three perpendicular directions along the edges of cube k, right-handed, as the columns of a matrix */
export function cubeAxes(k: number): number[][] {
  const corner = DODECA_VERTICES[CUBES[k][0]];
  // Cubes here have edge 2, and the three nearest corners are the ends of the edges
  const axes = CUBES[k].map((i) => DODECA_VERTICES[i].map((v, j) => (v - corner[j]) / 2))
    .filter((d) => Math.abs(Math.hypot(...d) - 1) < 1e-6);
  const [a, b, c] = axes;
  const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  return det > 0 ? [a, b, c] : [a, c, b];
}

/** The cycles of a shuffle, without the cubes that stay */
export function cycles(shuffle: readonly number[]): number[][] {
  const seen = new Set<number>(), out: number[][] = [];
  shuffle.forEach((_, i) => {
    const cycle: number[] = [];
    for (let j = i; !seen.has(j); j = shuffle[j]) { seen.add(j); cycle.push(j); }
    if (cycle.length > 1) out.push(cycle);
  });
  return out;
}

/** The fewest swaps that make a shuffle */
export const swaps = (shuffle: readonly number[]) => cycles(shuffle).reduce((n, c) => n + c.length - 1, 0);

/** The turns of one kind, those whose axis lies most nearly along `towards` first */
export function turnsFacing(kind: RotationKind, towards: readonly number[]): number[] {
  const facing = (i: number) => Math.abs(ROTATIONS[i].axis.reduce((sum, v, j) => sum + v * towards[j], 0));
  return [...ROTATION_CLASSES.find((c) => c.kind === kind)!.members].sort((a, b) => facing(b) - facing(a));
}

/** A half-turn, a third and a fifth that together bring every cube home, with axes as nearly along `towards` as can be */
export function thereAndBack(towards: readonly number[]): [number, number, number] {
  const order = (kind: RotationKind) => turnsFacing(kind, towards);
  const [halves, thirds, fifths] = [order('edge'), order('vertex'), order('face72')];
  let best: [number, number, number] = [0, 0, 0], least = Infinity;
  halves.forEach((h, i) => thirds.forEach((t, j) => {
    const f = turnBetween(composeRotations(t, h), 0), k = fifths.indexOf(f);
    if (k >= 0 && i + j + k < least) { least = i + j + k; best = [h, t, f]; }
  }));
  return best;
}

export interface Part { families: number[]; size: number; left: number; closed: boolean }
/** What a choice of whole families comes to, and what is left over when 60 is divided by it */
export function part(families: readonly number[]): Part {
  const { size, closed } = analyseUnion(families);
  return { families: [...families], size, left: size ? ROTATIONS.length % size : 0, closed };
}

/** Every total that the turn that does nothing can make with other families, smallest first, each shown once */
export function attempts(): Part[] {
  const found = new Map<number, Part>();
  for (let mask = 1; mask < 2 ** ROTATION_CLASSES.length; mask += 2) {
    const p = part(ROTATION_CLASSES.flatMap((_, i) => (mask & (1 << i) ? [i] : [])));
    if (!found.has(p.size)) found.set(p.size, p);
  }
  return [...found.values()].sort((a, b) => a.size - b.size);
}
