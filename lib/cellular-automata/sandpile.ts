import { mulberry } from './random';

/** A table of sand: grains on each square. Sand pushed over the edge is lost. */
export interface Pile {
  width: number;
  height: number;
  grains: Int32Array;
}
export interface Avalanche {
  /** How often a square toppled, counting repeats. */
  topplings: number;
  /** How many squares toppled at least once. */
  area: number;
  /** Rounds, when all the squares that are too high topple together. */
  rounds: number;
  /** Grains lost over the edge. */
  lost: number;
}

export const newPile = (width: number, height: number, fill = 0): Pile => ({ width, height, grains: new Int32Array(width * height).fill(fill) });
export const copyPile = (p: Pile): Pile => ({ ...p, grains: p.grains.slice() });
export const grainsIn = (p: Pile): number => p.grains.reduce((a, b) => a + b, 0);
export const isStable = (p: Pile): boolean => p.grains.every((g) => g < 4);
export const samePile = (a: Pile, b: Pile): boolean => a.width === b.width && a.height === b.height && a.grains.every((g, i) => g === b.grains[i]);
export const fourOrMore = (p: Pile): number[] => {
  const out: number[] = [];
  p.grains.forEach((g, i) => g >= 4 && out.push(i));
  return out;
};

/** Topples the listed squares once each (they must hold at least four), and says which squares are too high afterwards. */
export function toppleOnce(p: Pile, list: readonly number[], counts?: Uint32Array): { next: number[]; lost: number } {
  const { width: w, height: h, grains: g } = p;
  let lost = 0;
  for (const i of list) g[i] -= 4;
  const touched: number[] = [];
  for (const i of list) {
    if (counts) counts[i]++;
    const x = i % w;
    if (x) touched.push(i - 1);
    else lost++;
    if (x < w - 1) touched.push(i + 1);
    else lost++;
    if (i >= w) touched.push(i - w);
    else lost++;
    if (i < w * (h - 1)) touched.push(i + w);
    else lost++;
  }
  for (const i of touched) g[i]++;
  const next = [...new Set([...touched, ...list])].filter((i) => g[i] >= 4);
  return { next, lost };
}

/** Topples until every square holds three or fewer, all high squares at once in rounds. */
export function settle(p: Pile, start: readonly number[] = fourOrMore(p), counts: Uint32Array = new Uint32Array(p.grains.length)): Avalanche {
  let list = [...start].filter((i) => p.grains[i] >= 4);
  let [topplings, rounds, lost] = [0, 0, 0];
  while (list.length) {
    topplings += list.length;
    rounds++;
    const out = toppleOnce(p, list, counts);
    lost += out.lost;
    list = out.next;
  }
  let area = 0;
  for (const c of counts) if (c) area++;
  return { topplings, area, rounds, lost };
}

/** Topples to the end as fast as it can, many grains at a time. The final pile is the same (Dhar 1990). */
export function settleFast(p: Pile, counts?: Float64Array): void {
  while (sweep(p, counts));
}
/** One pass over the table in reading order, toppling each square as often as it can. Returns the number of topplings. */
export function sweep(p: Pile, counts?: Float64Array): number {
  const { width: w, height: h, grains: g } = p;
  let total = 0;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const k = g[i] >> 2;
      if (!k) continue;
      total += k;
      g[i] &= 3;
      if (counts) counts[i] += k;
      if (x) g[i - 1] += k;
      if (x < w - 1) g[i + 1] += k;
      if (y) g[i - w] += k;
      if (y < h - 1) g[i + w] += k;
    }
  }
  return total;
}

/** Topples one square at a time in a random order, to show that the order makes no difference. Returns the counts. */
export function settleShuffled(p: Pile, seed: number, limit = 5_000_000): { counts: Uint32Array; topplings: number; done: boolean } {
  const random = mulberry(seed);
  const counts = new Uint32Array(p.grains.length);
  const list = fourOrMore(p);
  let topplings = 0;
  while (list.length && topplings < limit) {
    const at = Math.floor(random() * list.length);
    const i = list[at];
    const { next } = toppleOnce(p, [i], counts);
    topplings++;
    list[at] = list[list.length - 1];
    list.pop();
    for (const j of next) if (!list.includes(j)) list.push(j);
  }
  return { counts, topplings, done: !list.length };
}

export function addPiles(a: Pile, b: Pile): Pile {
  const sum = copyPile(a);
  b.grains.forEach((g, i) => (sum.grains[i] += g));
  settleFast(sum);
  return sum;
}
/** The pile E that changes nothing when added to a pile sand can keep coming back to (Creutz 1991): (6 − (6)°)°. */
export function identityPile(width: number, height: number): Pile {
  const p = newPile(width, height, 6);
  settleFast(p);
  p.grains.forEach((g, i) => (p.grains[i] = 6 - g));
  settleFast(p);
  return p;
}
/**
 * Dhar's burning test: is this a pile that dropping sand for ever keeps coming back to? Tip one grain over each edge.
 * That is so exactly when every square then topples once.
 */
export function isRecurrent(p: Pile): boolean {
  if (!isStable(p)) return false;
  const q = copyPile(p);
  const { width: w, height: h } = q;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) q.grains[y * w + x] += (x ? 0 : 1) + (x < w - 1 ? 0 : 1) + (y ? 0 : 1) + (y < h - 1 ? 0 : 1);
  const counts = new Uint32Array(w * h);
  settle(q, fourOrMore(q), counts);
  return counts.every((c) => c === 1);
}
/** How many such piles there are, as log₁₀: the determinant of the toppling matrix, from its known eigenvalues. */
export function logRecurrent(width: number, height: number): number {
  let s = 0;
  for (let a = 1; a <= width; a++) for (let b = 1; b <= height; b++) s += Math.log10(4 - 2 * Math.cos((Math.PI * a) / (width + 1)) - 2 * Math.cos((Math.PI * b) / (height + 1)));
  return s;
}

/** Drops grains at random squares and records each avalanche. */
export function avalanches(p: Pile, drops: number, random: () => number): Avalanche[] {
  const out: Avalanche[] = [];
  const counts = new Uint32Array(p.grains.length);
  for (let k = 0; k < drops; k++) {
    const i = Math.floor(random() * p.grains.length);
    p.grains[i]++;
    if (p.grains[i] < 4) out.push({ topplings: 0, area: 0, rounds: 0, lost: 0 });
    else {
      counts.fill(0);
      out.push(settle(p, [i], counts));
    }
  }
  return out;
}
/** Counts in bins that double in width, divided by the width: [size, how often per drop and per unit of size]. */
export function doublingBins(sizes: readonly number[], drops: number): [number, number, number][] {
  const bins: number[] = [];
  for (const s of sizes) if (s > 0) {
    const b = Math.floor(Math.log2(s) + 1e-9);
    bins[b] = (bins[b] ?? 0) + 1;
  }
  return [...bins].flatMap((n, b): [number, number, number][] => (n ? [[2 ** b * Math.SQRT2, n / 2 ** b / drops, n]] : []));
}
