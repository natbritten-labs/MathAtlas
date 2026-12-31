/**
 * The coral that opens the module: the paths of 1, 2, 3, … down to 1, drawn from 1 outwards.
 *
 * Exact: every node is a number, the node it grows from is the next number under C (halve, or triple
 * and add one, each counted as one step), and so two paths share a stem from the number where they
 * meet. Each step bends the branch: to the left if the number was halved, to the right if it was
 * tripled. How many paths use a stem is a plain count.
 *
 * Drawn to please: how far each step bends, how long it is, and how near or far the branch leans.
 * Edmund Harriss drew the first picture of this kind, "Collatz seaweed", in 2016.
 */

import { ONE, orbit } from './core';
import { branches, treeLevels } from './tree';

/** Below this, no value on any path passes 27,114,424, so Numbers are exact with room to spare */
const MOST = 10_000;

/** Node 0 is the number 1, and every node comes after the one it grows from */
export interface Reef {
  /** How many numbers it was grown from */
  limit: number;
  values: Float64Array;
  /** The node of the next number on the way to 1; −1 at 1 itself */
  parent: Int32Array;
  /** Steps down to 1 */
  steps: Uint16Array;
  /** Where each number is */
  index: Map<number, number>;
}

/** All the numbers met on the way to 1 from 1, 2, …, limit */
export function growReef(limit: number): Reef {
  if (!Number.isInteger(limit) || limit < 1 || limit > MOST) throw new RangeError(`growReef needs a limit from 1 to ${MOST}`);
  const index = new Map([[1, 0]]);
  const [values, parent, steps] = [[1], [-1], [0]];
  for (let n = 2; n <= limit; n++) {
    const fresh: number[] = [];
    let x = n;
    while (!index.has(x)) { fresh.push(x); x = x % 2 === 0 ? x / 2 : 3 * x + 1; }
    let from = index.get(x)!;
    for (const v of fresh.reverse()) {
      index.set(v, values.length);
      parent.push(from);
      steps.push(steps[from] + 1);
      from = values.length;
      values.push(v);
    }
  }
  return { limit, values: Float64Array.from(values), parent: Int32Array.from(parent), steps: Uint16Array.from(steps), index };
}

/** All the numbers that come down to 1 in `most` steps or fewer */
export function nearReef(most: number): Reef {
  if (!Number.isInteger(most) || most < 1 || most > 40) throw new RangeError('nearReef needs from 1 to 40 steps');
  const levels = treeLevels(most).levels;
  const values = levels.flat();
  const index = new Map(values.map((v, i) => [v, i]));
  return {
    limit: values.length, values: Float64Array.from(values), index,
    parent: Int32Array.from(values, (v) => (v === 1 ? -1 : index.get(v % 2 === 0 ? v / 2 : 3 * v + 1)!)),
    steps: Uint16Array.from(levels.flatMap((level, k) => level.map(() => k))),
  };
}

/** The nodes from node `i` down to 1, both included */
export function wayDown(reef: Reef, i: number): number[] {
  const way = [i];
  while (reef.parent[i] >= 0) way.push((i = reef.parent[i]));
  return way;
}

/** For every node, how many of the numbers 1 to `upTo` pass through it (starting there counts) */
export function sharing(reef: Reef, upTo = reef.limit): Uint32Array {
  const count = new Uint32Array(reef.values.length);
  for (let n = 1; n <= upTo; n++) count[reef.index.get(n)!]++;
  return gather(reef, count);
}

/** The same when every number of the reef starts a path of its own */
export const sharingOfAll = (reef: Reef): Uint32Array => gather(reef, new Uint32Array(reef.values.length).fill(1));

function gather(reef: Reef, count: Uint32Array): Uint32Array {
  // Children come later than their parents, so one pass from the end collects everything
  for (let i = count.length - 1; i > 0; i--) count[reef.parent[i]] += count[i];
  return count;
}

export interface Plot {
  /** Length of the first step, how much shorter each next one is, and the shortest */
  first: number; shrink: number; least: number;
  /** Usual bend at a halving and at a tripling, in radians */
  halving: number; tripling: number;
  /** How eagerly a branch bends towards the open water it was given */
  eager: number;
  /** Lean of the foot, and how far either side of it the branches may spread */
  lean: number; span: number; most: number;
  /** How much of the space at a fork goes by the number of paths: 0 shares it equally */
  fair: number;
  /** Stretch across */
  wide: number;
  /** How far branches wander nearer and further */
  deep: number;
}

/** What a branch carries as it grows */
interface Growing { x: number; y: number; z: number; heading: number; low: number; high: number; tilt: number; steps: number }

export interface Form {
  /** x, y, z of every node, with 1 at the origin and up as up */
  at: Float32Array;
  /** Which way each step heads seen from the front, in radians to the left of straight up */
  heading: Float32Array;
  states: Growing[];
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * One step outwards to a number that is `odd` or even. The side it bends to is the parity and nothing
 * else; only the size of the bend is adjusted, so that branches make for their own piece of open water.
 */
function step(q: Growing, odd: boolean, whim: number, plot: Plot, long: number): Growing {
  const half = Math.min(1.2, ((q.high - q.low) / 2) * 1.17);
  const middle = clamp(((q.low + q.high) / 2) * (q.steps > 8 ? 0.97 : 1), -plot.most, plot.most);
  const side = odd ? -1 : 1;
  const usual = odd ? plot.tripling : plot.halving;
  const bend = usual * clamp((1 + plot.eager * (middle - q.heading) * side) * (1 + 0.5 * Math.sin(whim * 1.7 + q.steps)), 0.12, 3.2);
  const heading = q.heading + side * bend;
  const tilt = q.tilt * 0.95 + plot.deep * (odd ? 2 : -1) * (1 + 0.6 * Math.sin(whim * 2.3)) - 0.03 * q.z;
  const flat = Math.cos(tilt * 0.9) * long;
  return {
    x: q.x - plot.wide * Math.sin(heading) * flat, y: q.y + Math.cos(heading) * flat, z: q.z + Math.sin(tilt * 0.9) * long,
    heading, low: middle - half, high: middle + half, tilt, steps: q.steps + 1,
  };
}

const PRIME = 9973;

/** Where every number of the reef belongs. `shared` says which side of a fork needs more room. */
export function shapeReef(reef: Reef, shared: Uint32Array, plot: Plot): Form {
  const n = reef.values.length;
  const at = new Float32Array(3 * n);
  const heading = new Float32Array(n);
  const states: Growing[] = [{ x: 0, y: 0, z: 0, heading: plot.lean, low: plot.lean - plot.span, high: plot.lean + plot.span, tilt: 0, steps: 0 }];
  heading[0] = plot.lean;
  for (let i = 1; i < n; i++) {
    const v = reef.values[i];
    const odd = v % 2 === 1;
    const p = reef.parent[i];
    const m = reef.values[p];
    const q = { ...states[p] };
    const other = branches(m) ? reef.index.get(odd ? 2 * m : (m - 1) / 3) : undefined;
    if (other !== undefined) {
      // The even branch bends left, so the left part of the space is its share
      const [mine, its] = [shared[i] ** plot.fair, shared[other] ** plot.fair];
      const wide = ((q.high - q.low) * mine) / (mine + its);
      if (odd) q.high = q.low + wide;
      else q.low = q.high - wide;
    }
    const s = step(q, odd, v, plot, Math.max(plot.least, plot.first * plot.shrink ** q.steps));
    states.push(s);
    at.set([s.x, s.y, s.z], 3 * i);
    heading[i] = s.heading;
  }
  return { at, heading, states };
}

/** The path of any number, and the first place where it meets the reef */
export interface Guest {
  n: bigint;
  steps: number;
  halvings: number;
  triplings: number;
  peak: bigint;
  /** The numbers before it meets the reef, starting with n itself */
  own: bigint[];
  /** The node where it joins */
  joins: number;
}

/** Follow n in whole-number arithmetic of any size until it meets a number already in the reef */
export function follow(reef: Reef, n: bigint): Guest {
  const { values, steps, peak, oddSteps, reachedOne } = orbit(n);
  if (!reachedOne) throw new RangeError('No path to 1 was found');
  const known = (v: bigint) => (v <= BigInt(Number.MAX_SAFE_INTEGER) ? reef.index.get(Number(v)) : undefined);
  const meet = values.findIndex((v) => known(v) !== undefined);
  return { n, steps, halvings: steps - oddSteps, triplings: oddSteps, peak, own: values.slice(0, meet), joins: known(values[meet])! };
}

/** Places for a guest's own numbers, in the order of `own`, growing from the reef by the same rule */
export function shapeGuest(form: Form, guest: Guest, plot: Plot): Float32Array {
  const at = new Float32Array(3 * guest.own.length);
  let s = form.states[guest.joins];
  // A new shoot looks for open water of its own
  s = { ...s, low: s.heading - 0.5, high: s.heading + 0.5 };
  const long = Math.max(plot.least, plot.first * plot.shrink ** s.steps);
  for (let i = guest.own.length - 1, j = 0; i >= 0; i--, j++) {
    const v = guest.own[i];
    s = step(s, (v & ONE) === ONE, Number(v % BigInt(PRIME)), plot, long * 0.985 ** j);
    at.set([s.x, s.y, s.z], 3 * i);
  }
  return at;
}
