import { smooth } from '@/components/shared/room/stage';
import type { Gauss } from '@/lib/number-systems/bases';
import { leafPlace, placeWorth, rowOf, RULES, type SheetBase } from '@/lib/number-systems/leaf';
import { TIMES } from './words';

/** Leaves on their way down: all numbers from `low` up to `high`, or one ring of whole dragons */
export interface Flight { low: number; high: number; ring: number; from: Gauss; rise: number; sway: number; done: number }
const pace = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** When each of the first eight leaves begins to fall */
const FIRST = [0.9, 2.1, 3.3, 4.4, 7.4, 8.1, 8.8, 9.5];
const FALL = 1.35;
/** How long each doubling takes, from the fourth digit on. The last ones are large and slow. */
const DOUBLINGS = [1.45, 1.15, 0.95, 0.85, 0.75, 0.7];
const GRAND = [0.8, 0.95, 1.15, 1.45, 1.8];

/** One copy of the shape: it lifts off from the shape before it, and comes down beside it */
export function copyFlight(base: SheetBase, count: number, done: number, cell: number, most: number): Flight {
  const { digits } = RULES[base];
  let k = 0;
  while (digits ** (k + 1) <= count) k++;
  const [x, y] = placeWorth(base, k);
  const size = digits ** k;
  return { low: count, high: count + size, ring: -1, from: [0 - x, 0 - y], rise: Math.min(most, 0.55 * Math.sqrt(size) * cell + cell), sway: 0, done };
}
export const leafFlight = (n: number, done: number, cell: number): Flight => ({ low: n, high: n + 1, ring: -1, from: [0.25, 0.7], rise: 1.5 * cell, sway: 1, done });

interface Shown { count: number; flight: Flight | null; digits: number; rings: number; dark: number }
/** What the opening shows at a time, with everything depending on the time alone */
export function film(t: number, home: number, cell: number, most: number): Shown {
  const T = TIMES;
  const shown: Shown = { count: 0, flight: null, digits: 2, rings: 0, dark: 0 };
  if (t < T.copy) {
    FIRST.forEach((at, n) => {
      const done = (t - at) / FALL;
      if (done >= 1) shown.count = n + 1;
      else if (done > 0 && !shown.flight) shown.flight = leafFlight(n, done, cell);
    });
    shown.digits = 2 + 1.7 * pace(t, T.place - 0.6, T.place + 3);
    return shown;
  }
  // The shape so far has three digits. Each doubling adds one.
  let at = T.copy;
  let k = 3;
  shown.count = 8;
  for (; k < home; k++) {
    if (k === 9) at = T.grand;
    const long = k < 9 ? DOUBLINGS[k - 3] : GRAND[Math.min(k - 9, GRAND.length - 1)] * (home > 14 ? 0.84 : 1);
    const done = (t - at) / long;
    if (done < 1) { shown.flight = done > 0 ? copyFlight('dragon', 2 ** k, done, cell, most) : null; break; }
    shown.count = 2 ** (k + 1);
    at += long;
  }
  const done = shown.flight ? shown.flight.done : 0;
  // The eye draws back a little ahead of the leaves
  shown.digits = Math.min(home, Math.max(3.7, k + 0.35 + smooth(done * 1.25)));
  for (let r = 0; r < 4; r++) {
    const go = (t - T.round - 0.3 - r * 1.05) / 1.35;
    if (go >= 1) shown.rings = r + 1;
    else if (go > 0 && !shown.flight) shown.flight = { low: 0, high: 0, ring: r, from: [0, 0], rise: most * 0.8, sway: 0, done: go };
  }
  shown.dark = pace(t, T.over - 2.2, T.over + 0.6);
  return shown;
}

export interface Arrow { from: Gauss; to: Gauss; ink: number }
/** The arrows of a row of digits, longest first, joined end to end */
export function pathOf(base: SheetBase, n: number): Arrow[] {
  const row = rowOf(base, n);
  const path: Arrow[] = [];
  let at: Gauss = [0, 0];
  for (let k = row.length - 1; k >= 0; k--) for (let d = 0; d < row[k]; d++) {
    const [x, y] = placeWorth(base, k);
    const to: Gauss = [at[0] + x, at[1] + y];
    path.push({ from: at, to, ink: 1 });
    at = to;
  }
  return path;
}

/** The number that the opening follows, 1101 */
export const EXAMPLE = 0b1101;
/** The first four places as arrows, and then those that 1101 uses, carried to where the last one ended */
export function lesson(t: number): { arrows: Arrow[]; names: { at: Gauss; seen: number }[]; ring: number } {
  const T = TIMES;
  const row = rowOf('dragon', EXAMPLE);
  const gone = 1 - pace(t, T.copy - 0.9, T.copy - 0.1);
  let to: Gauss = [0, 0];
  const arrows: Arrow[] = [], names: { at: Gauss; seen: number }[] = [];
  for (let k = 3; k >= 0; k--) {
    const w = placeWorth('dragon', k);
    const move = row[k] ? pace(t, T.rule + 2.3 + (3 - k) * 0.55, T.rule + 3.5 + (3 - k) * 0.55) : 0;
    const from: Gauss = [to[0] * move, to[1] * move];
    const seen = pace(t, T.place + 3.0 + k * 0.85, T.place + 3.9 + k * 0.85) * (row[k] ? 1 : 1 - pace(t, T.rule + 1.2, T.rule + 2.1)) * gone;
    arrows.push({ from, to: [from[0] + w[0], from[1] + w[1]], ink: gone < 1 && seen < 0.5 ? 0 : seen });
    const size = Math.hypot(...w);
    names[k] = { at: [from[0] + w[0] * (1 + 0.36 / size), from[1] + w[1] * (1 + 0.36 / size)], seen: seen * (1 - pace(t, T.rule + 1.9, T.rule + 2.6)) };
    if (row[k]) to = [to[0] + w[0], to[1] + w[1]];
  }
  return { arrows, names, ring: pace(t, T.rule + 4.6, T.rule + 5.4) * gone };
}
export const EXAMPLE_PLACE = leafPlace('dragon', EXAMPLE);
