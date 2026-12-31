import { GAPS, MAZE_RADIUS, type Hedge } from '@/lib/algorithms/garden-maze';
import { seededRng } from '@/lib/algorithms/core/random';
import { HEDGE } from './shaders';

/** Something clipped: a hedge along part of a circle or a straight line. A ball or a tree is a very short line. */
export interface Bush {
  /** Middle and half size of the box that holds everything within reach of it */
  box: [number, number, number, number];
  shape: [number, number, number, number];
  centre: [number, number, number, number];
  height: number;
  round: number;
  shade: number;
}

/** How far round a bush its distance is drawn */
const REACH = 1.2;

function arc(x: number, z: number, radius: number, from: number, to: number, half: number, height: number, round: number, shade: number): Bush {
  const [middle, open] = [(from + to) / 2, (to - from) / 2];
  // Enough points along it to find its box; the reach covers what bulges between them
  const at = Array.from({ length: 33 }, (_, i) => from + ((to - from) * i) / 32);
  const [xs, zs] = [at.map((a) => x + radius * Math.cos(a)), at.map((a) => z + radius * Math.sin(a))];
  return { ...around(xs, zs, half), shape: [radius, middle, open, 0], centre: [x, z, 0, half], height, round, shade };
}

function line(x0: number, z0: number, x1: number, z1: number, half: number, height: number, round: number, shade: number): Bush {
  return { ...around([x0, x1], [z0, z1], half), shape: [x0, z0, x1 + 1e-3, z1], centre: [0, 0, 1, half], height, round, shade };
}

function around(xs: number[], zs: number[], half: number): Pick<Bush, 'box'> {
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const more = half + REACH;
  return { box: [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + more, (z1 - z0) / 2 + more] };
}

const THICK = 0.19;

function hedge(h: Hedge, shade: number): Bush {
  if (h.kind === 'arc') return arc(0, 0, h.radius, h.from, h.to, THICK, HEDGE, 0.07, shade);
  const [c, s] = [Math.cos(h.angle), Math.sin(h.angle)];
  return line(h.from * c, h.from * s, h.to * c, h.to * s, THICK, HEDGE, 0.07, shade);
}

/** The hedges that can stand in the maze, in the order of GAPS, and everything round it */
export function plant(): { maze: Bush[]; rest: Bush[] } {
  const rng = seededRng(7);
  const maze = GAPS.map((g) => hedge(g.hedge, rng()));
  const TURN = 2 * Math.PI;
  const rest: Bush[] = [arc(0, 0, MAZE_RADIUS, 0, TURN, 0.26, HEDGE + 0.14, 0.09, 0.5)];
  // Eight beds outside, each with a scroll of low box, and clipped balls at the corners
  const inner = MAZE_RADIUS + 2.6;
  for (let k = 0; k < 8; k++) {
    const middle = ((k + 0.5) / 8) * TURN + TURN / 16;
    const wide = 0.335;
    for (const [r, trim] of [[inner, 0], [inner + 4.4, 0.03]]) rest.push(arc(0, 0, r, middle - wide + trim, middle + wide - trim, 0.12, 0.24, 0.05, 0.75));
    for (const side of [-1, 1]) {
      const a = middle + side * wide;
      const b = middle + side * (wide - 0.03);
      rest.push(line(inner * Math.cos(a), inner * Math.sin(a), (inner + 4.4) * Math.cos(b), (inner + 4.4) * Math.sin(b), 0.12, 0.24, 0.05, 0.75));
      for (const [r, turn] of [[inner, a], [inner + 4.4, b]]) rest.push(line(r * Math.cos(turn), r * Math.sin(turn), r * Math.cos(turn), r * Math.sin(turn), 0.36, 0.82, 0.34, 0.3));
    }
    for (const j of [-1, 0, 1]) {
      const a = middle + j * 0.205;
      const r = inner + 2.2;
      const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
      rest.push(arc(x, z, 1.35, 0, TURN, 0.09, 0.2, 0.05, 0.9), arc(x, z, 0.75, 0, TURN, 0.09, 0.2, 0.05, 0.6));
      rest.push(line(x, z, x, z, 0.3, 0.95, 0.29, 0.2));
    }
  }
  // Yews clipped to columns, in pairs where the eight walks begin
  for (let k = 0; k < 8; k++) {
    for (const side of [-1, 1]) {
      const a = (k / 8) * TURN + TURN / 16 + side * 0.052;
      const r = MAZE_RADIUS + 2.05;
      const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
      rest.push(line(x, z, x, z, 0.4, 2.1, 0.34, 0.1));
    }
  }
  // Trees beyond, each with room round it
  const trees: [number, number, number][] = [];
  for (let i = 0; i < 1400; i++) {
    const a = rng() * TURN;
    const r = MAZE_RADIUS + 8.7 + rng() * 6;
    const size = 0.75 + rng() * rng() * 1.3;
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    if (r - size < MAZE_RADIUS + 7.4 || trees.some(([tx, tz, other]) => Math.hypot(x - tx, z - tz) < size + other + 0.1)) continue;
    trees.push([x, z, size]);
    rest.push(line(x, z, x, z, size, 1.1 + size * 1.1, size * 0.95, rng()));
  }
  return { maze, rest };
}

