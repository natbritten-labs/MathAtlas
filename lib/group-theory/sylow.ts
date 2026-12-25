/** Sylow subgroups: found, counted, and used to show that groups of most orders cannot be simple. */
import { times, type FiniteGroup, type Subgroup, allSubgroups } from './finite';

export function factorise(n: number): [prime: number, power: number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let k = 0;
    while (n % p === 0) {
      n /= p;
      k++;
    }
    if (k) out.push([p, k]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
/** The largest power of p that divides n. */
export const primePart = (n: number, p: number) => {
  let q = 1;
  while (n % (q * p) === 0) q *= p;
  return q;
};
export const sylowSubgroups = (G: FiniteGroup, p: number): Subgroup[] => allSubgroups(G).filter((H) => H.length === primePart(G.n, p));

/** The numbers of Sylow p-subgroups that the theorem allows: divisors of n/pᵏ that leave remainder 1 when divided by p. */
export function allowedCounts(n: number, p: number): number[] {
  const m = n / primePart(n, p);
  const out: number[] = [];
  for (let d = 1; d <= m; d++) if (m % d === 0 && d % p === 1 % p) out.push(d);
  return out;
}

export type Reason =
  | { kind: 'prime-power'; p: number }
  | { kind: 'one'; p: number }
  | { kind: 'crowded'; needed: number; parts: { p: number; count: number; elements: number }[] }
  | { kind: 'small-action'; p: number; count: number };
export const ARGUMENTS = ['prime-power', 'one', 'crowded', 'small-action'] as const;
export type Argument = (typeof ARGUMENTS)[number];

/** Does n divide half of m!, or for m = 1 is n = 1? */
function fitsIn(n: number, m: number): boolean {
  let rest = n;
  // Divide out what the numbers 3 … m provide, taking one factor 2 away from m!.
  for (let k = 3; k <= m && rest > 1; k++) rest /= gcd(rest, k);
  return rest === 1;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/**
 * Show, if one of the chosen arguments can, that no group of composite order n is simple.
 *  - prime-power: a group of order pᵏ has a centre larger than the identity.
 *  - one: only one Sylow p-subgroup is allowed, so conjugation cannot move it, and it is normal.
 *  - crowded: with the smallest counts above one that are allowed, the elements of prime order
 *    would not fit into the group. Only primes that divide n once are counted, because then two
 *    Sylow p-subgroups share the identity alone.
 *  - small-action: a simple group acts faithfully on its Sylow p-subgroups, and by even
 *    permutations, so n must divide half of (number of them)!.
 */
export function notSimple(n: number, use: ReadonlySet<Argument>): Reason | null {
  const f = factorise(n);
  if (f.length === 1) return f[0][1] > 1 && use.has('prime-power') ? { kind: 'prime-power', p: f[0][0] } : null;
  if (f.length === 0) return null;
  const counts = f.map(([p]) => allowedCounts(n, p));
  if (use.has('one')) {
    const i = counts.findIndex((c) => c.length === 1);
    if (i >= 0) return { kind: 'one', p: f[i][0] };
  }
  if (use.has('small-action')) for (let i = 0; i < f.length; i++) {
    const usable = counts[i].filter((c) => c > 1);
    if (usable.length && usable.every((c) => !fitsIn(n, c))) return { kind: 'small-action', p: f[i][0], count: usable.at(-1) ?? 1 };
  }
  if (use.has('crowded')) {
    // Leave out counts that the other argument, if chosen, rules out.
    const least = (i: number) => counts[i].find((c) => c > 1 && (!use.has('small-action') || fitsIn(n, c)));
    const parts = f.flatMap(([p, k], i) => {
      const count = least(i);
      return k === 1 && count ? [{ p, count, elements: count * (p - 1) }] : [];
    });
    let needed = 1 + parts.reduce((s, x) => s + x.elements, 0);
    // A prime that divides n more than once has at least two Sylow subgroups, so more than one's worth of other elements.
    f.forEach(([p, k], i) => {
      if (k > 1 && least(i)) needed += p ** k;
    });
    if (needed > n) return { kind: 'crowded', needed, parts };
  }
  return null;
}
/** Orders up to 1000 that some non-abelian simple group has. */
export const SIMPLE_ORDERS = [60, 168, 360, 504, 660];

/* ---------------------------------------------------------- Wielandt's proof, live */

/**
 * Helmut Wielandt's proof (1959) that Sylow subgroups exist. Let the group act on its subsets of
 * size q = pᵏ by multiplying them on the left. The number of such subsets, C(n, q), is not divisible
 * by p once n/q is not, so some orbit has a size that p does not divide. The elements that fix a set
 * in such an orbit form a subgroup of order exactly q.
 */
export function subsetOrbits(G: FiniteGroup, q: number, cap = 20_000): { subsets: number[]; orbits: number[][]; stabilisers: number[][] } | null {
  const n = G.n;
  if (n > 24) return null;
  let count = 1;
  for (let i = 0; i < q; i++) count = (count * (n - i)) / (i + 1);
  if (Math.round(count) > cap) return null;
  const subsets: number[] = [];
  const go = (from: number, left: number, mask: number) => {
    if (!left) return void subsets.push(mask);
    for (let i = from; i <= n - left; i++) go(i + 1, left - 1, mask | (1 << i));
  };
  go(0, q, 0);
  const index = new Map(subsets.map((m, i) => [m, i]));
  const act = (g: number, mask: number) => {
    let out = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) out |= 1 << times(G, g, i);
    return out;
  };
  const seen = new Uint8Array(subsets.length);
  const orbits: number[][] = [];
  const stabilisers: number[][] = [];
  subsets.forEach((mask, i) => {
    if (seen[i]) return;
    const orbit: number[] = [];
    const fix: number[] = [];
    for (let g = 0; g < n; g++) {
      const j = index.get(act(g, mask))!;
      if (j === i) fix.push(g);
      if (!seen[j]) {
        seen[j] = 1;
        orbit.push(j);
      }
    }
    orbits.push(orbit);
    stabilisers.push(fix);
  });
  return { subsets, orbits, stabilisers };
}
