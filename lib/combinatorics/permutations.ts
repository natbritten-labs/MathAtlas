import { binomial, factorial, ratio } from './exact';
import type { Rng } from './random';

/** Permutations of 0, …, n − 1 as lists: p[i] is where i goes. */
export type Perm = readonly number[];

export function cycles(p: Perm): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  p.forEach((_, start) => {
    if (seen.has(start)) return;
    const c: number[] = [];
    for (let i = start; !seen.has(i); i = p[i]) {
      seen.add(i);
      c.push(i);
    }
    out.push(c);
  });
  return out;
}

export const inverse = (p: Perm): number[] => {
  const q = new Array<number>(p.length);
  p.forEach((v, i) => (q[v] = i));
  return q;
};

export const inversions = (p: Perm): number => {
  let c = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) c++;
  return c;
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** After how many repeats everything is back: the least common multiple of the cycle lengths. */
export const order = (p: Perm): number => cycles(p).reduce((l, c) => (l * c.length) / gcd(l, c.length), 1);

/** How many permutations of n have exactly k cycles (Stirling numbers of the first kind, unsigned). */
export function withCycles(n: number, k: number): bigint {
  let row = [BigInt(1)];
  for (let m = 0; m < n; m++) {
    const next = new Array<bigint>(row.length + 1).fill(BigInt(0));
    row.forEach((v, j) => {
      next[j] += v * BigInt(m);
      next[j + 1] += v;
    });
    row = next;
  }
  return row[k] ?? BigInt(0);
}

/* Card shuffling. A deck lists its cards from the top. */

/**
 * One riffle in the model of Gilbert, Shannon and Reeds: cut at a binomial place, then drop cards
 * from the two packets with chances in proportion to their sizes. `from` says which packet each
 * card came from.
 */
export function riffle(deck: readonly number[], rng: Rng): { deck: number[]; cut: number; from: number[] } {
  let cut = 0;
  for (let i = 0; i < deck.length; i++) if (rng() < 0.5) cut++;
  let [a, b] = [0, cut];
  const out: number[] = [];
  const from: number[] = [];
  while (out.length < deck.length) {
    const [left, right] = [cut - a, deck.length - b];
    const first = rng() * (left + right) < left;
    out.push(first ? deck[a++] : deck[b++]);
    from.push(first ? 0 : 1);
  }
  return { deck: out, cut, from };
}

/** A perfect shuffle: an exact halving and an exact interleaving. An out-shuffle keeps the top card on top. */
export function perfectShuffle(deck: readonly number[], kind: 'out' | 'in'): { deck: number[]; cut: number; from: number[] } {
  const half = Math.ceil(deck.length / 2);
  const cut = kind === 'out' ? half : Math.floor(deck.length / 2);
  const out: number[] = [];
  const from: number[] = [];
  let [a, b] = [0, cut];
  for (let i = 0; i < deck.length; i++) {
    const top = kind === 'out' ? i % 2 === 0 : i % 2 === 1;
    out.push(top ? deck[a++] : deck[b++]);
    from.push(top ? 0 : 1);
  }
  return { deck: out, cut, from };
}

/** Runs of cards that are still in their old order: start at a card, find the next one below it, and so on. */
export function risingSequences(deck: readonly number[]): number[][] {
  const at = inverse(deck);
  const out: number[][] = [];
  for (let c = 0; c < deck.length; c++) {
    if (c && at[c] > at[c - 1]) out[out.length - 1].push(c);
    else out.push([c]);
  }
  return out;
}

const EULER_ROWS: bigint[][] = [[BigInt(1)]];
/** How many orders of n cards have r rising sequences, for r = 1, …, n (entry r − 1). */
export function eulerianRow(n: number): bigint[] {
  for (let m = EULER_ROWS.length; m <= n; m++) {
    const last = EULER_ROWS[m - 1];
    EULER_ROWS.push(Array.from({ length: Math.max(1, m) }, (_, k) => BigInt(k + 1) * (last[k] ?? BigInt(0)) + BigInt(m - k) * (k > 0 ? (last[k - 1] ?? BigInt(0)) : BigInt(0))));
  }
  return EULER_ROWS[n];
}

/** The chance, after k riffles, of one particular order with r rising sequences, as [top, bottom]: C(2ᵏ + n − r, n) / 2ᵏⁿ. */
export function riffleChance(n: number, k: number, r: number): [bigint, bigint] {
  const top = BigInt(2) ** BigInt(k) + BigInt(n - r);
  let c = BigInt(1);
  if (top < BigInt(n)) c = BigInt(0);
  else for (let i = 1; i <= n; i++) c = (c * (top - BigInt(n) + BigInt(i))) / BigInt(i);
  return [c, BigInt(2) ** BigInt(k * n)];
}

/** How far k riffles leave n cards from evenly shuffled, from 1 (not at all) to 0 (perfectly): Bayer and Diaconis, 1992. */
export function distanceFromUniform(n: number, k: number): number {
  const row = eulerianRow(n);
  const all = factorial(n);
  let sum = BigInt(0);
  let bottom = BigInt(1);
  for (let r = 1; r <= n; r++) {
    const [top, b] = riffleChance(n, k, r);
    bottom = b;
    const gap = top * all - b;
    if (gap > BigInt(0)) sum += row[r - 1] * gap;
  }
  return ratio(sum, bottom * all);
}

/* Change ringing. A row lists the bells in the order they sound. */

const PLACES = '1234567890';

/**
 * One change: neighbouring bells swap in pairs except those in the named places. "x" names none.
 * Returns null when the pairs do not fit.
 */
export function applyChange(row: readonly number[], change: string): number[] | null {
  const n = row.length;
  const stay = new Set<number>();
  if (change !== 'x') for (const c of change) stay.add(PLACES.indexOf(c));
  const out = [...row];
  for (let i = 0; i < n; ) {
    if (stay.has(i)) i++;
    else {
      if (i + 1 >= n || stay.has(i + 1)) return null;
      [out[i], out[i + 1]] = [row[i + 1], row[i]];
      i += 2;
    }
  }
  return [...stay].every((s) => s >= 0 && s < n) ? out : null;
}

/** Reads place notation such as "x16x16,12": changes joined by dots, x or −, and a comma mirroring each half about its last change. */
export function parseNotation(text: string, bells: number): { changes: string[] } | { error: string } {
  const read = (part: string): string[] => part.replace(/[-–−X]/g, 'x').replace(/x/g, '.x.').split('.').filter(Boolean);
  const clean = text.replace(/\s/g, '');
  if (!clean) return { error: 'type at least one change, such as x or 12' };
  if (/[^0-9xX.,\-–−]/.test(clean)) return { error: 'use only bell numbers, x, dots and one comma' };
  const halves = clean.split(',');
  if (halves.length > 2) return { error: 'use at most one comma' };
  const mirrored = (c: string[]) => [...c, ...c.slice(0, -1).reverse()];
  const changes = halves.length === 1 ? read(halves[0]) : [...mirrored(read(halves[0])), ...mirrored(read(halves[1]))];
  if (!changes.length) return { error: 'type at least one change, such as x or 12' };
  if (changes.length > 200) return { error: 'that is more than 200 changes in one lead' };
  const rounds = Array.from({ length: bells }, (_, i) => i);
  for (const c of changes) if (!applyChange(rounds, c)) return { error: `the change ${c} does not pair up the other bells of ${bells}` };
  return { changes };
}

/** Ring a block again and again until it comes back to rounds. `falseAt` is the first row heard before, if any. */
export function ring(bells: number, changes: readonly string[], most = 5040): { rows: number[][]; falseAt: number | null; closed: boolean } {
  const rounds = Array.from({ length: bells }, (_, i) => i);
  const rows = [rounds];
  const seen = new Set([rounds.join()]);
  let falseAt: number | null = null;
  for (let i = 0; rows.length <= most; i++) {
    const next = applyChange(rows[rows.length - 1], changes[i % changes.length])!;
    if (next.join() === rounds.join() && (i + 1) % changes.length === 0) return { rows, falseAt, closed: true };
    if (seen.has(next.join())) falseAt ??= rows.length;
    seen.add(next.join());
    rows.push(next);
  }
  return { rows, falseAt, closed: false };
}

/** Every order of n bells, each from the last by swapping one pair of neighbours (Steinhaus, Johnson and Trotter). */
export function plainChanges(n: number): number[][] {
  const row = Array.from({ length: n }, (_, i) => i);
  const way = new Array<number>(n).fill(-1);
  const rows = [[...row]];
  for (;;) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      const j = i + way[row[i]];
      if (j >= 0 && j < n && row[i] > row[j] && (best < 0 || row[i] > row[best])) best = i;
    }
    if (best < 0) return rows;
    const v = row[best];
    const j = best + way[v];
    [row[best], row[j]] = [row[j], row[best]];
    for (let b = v + 1; b < n; b++) way[b] = -way[b];
    rows.push([...row]);
  }
}

/** The chance that a random permutation of n moves everything, as an exact pair. */
export const derangements = (n: number): bigint => {
  let s = BigInt(0);
  for (let k = 0; k <= n; k++) s += (k % 2 ? -BigInt(1) : BigInt(1)) * binomial(n, k) * factorial(n - k);
  return s;
};
