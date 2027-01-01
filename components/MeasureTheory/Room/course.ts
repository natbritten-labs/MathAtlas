import { smooth } from '@/components/shared/room/stage';

export type Spot3 = [number, number, number];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: Spot3, b: Spot3, t: number): Spot3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** 0 before `from`, 1 after `to` */
export const pace = (x: number, from: number, to: number) => smooth((x - from) / (to - from));

/** How a piece stands: how far it has been turned by its own letter, and where its middle is */
export interface Piece { at: Spot3; part: number; alpha: number; flush: number; gold: number }

/** Where the fruits lie, for one, two and four of them */
export function homes(small: boolean): Spot3[][] {
  return small
    ? [[[0, 1, 0]], [[-0.86, 1, 0.45], [0.92, 1, -0.5]], [[-1.05, 1, 0.9], [1.0, 1, 0.35], [-0.85, 1, -2.1], [1.25, 1, -2.7]]]
    : [[[0, 1, 0]], [[-1.5, 1, 0.1], [1.5, 1, -0.15]], [[-3.55, 1, 0.1], [-1.15, 1, -0.55], [1.25, 1, 0.15], [3.6, 1, -0.5]]];
}

/** Where the four veils hang in the light, about the fruit they come from */
function hang(l: number, small: boolean): Spot3 {
  return small
    ? ([[-0.95, 0.70, 0.5], [0.60, 1.50, -0.5], [-0.50, 2.30, -0.3], [0.95, 0.15, 0.2]] as Spot3[])[l]
    : ([[-2.75, 0.62, 0.35], [-0.95, 0.95, -0.5], [1.0, 0.72, 0.25], [2.8, 1.02, -0.45]] as Spot3[])[l];
}

/**
 * One fruit becoming two, for s from 0 to 1. Every number here moves a whole piece. Pieces a and b also make
 * one turn, each by its own letter, back.
 */
export function parting(l: number, s: number, from: Spot3, to: Spot3, small: boolean, spread: number): Piece {
  const h = hang(l, small);
  const free: Spot3 = [from[0] + h[0] * spread, from[1] + h[1], from[2] + h[2]];
  // The two pieces of a pair come down to the ledge one above the other, and meet there
  const mate = l & 1;
  const near: Spot3 = [to[0] + (mate ? 0.72 : -0.16) * (small ? 0.6 : 1), to[1] + (mate ? 0.74 : 0.26), to[2] + (mate ? -0.1 : 0.12)];
  const over = mix3(free, near, pace(s, 0.50, 0.84));
  const at = mix3(mix3(from, over, pace(s, 0.10, 0.44)), to, pace(s, 0.80, 0.97));
  return {
    at, part: mate ? 0 : pace(s, 0.46, 0.74), flush: 0,
    alpha: pace(s, 0.02, 0.10) * (1 - pace(s, 0.985, 1)),
    gold: 1 - pace(s, 0.05, 0.20) * (1 - pace(s, 0.86, 0.98)),
  };
}
/** How solid the old fruit still is, and how solid a new one already is */
export const leaving = (s: number) => 1 - pace(s, 0.05, 0.17);
export const arriving = (s: number) => pace(s, 0.825, 0.99);

/** The lowest point of a part of a ball cut where q·f = d, when its middle is at height 0 */
export function lowest(fy: number, d: number): number {
  return -fy < d ? -1 : d * fy - Math.sqrt(1 - d * d) * Math.sqrt(1 - fy * fy);
}
