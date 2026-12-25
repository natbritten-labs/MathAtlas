/** Counting patterns up to symmetry: orbits listed one by one, and Burnside's average. */
import { cycles, identity, type Perm } from './perm';

export interface Tally {
  /** For each element of the group, how many patterns it leaves unchanged: colours to the power of its cycles. */
  fixed: number[];
  total: number;
  /** The average of `fixed`, which is the number of different patterns. */
  count: number;
}
export function burnside(perms: readonly Perm[], colours: number): Tally {
  const fixed = perms.map((p) => colours ** cycles(p, true).length);
  const total = fixed.reduce((a, b) => a + b, 0);
  return { fixed, total, count: total / perms.length };
}

/** A pattern after a permutation: what was in place i is now in place p[i]. */
export function moved(pattern: readonly number[], p: Perm): number[] {
  const out = new Array<number>(pattern.length);
  pattern.forEach((c, i) => (out[p[i]] = c));
  return out;
}
/** Every pattern a given one can be turned into, and the elements that leave it alone. */
export function patternOrbit(pattern: readonly number[], perms: readonly Perm[]): { orbit: number[][]; by: number[]; stabiliser: number[] } {
  const seen = new Map<string, number>();
  const orbit: number[][] = [];
  const by: number[] = [];
  const stabiliser: number[] = [];
  const home = pattern.join();
  perms.forEach((p, i) => {
    const q = moved(pattern, p);
    const key = q.join();
    if (key === home) stabiliser.push(i);
    if (!seen.has(key)) {
      seen.set(key, i);
      orbit.push(q);
      by.push(i);
    }
  });
  return { orbit, by, stabiliser };
}

/** One pattern from each orbit, by going through all colours^places of them. */
export function representatives(places: number, colours: number, perms: readonly Perm[], cap = 70_000): { pattern: number[]; size: number }[] | null {
  const total = colours ** places;
  if (total > cap) return null;
  const seen = new Uint8Array(total);
  const out: { pattern: number[]; size: number }[] = [];
  const weights = identity(places).map((i) => colours ** (places - 1 - i));
  const toNumber = perms.map((p) => p.map((j) => weights[j]));
  for (let n = 0; n < total; n++) {
    if (seen[n]) continue;
    const pattern = weights.map((w) => Math.floor(n / w) % colours);
    let size = 0;
    for (const w of toNumber) {
      let m = 0;
      for (let i = 0; i < places; i++) m += pattern[i] * w[i];
      if (!seen[m]) {
        seen[m] = 1;
        size++;
      }
    }
    out.push({ pattern, size });
  }
  return out;
}

/** The turns of a ring of n beads, and with `flips` its reflections too. */
export function ringMoves(n: number, flips: boolean): number[][] {
  const turns = identity(n).map((k) => identity(n).map((i) => (i + k) % n));
  if (!flips) return turns;
  // A ring of one or two beads has reflections that move nothing new, but they still count as moves.
  return [...turns, ...identity(n).map((k) => identity(n).map((i) => (((k - i) % n) + n) % n))];
}
