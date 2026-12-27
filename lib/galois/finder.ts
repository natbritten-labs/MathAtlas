/**
 * The Galois group over ℚ of a polynomial of degree at most 5, with a proof.
 *
 * The roots are numbered, and the group is some subgroup of all their permutations. To test whether it lies in a
 * subgroup H, take an expression in the roots that exactly the members of H leave alone. Its values under all
 * permutations are the roots of a polynomial with whole coefficients, the resolvent. If one value is a whole
 * number and no other value equals it, the group lies in the matching copy of H; if none is, it lies in no copy
 * (Stauduhar’s method, 1973). The roots are computed with a proven error bound and enough places that rounding a
 * coefficient cannot go wrong, and each whole-number root is then checked in whole numbers.
 */
import { factorPattern } from '@/lib/langlands/polymod';
import { allSubgroups, fromPerms, type FiniteGroup } from '@/lib/group-theory/finite';
import { compose, cycleType, identity, inverse, type Perm } from '@/lib/group-theory/perm';
import { symmetric } from '@/lib/group-theory/catalogue';
import type { Complex } from '@/lib/complex/arithmetic';
import { big, deg, discriminant, divP, gcdP, monic, primitive, rat, slopeP, sqrtR, Z0, Z1, type Poly, type Rat } from './exact';
import { expand, lengthB, preciseRoots, type Fix, type Fixed } from './precise';

const LAST = 5;
export interface Trial { name: string; index: number; /** The resolvent, constant term first. */ resolvent: bigint[]; hit: bigint | null; kind: 'square' | 'resolvent' }
export interface Descent { from: string; order: number; trials: Trial[] }
export interface Finding {
  degree: number;
  /** Factors over ℚ, monic. */
  factors: Rat[][];
  /** Roots in the numbering used by the permutations. */
  roots: Complex[];
  perms: Perm[];
  name: string;
  order: number;
  steps: Descent[];
  discriminant: Rat;
}
/** Names for every group that permutes at most five things. */
export function groupName(perms: readonly Perm[]): string {
  const n = perms.length;
  const top = Math.max(...perms.map((p) => orderOf(p)));
  if (n === 4) return top === 4 ? 'C_{4}' : 'V_{4}';
  if (n === 6) return top === 6 ? 'C_{6}' : 'S_{3}';
  if (n === 12) return top === 6 ? 'S_{3} × C_{2}' : 'A_{4}';
  return { 1: 'the trivial group', 2: 'C_{2}', 3: 'C_{3}', 5: 'C_{5}', 8: 'D_{4}', 10: 'D_{5}', 20: 'F_{20}', 24: 'S_{4}', 60: 'A_{5}', 120: 'S_{5}' }[n] ?? `a group of order ${n}`;
}
const orderOf = (p: Perm) => { let [k, q] = [1, p.slice()]; const e = identity(p.length).join(); while (q.join() !== e) { q = compose(q, p); k++; } return k; };

/** Every subgroup of S_n for n ≤ 5, as sets of permutations. */
const catalogue = new Map<number, Perm[][]>();
export function subgroupsOf(n: number): Perm[][] {
  if (!catalogue.has(n)) {
    const S = symmetric(n);
    catalogue.set(n, n < 2 ? [[identity(n)]] : allSubgroups(S).map((H) => H.map((g) => S.perms![g])));
  }
  return catalogue.get(n)!;
}
const keyOf = (ps: readonly Perm[]) => ps.map((p) => p.join('')).sort().join(' ');
/** Maximal subgroups of U up to conjugation inside U, with the members of the family. */
const maximalOf = new Map<string, Perm[][][]>();
function maximal(U: readonly Perm[], n: number): Perm[][][] {
  const key = keyOf(U);
  const known = maximalOf.get(key);
  if (known) return known;
  const has = new Set(U.map((p) => p.join('')));
  const inside = subgroupsOf(n).filter((H) => H.length < U.length && H.every((p) => has.has(p.join(''))));
  const sets = inside.map((H) => new Set(H.map((p) => p.join(''))));
  const top = inside.filter((H, i) => !inside.some((K, j) => j !== i && K.length > H.length && H.every((p) => sets[j].has(p.join('')))));
  const left = new Map(top.map((H) => [keyOf(H), H]));
  const out: Perm[][][] = [];
  for (const [k, H] of left) {
    if (!left.has(k)) continue;
    const family: Perm[][] = [];
    for (const u of U) {
      const c = H.map((h) => compose(compose(u, h), inverse(u)));
      const ck = keyOf(c);
      if (left.delete(ck)) family.push(c);
    }
    out.push(family);
  }
  out.sort((a, b) => a.length - b.length || b[0].length - a[0].length);
  maximalOf.set(key, out);
  return out;
}
/** Changes the roots by a small substitution when an expression takes the same value twice. */
const TWISTS: ((F: Fixed, r: Fix) => Fix)[] = [(_, r) => r, (F, r) => F.add(F.mul(r, r), r), (F, r) => F.sub(F.mul(r, F.mul(r, r)), r), (F, r) => F.add(F.mul(r, r), F.add(r, F.add(r, r))), (F, r) => F.add(F.mul(F.mul(r, r), r), F.mul(r, r)), (F, r) => F.add(F.mul(F.mul(r, r), r), F.add(F.add(r, r), F.int(big(3))))];

/** The whole-number polynomial whose roots are a·r for the roots r of p, with a the leading coefficient. */
export function integral(p: Poly): { f: bigint[]; a: bigint } {
  const c = primitive(p);
  const n = c.length - 1;
  const a = c[n];
  return { a, f: c.map((v, i) => (i === n ? Z1 : v * a ** big(n - 1 - i))) };
}
const evalB = (f: readonly bigint[], x: bigint) => f.reduceRight((s, c) => s * x + c, Z0);

/** Removes repeated roots. */
export const squarefree = (p: Poly): Rat[] => monic(divP(p, gcdP(p, slopeP(p))).q);

/** Factors over ℚ by multiplying together every choice of roots and dividing exactly. */
function factorWith(p: Poly, a: bigint, F: Fixed, roots: readonly Fix[]): { factors: Rat[][]; parts: number[][] } {
  const factors: Rat[][] = [];
  const parts: number[][] = [];
  let rest = monic(p);
  let left = roots.map((_, i) => i);
  for (let size = 1; 2 * size <= left.length; ) {
    let found = false;
    for (const pick of choose(left, size)) {
      const c = expand(F, pick.map((i) => roots[i])).map((v) => F.near(v));
      if (c.some((v) => v.gap > -20)) continue;
      const q = c.map((v, i) => rat(v.n, a ** big(size - i)));
      const d = divP(rest, q);
      if (d.r.length) continue;
      factors.push(q); parts.push(pick);
      rest = d.q; left = left.filter((i) => !pick.includes(i));
      found = true;
      break;
    }
    if (!found) size++;
  }
  if (left.length) { factors.push(rest); parts.push(left); }
  return { factors, parts };
}
function* choose(from: readonly number[], k: number, at = 0): Generator<number[]> {
  if (!k) { yield []; return; }
  for (let i = at; i <= from.length - k; i++) for (const rest of choose(from, k - 1, i + 1)) yield [from[i], ...rest];
}
/** The factors over ℚ of a polynomial without repeated roots. */
export function factorQ(p: Poly): Rat[][] {
  if (deg(p) <= 1) return deg(p) === 1 ? [monic(p)] : [];
  const { f, a } = integral(p);
  const r = preciseRoots(f, precisionFor(f));
  if (!r) throw new Error('The roots lie too close together');
  return factorWith(p, a, r.F, r.roots).factors;
}
/** Enough places for products of ten roots, summed sixty at a time, in resolvents of degree at most 30. */
function precisionFor(f: readonly bigint[]): number {
  const n = f.length - 1;
  // All roots are below 2·max |c_{n−k}|^{1/k}.
  const reach = 1 + Math.max(...f.slice(0, n).map((c, i) => Math.ceil(lengthB(c) / (n - i))));
  return 160 + reach * 400;
}
export const TOO_LARGE = 'Those coefficients are too large to be worked out here.';
export function findGroup(input: Poly): Finding | { error: string } {
  if (deg(input) < 1) return { error: 'The polynomial needs an x in it.' };
  if (deg(input) > 12) return { error: 'Keep the degree at 12 or below.' };
  const p = squarefree(input);
  const n = deg(p);
  if (n > LAST) return { error: `This finder proves its answers up to degree ${LAST}.` };
  const { f, a } = integral(p);
  if (f.some((c) => lengthB(c) > 90)) return { error: TOO_LARGE };
  const D = discriminant(p);
  if (n === 1) return { degree: 1, factors: [monic(p)], roots: [{ re: -Number(f[0]) / Number(a), im: 0 }], perms: [[0]], name: groupName([[0]]), order: 1, steps: [], discriminant: D };
  const r = preciseRoots(f, precisionFor(f));
  if (!r) return { error: 'Two roots lie too close together to be told apart here.' };
  const { F, roots } = r;
  const { factors, parts } = factorWith(p, a, F, roots);
  // Only permutations that keep each factor’s roots together are possible.
  const home = new Array<number>(n);
  parts.forEach((part, k) => part.forEach((i) => (home[i] = k)));
  let U = subgroupsOf(n).at(-1)!.filter((q) => q.every((v, i) => home[v] === home[i]));
  const steps: Descent[] = [];
  for (let more = true; more; ) {
    more = false;
    const step: Descent = { from: groupName(U), order: U.length, trials: [] };
    if (U.length > 1) steps.push(step);
    for (const family of maximal(U, n)) {
      if (family[0].some((q) => !q.length)) continue;
      const orbits = (H: readonly Perm[]) => new Set(H[0].map((_, i) => Math.min(...H.map((q) => q[i])))).size;
      // A group that moves fewer roots around than the factors do is out of the question.
      if (orbits(family[0]) > parts.length) continue;
      const t = trial(F, roots, U, family, n, parts.length === 1 ? D : null);
      step.trials.push(t.trial);
      if (t.at) { U = t.at; more = true; break; }
    }
  }
  const scale = Number(a);
  return { degree: n, factors, roots: roots.map((z) => { const w = F.number(z); return { re: w.re / scale, im: w.im / scale }; }), perms: U, name: groupName(U), order: U.length, steps, discriminant: D };
}
function trial(F: Fixed, roots: readonly Fix[], U: readonly Perm[], family: Perm[][], n: number, D: Rat | null): { trial: Trial; at: Perm[] | null } {
  const name = groupName(family[0]);
  // The even permutations are the easy case: the product of all differences is √D.
  if (D && family.length === 1 && 2 * family[0].length === U.length && family[0].every(even) && U.some((u) => !even(u))) {
    const s = sqrtR(D);
    return { trial: { name, index: 2, kind: 'square', resolvent: [-D.n * D.d, Z0, Z1], hit: s ? s.n * s.d : null }, at: s ? family[0] : null };
  }
  // A normal subgroup has one member in its family but several cosets, so run over cosets rather than members.
  const H = family[0];
  const cosets: Perm[] = [];
  const seen = new Set<string>();
  for (const u of U) {
    if (seen.has(u.join(''))) continue;
    cosets.push(u);
    for (const h of H) seen.add(compose(h, u).join(''));
  }
  for (const twist of TWISTS) for (const shape of [[0, 1, 2, 3, 4], [0, 1, 3, 2, 4], [0, 1, 1, 2, 3], [0, 2, 1, 1, 4]]) {
    const s = roots.map((r) => twist(F, r));
    const powers = s.map((r) => { const out = [F.int(Z1)]; for (let k = 1; k < 5; k++) out.push(F.mul(out[k - 1], r)); return out; });
    const values = cosets.map((u) => H.reduce<Fix>((sum, h) => {
      let term = F.int(Z1);
      for (let i = 0; i < n; i++) if (shape[i]) term = F.mul(term, powers[u[h[i]]][shape[i]]);
      return F.add(sum, term);
    }, F.int(Z0)));
    if (values.some((v, i) => values.some((w, j) => j < i && F.size(F.sub(v, w)) < F.one >> big(30)))) continue;
    const c = expand(F, values).map((v) => F.near(v));
    if (c.some((v) => v.gap > -20)) throw new Error('A resolvent did not come out in whole numbers');
    const resolvent = c.map((v) => v.n);
    for (let i = 0; i < values.length; i++) {
      const v = F.near(values[i]);
      if (v.gap > -20 || evalB(resolvent, v.n) !== Z0) continue;
      const u = cosets[i];
      // The value belongs to u, and is left alone by u⁻¹Hu.
      return { trial: { name, index: cosets.length, resolvent, hit: v.n, kind: 'resolvent' }, at: H.map((h) => compose(compose(inverse(u), h), u)) };
    }
    return { trial: { name, index: cosets.length, resolvent, hit: null, kind: 'resolvent' }, at: null };
  }
  throw new Error('No expression told the copies of the subgroup apart');
}
const even = (p: Perm) => cycleType(p).reduce((s, c) => s + c - 1, 0) % 2 === 0;

export interface TypeShare { type: string; parts: number[]; share: number; count: number }
/** The share of each cycle type in a group, most common first. */
export function typeShares(perms: readonly Perm[]): TypeShare[] {
  const by = new Map<string, TypeShare>();
  for (const p of perms) {
    const parts = cycleType(p);
    const type = parts.join('+');
    const t = by.get(type) ?? { type, parts, share: 0, count: 0 };
    t.count++;
    by.set(type, t);
  }
  return [...by.values()].map((t) => ({ ...t, share: t.count / perms.length })).sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
}
export function primesUpTo(n: number): number[] {
  const out: number[] = [];
  const no = new Uint8Array(n + 1);
  for (let p = 2; p <= n; p++) if (!no[p]) { out.push(p); for (let q = p * p; q <= n; q += p) no[q] = 1; }
  return out;
}
export interface PrimeRow { p: number; /** Degrees of the factors modulo p, or null where the prime divides the leading coefficient or the discriminant. */ type: string | null }
/** How a whole-number polynomial breaks up modulo each prime. */
export function splitting(c: readonly bigint[], primes: readonly number[]): PrimeRow[] {
  return primes.map((p) => {
    const q = factorPattern(c.map((v) => Number(((v % big(p)) + big(p)) % big(p))).map((v, i, all) => (i === all.length - 1 && !v ? p : v)), p);
    return { p, type: q.squarefree && c[c.length - 1] % big(p) !== Z0 ? q.degrees.join('+') : null };
  });
}
/** All transitive groups of a prime degree or 4, one of each kind, largest first. */
export function transitive(n: number): { name: string; perms: Perm[] }[] {
  const seen = new Set<string>();
  return [...subgroupsOf(n)].filter((H) => new Set(H.map((p) => p[0])).size === n).sort((a, b) => b.length - a.length).flatMap((perms) => {
    const name = groupName(perms);
    if (seen.has(name)) return [];
    seen.add(name);
    return [{ name, perms }];
  });
}
export function asGroup(perms: readonly Perm[]): FiniteGroup {
  const gens: Perm[] = [];
  let G = fromPerms([identity(perms[0].length)])!;
  for (const p of perms) if (!G.perms!.some((q) => q.join() === p.join())) { gens.push(p); G = fromPerms(gens)!; if (G.n === perms.length) break; }
  return G;
}
