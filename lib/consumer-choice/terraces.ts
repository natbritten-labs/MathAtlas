/**
 * The hill of terraces that opens the module. A place on the hill is a basket
 * of two goods, and the height of the ground ranks it. The second good is
 * measured in "strides" along the ground (two for a book, one for a cup of
 * tea or a portion of milk), chosen so that all three tastes weigh the goods
 * equally. Then each taste is one value of a single family with constant
 * elasticity of substitution, and the hill can turn from one taste to another
 * with every landscape on the way belonging to a possible buyer.
 */

import { bestBundle } from './choice';
import type { Preference } from './utility';

export type Taste = 'books' | 'tea' | 'milk';

export interface TasteInfo {
  /** tastes as the module's lessons write them, in cups and in units of the other good */
  pref: Preference;
  /** price of the other good at the start */
  py: number;
  /** strides along the ground for one unit of the other good */
  stride: number;
  /** −1 for perfect complements, 0 for Cobb-Douglas, 1 for perfect substitutes */
  bend: number;
}

export const TASTES: Record<Taste, TasteInfo> = {
  books: { pref: { kind: 'cobb-douglas', a: 0.5 }, py: 6, stride: 2, bend: 0 },
  tea: { pref: { kind: 'substitutes', a: 1, b: 1 }, py: 4, stride: 1, bend: 1 },
  milk: { pref: { kind: 'complements', a: 1, b: 1 }, py: 3, stride: 1, bend: -1 },
};

/** Beyond this the bend is as good as straight, or as good as a corner */
export const SHARP = 0.985;

/** The exponent ρ of U = (½x^ρ + ½z^ρ)^(1/ρ) for a bend */
function rhoOf(bend: number): number {
  if (bend >= SHARP) return 1;
  return bend > 0 ? bend : bend / (1 + bend);
}

/**
 * How much the buyer likes x cups and z strides of the other good. It is an
 * increasing transformation of the module's utility, scaled so that equal
 * amounts x = z have level x.
 */
export function levelAt(bend: number, x: number, z: number): number {
  const small = Math.max(0, Math.min(x, z));
  const large = Math.max(x, z);
  if (bend <= -SHARP) return small;
  const rho = rhoOf(bend);
  if (small === 0 && rho <= 0) return 0;
  if (Math.abs(rho) < 1e-3) return Math.sqrt(small * large);
  // Written from the larger or smaller amount, so that no power overflows
  const power = Math.pow(0.5 * (1 + Math.pow(small / large, Math.abs(rho))), 1 / rho);
  return rho < 0 ? small * power : large * power;
}

/** The place on a level's curve where the cups exceed the strides by `across`, or null if the curve has left the quarter of real baskets */
export function placeOnLevel(bend: number, level: number, across: number): [number, number] | null {
  const from = Math.max(0, across);
  if (levelAt(bend, from, from - across) > level) return null;
  let lo = from;
  let hi = from + level + 1;
  for (let i = 0; i < 56; i++) {
    const mid = (lo + hi) / 2;
    if (levelAt(bend, mid, mid - across) < level) lo = mid;
    else hi = mid;
  }
  const x = (lo + hi) / 2;
  return [x, x - across];
}

export interface Purse {
  income: number;
  /** price of a cup of coffee */
  px: number;
  /** price of one stride of the other good */
  pz: number;
}

/** The best basket the purse can buy, as a place on the ground with its level. Solved by the module's own `bestBundle`. */
export function bestPlace(bend: number, purse: Purse): { x: number; z: number; level: number } {
  const pref: Preference = bend >= SHARP ? { kind: 'substitutes', a: 1, b: 1 }
    : bend <= -SHARP ? { kind: 'complements', a: 1, b: 1 }
      : { kind: 'ces', a: 0.5, sigma: 1 / (1 - rhoOf(bend)) };
  const { x, y: z } = bestBundle(pref, { px: purse.px, py: purse.pz, income: purse.income });
  return { x, z, level: levelAt(bend, x, z) };
}

/** Levels from one edge to the next, on average */
export const STEP = 1.55;
/** Edge 0, which the best level at the starting prices lies on */
export const ANCHOR = 10;
/** No two terraces of a real hill are equally broad. Which levels get an edge is free to choose, so these are uneven. */
export const SWAY = 0.22;
export const SWING = 2.1;
/** The level of ordinary edge number k */
const edge = (k: number) => ANCHOR + STEP * (k + SWAY * Math.sin(SWING * k));
/** The number of the last ordinary edge at or below a level */
export function edgeBelow(level: number): number {
  let k = Math.floor((level - ANCHOR) / STEP) + 1;
  while (edge(k) > level + 1e-9) k--;
  return k;
}
/** The best terrace is as broad as the one that starts at edge 0 */
export const BROAD = edge(1) - ANCHOR;

export interface Terrace {
  /** level of the terrace's own edge, the low side */
  from: number;
  /** level where the next terrace begins */
  to: number;
}

/**
 * The terrace that a level lies on. The edges of ordinary terraces stay
 * where they are. The best terrace is laid among them so that its edge is
 * exactly the best level, and any edge that falls inside it is taken away.
 * So the budget line, which reaches the best level and no higher, always
 * touches the edge of a terrace.
 */
export function terraceAt(level: number, best: number): Terrace {
  const top = best + BROAD;
  if (level >= best && level < top) return { from: best, to: top };
  const k = edgeBelow(level);
  const from = Math.max(0, edge(k));
  const to = edge(k + 1);
  return level < best ? { from, to: Math.min(to, best) } : { from: Math.max(from, top), to };
}

/** Every terrace from the foot of the hill up to `highest`, lowest first */
export function terraces(best: number, highest: number): Terrace[] {
  const all: Terrace[] = [];
  for (let level = 0; level < highest - 1e-6;) {
    const t = terraceAt(level + 1e-7, best);
    all.push({ from: level, to: t.to });
    level = t.to;
  }
  return all;
}
