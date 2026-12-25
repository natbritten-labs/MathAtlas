/** Juggling patterns written as throws: a throw of v lands v beats later. */

const SYMBOLS = '0123456789abcdefghijklmnopqrstuvwxyz';
export const throwName = (v: number): string => SYMBOLS[v] ?? '?';

export type Reading = { ok: true; throws: number[] } | { ok: false; error: string };
export function readPattern(text: string, highest = 15): Reading {
  const t = text.toLowerCase().replace(/[\s,]/g, '');
  if (!t) return { ok: false, error: 'type some throws, such as 531' };
  if (t.length > 24) return { ok: false, error: 'use at most 24 throws' };
  const throws = [...t].map((c) => SYMBOLS.indexOf(c));
  if (throws.some((v) => v < 0)) return { ok: false, error: 'use digits, then a for 10, b for 11 and so on' };
  if (throws.some((v) => v > highest)) return { ok: false, error: `use throws up to ${throwName(highest)}, which is ${highest}` };
  return { ok: true, throws };
}

/** The beat, within one period, on which each throw lands. */
export const landings = (throws: readonly number[]): number[] => throws.map((v, i) => (((i + v) % throws.length) + throws.length) % throws.length);

/** Pairs of throws that land together, which one hand cannot catch. */
export function collisions(throws: readonly number[]): [number, number][] {
  const land = landings(throws);
  const out: [number, number][] = [];
  land.forEach((a, i) => land.forEach((b, j) => i < j && a === b && out.push([i, j])));
  return out;
}
export const isJuggleable = (throws: readonly number[]): boolean => throws.length > 0 && throws.every((v) => v >= 0) && new Set(landings(throws)).size === throws.length;

/** The number of balls of a valid pattern: the average throw. */
export const ballCount = (throws: readonly number[]): number => throws.reduce((a, b) => a + b, 0) / throws.length;

/** The number of patterns of a given length with exactly b balls: (b + 1)ⁿ − bⁿ (Buhler, Eisenbud, Graham and Wright, 1994). */
export const patternCount = (period: number, balls: number): bigint => BigInt(balls + 1) ** BigInt(period) - BigInt(balls) ** BigInt(period);

/** All patterns of the given length with exactly b balls. */
export function allPatterns(period: number, balls: number): number[][] {
  const out: number[][] = [];
  const total = period * balls;
  const grow = (t: number[], used: number, left: number) => {
    const i = t.length;
    if (i === period) {
      if (left === 0) out.push(t);
      return;
    }
    for (let v = 0; v <= left; v++) {
      const bit = 1 << ((i + v) % period);
      if (!(used & bit)) grow([...t, v], used | bit, left - v);
    }
  };
  grow([], 0, total);
  return out;
}

/** The swap that gives siteswaps their name: throws i and j trade landing places. Null if a throw would go back in time. */
export function siteSwap(throws: readonly number[], i: number, j: number): number[] | null {
  if (i === j) return null;
  const out = [...throws];
  out[i] = throws[j] + (j - i);
  out[j] = throws[i] - (j - i);
  return out[i] < 0 || out[j] < 0 ? null : out;
}

/** The path of each ball through one period: which throws belong to the same balls. */
export function orbits(throws: readonly number[]): { beats: number[]; balls: number }[] {
  const n = throws.length;
  const seen = new Set<number>();
  const out: { beats: number[]; balls: number }[] = [];
  for (let s = 0; s < n; s++) {
    if (seen.has(s)) continue;
    const beats: number[] = [];
    let sum = 0;
    for (let i = s; !seen.has(i); i = (i + throws[i]) % n) {
      seen.add(i);
      beats.push(i);
      sum += throws[i];
    }
    if (sum) out.push({ beats, balls: sum / n });
  }
  return out;
}

/* States: which of the next beats have a ball coming down, as bits. */

export const states = (balls: number, highest: number): number[] =>
  Array.from({ length: 1 << highest }, (_, m) => m).filter((m) => {
    let c = 0;
    for (let v = m; v; v &= v - 1) c++;
    return c === balls;
  });

/** The throws open in a state, and where they lead. */
export function throwsFrom(state: number, highest: number): { value: number; to: number }[] {
  const rest = state >> 1;
  if (!(state & 1)) return [{ value: 0, to: rest }];
  return Array.from({ length: highest }, (_, i) => i + 1).filter((v) => !(rest & (1 << (v - 1)))).map((value) => ({ value, to: rest | (1 << (value - 1)) }));
}

/** The state just before the first throw of a pattern. */
export function startState(throws: readonly number[]): number {
  const n = throws.length;
  let s = 0;
  const reach = Math.max(...throws, 0);
  for (let back = 1; back <= reach; back++) {
    const v = throws[(((-back % n) + n) % n)];
    if (v - back >= 0) s |= 1 << (v - back);
  }
  return s;
}

/* The physics. Time is in beats; hands take turns, the right hand on even beats. */

export interface Style {
  /** Beats that a ball rests in the hand. */
  dwell: number;
  /** Half the distance between the hands, and how far a hand scoops inwards before a throw. */
  reach: number;
  scoop: number;
}
export const STYLE: Style = { dwell: 0.8, reach: 1, scoop: 0.42 };

const throwX = (beat: number, s: Style) => (beat % 2 ? -1 : 1) * (s.reach - s.scoop);
const catchX = (beat: number, s: Style) => (beat % 2 ? -1 : 1) * (s.reach + s.scoop * 0.5);

/** Time in the air of a throw of v. A 2 is held, never thrown. */
export const airTime = (v: number, s: Style = STYLE): number => (v === 2 ? 0 : Math.max(0, v - s.dwell));
/** Peak height above the hands for gravity 1 per beat squared: t²/8. */
export const peak = (v: number, s: Style = STYLE): number => airTime(v, s) ** 2 / 8;

export interface Placed {
  ball: number;
  x: number;
  y: number;
  held: boolean;
}

/** Where every ball is at time t ≥ 0, in reach units across and gravity units up. Each ball follows a true parabola between hands. */
export function juggle(throws: readonly number[], t: number, s: Style = STYLE): Placed[] {
  const n = throws.length;
  const highest = Math.max(...throws);
  const out: Placed[] = [];
  const names = ballNames(throws);
  const v = (b: number) => throws[((b % n) + n) % n];
  // A ball thrown on beat b is in its flight or in its next hand until beat b + v(b).
  for (let b = Math.floor(t) - highest; b <= t; b++) {
    const value = v(b);
    if (!value || b + value <= t) continue;
    const ball = names(b);
    const air = airTime(value, s);
    const from = throwX(((b % 2) + 2) % 2, s);
    const side = (((b + value) % 2) + 2) % 2;
    if (t < b + air) {
      const u = (t - b) / air;
      const to = catchX(side, s);
      out.push({ ball, x: from + (to - from) * u, y: (air * air * u * (1 - u)) / 2, held: false });
    } else {
      // Carried by the hand from the catch to the next throw, dipping below the catching height.
      const u = (t - b - air) / (value - air);
      const start = value === 2 ? from : catchX(side, s);
      const end = throwX(side, s);
      out.push({ ball, x: start + (end - start) * (0.5 - 0.5 * Math.cos(Math.PI * u)), y: -0.22 * Math.sin(Math.PI * u), held: true });
    }
  }
  return out.sort((a, b) => a.ball - b.ball);
}

/** A number for the ball thrown on any beat, constant along its whole path. */
export function ballNames(throws: readonly number[]): (beat: number) => number {
  const n = throws.length;
  const highest = Math.max(...throws, 1);
  // Follow the throws forward from the state at beat 0; earlier throws take the name of the beat where they land.
  const names = new Map<number, number>();
  let next = 0;
  for (let b = 0; b < highest; b++) {
    if (!throws[b % n] || names.has(b)) continue;
    const ball = next++;
    for (let i = b; i < highest; i += throws[i % n]) names.set(i, ball);
  }
  // The pattern of names repeats after enough periods, so long runs reduce to a short table.
  const table: number[] = [];
  const period = n * orbits(throws).reduce((l, o) => lcm(l, o.balls), 1);
  const live = new Map(names);
  for (let b = 0; b < period + highest; b++) {
    const value = throws[b % n];
    table[b] = live.get(b) ?? -1;
    if (value && live.has(b)) live.set(b + value, live.get(b)!);
  }
  return (beat) => table[((beat % period) + period) % period];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Where the hand on a side is at time t: holding, or on its way back out to the next catch. */
export function handAt(throws: readonly number[], side: 0 | 1, t: number, s: Style = STYLE): [number, number] {
  const n = throws.length;
  // The throw beat of this hand at or before t.
  let b = Math.floor(t);
  if ((((b - side) % 2) + 2) % 2) b--;
  const value = throws[((b % n) + n) % n];
  const nextValue = throws[(((b + 2) % n) + n) % n];
  const out = throwX(side, s);
  const carry = b + 2 - s.dwell;
  if (nextValue === 0 && value === 0) return [out, -0.1];
  if (value === 2) {
    const u = (t - b) / 2;
    return [out, -0.22 * Math.sin(Math.PI * u)];
  }
  if (t < carry) {
    const u = (t - b) / (2 - s.dwell);
    return [out + (catchX(side, s) - out) * (0.5 - 0.5 * Math.cos(Math.PI * u)), 0.05 * Math.sin(Math.PI * u)];
  }
  const u = (t - carry) / s.dwell;
  return [catchX(side, s) + (out - catchX(side, s)) * (0.5 - 0.5 * Math.cos(Math.PI * u)), -0.22 * Math.sin(Math.PI * u)];
}

/* Juggling cards (Ehrenborg and Readdy, 1996). Card k sends the ball that comes down next to height k; card 0 leaves the hand empty. */

/** Runs a row of cards over and over: the throws it makes, and which strand is at each height before every beat of `beats`. */
export function runCards(cards: readonly number[], beats = 0): { throws: number[]; heights: number[][] } {
  const n = cards.length;
  const most = Math.max(...cards, 1);
  const total = Math.max(beats, (most + 1) * n + 1);
  const order = Array.from({ length: most }, (_, i) => i);
  const thrownAt = new Array<number>(most).fill(-1);
  const throws = new Array<number>(n).fill(0);
  const heights: number[][] = [];
  for (let t = 0; t < total; t++) {
    heights.push([...order]);
    const k = cards[t % n];
    if (!k) continue;
    const ball = order.shift()!;
    if (thrownAt[ball] >= 0 && thrownAt[ball] < n) throws[thrownAt[ball]] = t - thrownAt[ball];
    thrownAt[ball] = t;
    order.splice(k - 1, 0, ball);
  }
  return { throws, heights };
}

/** The row of cards that makes a pattern: one more than the balls that land before this one. */
export function cardsFor(throws: readonly number[]): number[] {
  const n = throws.length;
  const reach = Math.max(...throws);
  return throws.map((v, i) => {
    if (!v) return 0;
    let k = 1;
    for (let back = 1; back < reach; back++) {
      const lands = throws[(((i - back) % n) + n) % n] - back;
      if (lands > 0 && lands < v) k++;
    }
    return k;
  });
}
