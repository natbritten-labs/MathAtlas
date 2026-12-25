/**
 * Schanuel's conjecture as a machine.
 *
 * Feed it numbers z₁ … zₙ in normal form. It works out
 *  1. the rational rank: how many of them are linearly independent over the fractions. It is found by cutting
 *     down the space of possible relations Σ mᵢzᵢ = 0. Every cut is a theorem, or rests on something the reader has
 *     already got from the machine, so a rank it reports is a proven lower bound.
 *  2. the atoms that the 2n numbers zᵢ, e^zᵢ are built from, and how many of the 2n could be free at the very
 *     most: the rank of their Jacobian with the atoms as variables.
 * The conjecture says that at least `rank` of the 2n numbers are algebraically independent. When that equals the
 * number of atoms, all the atoms are.
 */
import { algKey, A1, isRational, isReal, primesOf } from './algebraic';
import { Reals } from './ball';
import { kernel, lcmBig, R0, radd, rat, ratKey, rmul, rsub, type Rat } from './rational';
import { add, exp, fromRat, isAlgebraic, isZero, make, monoKey, monoMul, monoPow, mul, numText, atomText, IPI, value, type Atom, type Mono, type Num } from './tower';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B3 = BigInt(3);
const B4 = BigInt(4);
const B5 = BigInt(5);
const B7 = BigInt(7);
const B11 = BigInt(11);
const B13 = BigInt(13);
const B17 = BigInt(17);
const B19 = BigInt(19);
const B23 = BigInt(23);
const B29 = BigInt(29);
const B31 = BigInt(31);
const B37 = BigInt(37);
const B1000003 = BigInt(1000003);
const B1234567 = BigInt(1234567);
const B998244353 = BigInt(998244353);
const B1000000007 = BigInt(1000000007);

export type Ground = 'classical' | 'schanuel';
export interface Fact {
  atoms: readonly Atom[];
  ground: Ground;
  /** Who proved it, or which run of the machine gave it. */
  why: string;
}

const isPi = (a: Atom) => a.kind === 'pi';
const ofAlgebraic = (a: Atom) => a.kind !== 'pi' && isAlgebraic(a.of!);
const primeLog = (a: Atom) => a.kind === 'log' && ofAlgebraic(a) && !!isRational(a.of!.terms[0].c);
/** e^(π√d) with d a positive whole number, or e^π. */
function nesterenkoExp(a: Atom): boolean {
  if (a.kind !== 'exp' || a.of!.terms.length !== 1) return false;
  const [{ c, m }] = a.of!.terms;
  return isReal(c) && c.size === 1 && m.length === 1 && isPi(m[0][0]) && ratKey(m[0][1]) === '1';
}
/** a^b with a algebraic and not 0 or 1, b algebraic and irrational: e^(b · log a) with log a = iπ or the log of an algebraic number. */
function gelfondSchneider(a: Atom): boolean {
  if (a.kind !== 'exp' || a.of!.terms.length !== 1) return false;
  const [{ c, m }] = a.of!.terms;
  if (m.length !== 1 || ratKey(m[0][1]) !== '1') return false;
  // c·π = (−ic)·iπ, and −ic is irrational unless c is a fraction times i, which never survives as an atom.
  if (isPi(m[0][0])) return true;
  return m[0][0].kind === 'log' && ofAlgebraic(m[0][0]) && !isRational(c);
}

/** What was known about a set of atoms before December 2026: the theorem that makes them algebraically independent, or null. */
export function classicalFact(atoms: readonly Atom[]): string | null {
  if (!atoms.length) return 'nothing to prove';
  if (atoms.every((a) => a.kind === 'exp' && ofAlgebraic(a))) return atoms.length === 1 ? 'Hermite and Lindemann, 1873 and 1882' : 'Lindemann and Weierstrass, 1885';
  if (atoms.length === 1) {
    const [a] = atoms;
    if (isPi(a) || (a.kind === 'log' && ofAlgebraic(a))) return 'Lindemann, 1882';
    if (gelfondSchneider(a)) return 'Gelfond and Schneider, 1934';
  }
  if (atoms.length === 2 && atoms.some(isPi) && atoms.some(nesterenkoExp)) return 'Nesterenko, 1996';
  return null;
}

const contains = (big: readonly Atom[], small: readonly Atom[]) => small.every((a) => big.some((b) => b.id === a.id));
function independent(atoms: readonly Atom[], known: readonly Fact[]): { ground: Ground; why: string } | null {
  const c = classicalFact(atoms);
  if (c) return { ground: 'classical', why: c };
  const f = known.find((k) => contains(k.atoms, atoms));
  return f ? { ground: f.ground, why: f.why } : null;
}

/* ------------------------------------------------------------ rank */

export interface Cut {
  /** What was used, in words. */
  text: string;
  ground: Ground;
  /** Dimensions of possible relations left after it. */
  left: number;
}
export interface RankResult {
  /** Proven: at least this many are independent over the fractions. */
  rank: number;
  /** Proven: no more than this. The two differ only when independence rests on something not known. */
  most: number;
  cuts: Cut[];
  /** The relations that are there for all to see. */
  relations: bigint[][];
}

const atomsIn = (nums: readonly Num[]): Atom[] => {
  const out = new Map<string, Atom>();
  for (const n of nums) for (const t of n.terms) for (const [a] of t.m) out.set(a.id, a);
  return [...out.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
};
const combineNums = (v: readonly bigint[], zs: readonly Num[]): Num => v.reduce((s, k, i) => (k ? add(s, mul(fromRat(rat(k)), zs[i])) : s), make([]));

/** Rows, one for each coefficient of each monomial: the combination is formally zero when they all vanish. */
function formalRows(zs: readonly Num[], part: 'all' | 'real' | 'imaginary' = 'all'): { rows: Rat[][]; monos: Mono[] } {
  const rows = new Map<string, Rat[]>();
  const monos = new Map<string, Mono>();
  zs.forEach((z, i) => {
    for (const { c, m } of z.terms)
      for (const [k, q] of c) {
        if (part !== 'all' && !!(k & 1) !== (part === 'imaginary')) continue;
        const key = `${monoKey(m)}|${k}`;
        if (!rows.has(key)) rows.set(key, zs.map(() => R0));
        rows.get(key)![i] = q;
        monos.set(monoKey(m), m);
      }
  });
  return { rows: [...rows.values()], monos: [...monos.values()] };
}

/** Divide a list of monomials by whatever they share. */
function cancel(monos: readonly Mono[]): Mono[] {
  if (!monos.length) return [];
  const less = (a: Rat, b: Rat) => a.n * b.d < b.n * a.d;
  const common = atomsIn(monos.map((m) => make([{ c: A1, m }]))).map((a) => {
    const powers = monos.map((m) => m.find(([x]) => x.id === a.id)?.[1] ?? R0);
    return [a, powers.reduce((p, q) => (less(q, p) ? q : p))] as const;
  }).filter(([, p]) => p.n);
  const down = monoPow(common, rat(-1));
  return monos.map((m) => monoMul(m, down));
}
const names = (atoms: readonly Atom[]): string => {
  const t = atoms.map((a) => atomText(a));
  return t.length < 2 ? t.join('') : `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}`;
};

/** log of the size of e^z as whole-number exponents of primes and atoms, if it is that simple. */
function sizeOfExp(z: Num): { primes: Map<bigint, Rat>; atoms: Mono } | null {
  let e: Num;
  try {
    e = exp(z);
  } catch {
    return null;
  }
  if (e.terms.length !== 1) return null;
  const [{ c, m }] = e.terms;
  if (c.size !== 1 || !m.every(([a]) => a.real)) return null;
  const [[k, v]] = c;
  const primes = new Map<bigint, Rat>();
  const put = (n: bigint, s: Rat) => primesOf(n).forEach(([p, j]) => primes.set(p, radd(primes.get(p) ?? R0, rmul(s, rat(j)))));
  put(v.n, rat(1));
  put(v.d, rat(-1));
  put(BigInt(k >> 1), rat(1, 2));
  return { primes, atoms: m };
}

export function rationalRank(zs: readonly Num[], known: readonly Fact[] = []): RankResult {
  const n = zs.length;
  const relations = kernel(formalRows(zs).rows, n);
  const cuts: Cut[] = [];
  // A basis of the relations not yet ruled out, as combinations of the z's.
  let space: bigint[][] = zs.map((_, i) => zs.map((_, j) => (i === j ? B1 : B0)));
  const cutBy = (rows: readonly Rat[][], text: string, ground: Ground): boolean => {
    const next = kernel(rows, space.length);
    if (next.length >= space.length) return false;
    space = next.map((v) => zs.map((_, j) => v.reduce((s, k, i) => s + k * space[i][j], B0)));
    cuts.push({ text, ground, left: space.length });
    return true;
  };
  for (let moved = true; moved && space.length > relations.length; ) {
    moved = false;
    const now = space.map((v) => combineNums(v, zs));
    const allReal = atomsIn(now).every((a) => a.real);
    for (const part of allReal ? (['imaginary', 'real'] as const) : (['all'] as const)) {
      const { rows, monos } = formalRows(now, part);
      if (!rows.length) continue;
      const rest = cancel(monos);
      const atoms = atomsIn(rest.map((m) => make([{ c: A1, m }])));
      const side = part === 'imaginary' ? 'In the imaginary parts, ' : part === 'real' && monosDiffer(now) ? 'In the real parts, ' : '';
      if (!atoms.length) {
        if (cutBy(rows, `${side}${rows.length === 1 ? 'a sum of fractions times one nonzero number is 0 only if the fractions cancel' : 'square roots of different square-free numbers are independent over the fractions'}`.replace(/^[as]/, (c) => c.toUpperCase()), 'classical')) moved = true;
      } else {
        const k = independent(atoms, known);
        const linear = rest.every((m) => !m.length || (m.length === 1 && ratKey(m[0][1]) === '1' && (isPi(m[0][0]) || primeLog(m[0][0]))));
        if (k) {
          const what = atoms.length === 1 ? `${names(atoms)} is transcendental` : `${names(atoms)} are algebraically independent`;
          if (cutBy(rows, `${side}only trivial relations are possible, because ${what} (${k.why})`.replace(/^o/, 'O'), k.ground)) moved = true;
        } else if (linear && cutBy(rows, `${side}only trivial relations are possible: logarithms of algebraic numbers obey Baker’s theorem of 1966`.replace(/^o/, 'O'), 'classical')) moved = true;
      }
      if (moved) break;
    }
    if (moved) continue;
    // Raise e to the relation: a product of the sizes |e^z| must be 1.
    const sizes = now.map(sizeOfExp);
    if (sizes.every((s) => s)) {
      const atoms = atomsIn(sizes.map((s) => make([{ c: A1, m: s!.atoms }])));
      const k = independent(atoms, known);
      if (k) {
        const primes = [...new Set(sizes.flatMap((s) => [...s!.primes.keys()]))];
        const rows = [
          ...primes.map((p) => sizes.map((s) => s!.primes.get(p) ?? R0)),
          ...atoms.map((a) => sizes.map((s) => s!.atoms.find(([x]) => x.id === a.id)?.[1] ?? R0)),
        ];
        const why = atoms.length ? `a relation would become an equation between powers of ${names(atoms)}${primes.length ? ' and whole numbers' : ''}, impossible by what is known about ${atoms.length === 1 ? 'it' : 'them'} (${k.why})` : 'a relation would factor a whole number into primes in two ways';
        if (cutBy(rows, `Raise e to both sides: ${why}`, atoms.length ? k.ground : 'classical')) moved = true;
      }
    }
  }
  const proven = n - space.length;
  return { rank: proven || (zs.some(certainlyNotZero) ? 1 : 0), most: n - relations.length, cuts, relations };
}
function certainlyNotZero(z: Num): boolean {
  if (isZero(z)) return false;
  const R = new Reals(400);
  try {
    return !R.cTouchesZero(value(R, z));
  } catch {
    return false;
  }
}
const monosDiffer = (now: readonly Num[]) => now.some((z) => z.terms.some((t) => !isReal(t.c)));

/* ------------------------------------------------------------ how many can be free at most */

const PRIME_START = B1000000007;
const modPow = (b: bigint, e: bigint, p: bigint): bigint => {
  let out = B1;
  b = ((b % p) + p) % p;
  for (; e; e >>= B1, b = (b * b) % p) if (e & B1) out = (out * b) % p;
  return out;
};
const isPrime = (n: bigint): boolean => {
  for (const q of [B2, B3, B5, B7, B11, B13, B17, B19, B23, B29, B31, B37]) {
    if (n === q) return true;
    if (n % q === B0) return false;
  }
  let [d, s] = [n - B1, 0];
  while (!(d & B1)) [d, s] = [d >> B1, s + 1];
  return [B2, B3, B5, B7, B11, B13].every((a) => {
    let x = modPow(a, d, n);
    if (x === B1 || x === n - B1) return true;
    for (let i = 1; i < s; i++) if ((x = (x * x) % n) === n - B1) return true;
    return false;
  });
};
function rootMod(a: bigint, p: bigint): bigint {
  // Tonelli and Shanks
  let [q, s] = [p - B1, 0];
  while (!(q & B1)) [q, s] = [q >> B1, s + 1];
  let z = B2;
  while (modPow(z, (p - B1) / B2, p) !== p - B1) z++;
  let [m, c, t, r] = [s, modPow(z, q, p), modPow(a, q, p), modPow(a, (q + B1) / B2, p)];
  while (t !== B1) {
    let i = 0;
    for (let u = t; u !== B1; u = (u * u) % p) i++;
    const b = modPow(c, B1 << BigInt(m - i - 1), p);
    [m, c, t, r] = [i, (b * b) % p, (t * b * b) % p, (r * b) % p];
  }
  return r;
}

/**
 * The rank of the Jacobian of these numbers, with the atoms as variables, worked out modulo a large prime at
 * two pseudo-random places. It is the most that can be algebraically independent.
 */
export function freeAtMost(nums: readonly Num[]): number {
  const atoms = atomsIn(nums);
  if (!atoms.length) return 0;
  const roots = [...new Set(nums.flatMap((z) => z.terms.flatMap((t) => [...t.c.keys()].map((k) => k >> 1))))].flatMap((d) => primesOf(BigInt(d)).map(([q]) => q));
  const square = (a: bigint, p: bigint) => modPow(a, (p - B1) / B2, p) === B1;
  let p = PRIME_START;
  while (!(p % B4 === B1 && isPrime(p) && roots.every((q) => square(q, p)))) p += B2;
  const inv = (a: bigint) => modPow(a, p - B2, p);
  const i = rootMod(p - B1, p);
  const rootCache = new Map<number, bigint>();
  const root = (d: number) => {
    if (!rootCache.has(d)) rootCache.set(d, primesOf(BigInt(d)).reduce((s, [q]) => (s * rootMod(q % p, p)) % p, B1));
    return rootCache.get(d)!;
  };
  // Fractional powers: put each atom equal to t^N.
  const N = nums.reduce((l, z) => z.terms.reduce((k, t) => t.m.reduce((j, [, q]) => lcmBig(j, q.d), k), l), B1);
  const once = (seed: bigint): number => {
    const at = atoms.map((_, j) => modPow(seed + B7 * BigInt(j), B1234567 + BigInt(j), p));
    const rows = nums.map((z) => {
      const row = atoms.map(() => B0);
      for (const { c, m } of z.terms) {
        let v = B0;
        for (const [k, q] of c) v = (v + (((q.n % p) + p) % p) * inv(q.d % p) % p * root(k >> 1) % p * (k & 1 ? i : B1)) % p;
        const powers = m.map(([a, q]) => [atoms.findIndex((b) => b.id === a.id), (q.n * N) / q.d] as const);
        for (const [j, e] of powers) v = (v * modPow(at[j], ((e % (p - B1)) + p - B1) % (p - B1), p)) % p;
        for (const [j, e] of powers) row[j] = (row[j] + v * (((e % p) + p) % p) % p * inv(at[j])) % p;
      }
      return row;
    });
    let rank = 0;
    for (let col = 0; col < atoms.length; col++) {
      const s = rows.findIndex((r, k) => k >= rank && r[col]);
      if (s < 0) continue;
      [rows[rank], rows[s]] = [rows[s], rows[rank]];
      const f = inv(rows[rank][col]);
      for (let k = rank + 1; k < rows.length; k++) {
        const g = (rows[k][col] * f) % p;
        if (g) rows[k] = rows[k].map((x, j) => (((x - g * rows[rank][j]) % p) + p) % p);
      }
      rank++;
    }
    return rank;
  };
  return Math.max(once(B1000003), once(B998244353));
}

/* ------------------------------------------------------------ the whole machine */

export interface Entry {
  z: Num;
  /** e^z, or the reason there is no exact form. */
  e: Num | null;
  problem: string | null;
}
export interface Report {
  entries: Entry[];
  rank: RankResult;
  atoms: Atom[];
  /** The most of the 2n numbers that could be free. */
  most: number;
  /** All atoms free, given the conjecture (or a theorem). */
  settled: boolean;
  /** The theorem that already gives the conclusion, if there is one. */
  classical: string | null;
  /** Worst ground among the facts used for the rank. */
  rankGround: Ground;
}

export function runMachine(zs: readonly Num[], known: readonly Fact[] = []): Report {
  const entries = zs.map((z): Entry => {
    try {
      return { z, e: exp(z), problem: null };
    } catch (e) {
      return { z, e: null, problem: e instanceof Error ? e.message : 'No exact form' };
    }
  });
  const rank = rationalRank(zs, known);
  const nums = entries.flatMap((x) => (x.e ? [x.z, x.e] : [x.z]));
  const atoms = atomsIn(nums);
  const complete = entries.every((x) => x.e);
  const most = complete ? freeAtMost(nums) : atoms.length;
  const settled = complete && atoms.length > 0 && rank.rank === most && most === atoms.length;
  let classical = settled ? classicalFact(atoms) : null;
  if (!classical && rank.rank === 1) classical = 'the case of one number: Hermite and Lindemann, 1873 and 1882';
  if (!classical && zs.length > 0 && zs.every(isAlgebraic)) classical = 'Lindemann and Weierstrass, 1885';
  return { entries, rank, atoms, most, settled, classical, rankGround: rank.cuts.some((c) => c.ground === 'schanuel') ? 'schanuel' : 'classical' };
}

/** A fact to carry forward from a settled run. */
export function factFrom(r: Report): Fact | null {
  if (!r.settled) return null;
  return r.classical ? { atoms: r.atoms, ground: 'classical', why: r.classical } : { atoms: r.atoms, ground: 'schanuel', why: 'an earlier run, from Schanuel’s conjecture' };
}
export function learn(known: readonly Fact[], f: Fact | null): Fact[] {
  if (!f || known.some((k) => contains(k.atoms, f.atoms))) return known.slice();
  return [...known.filter((k) => !contains(f.atoms, k.atoms)), f];
}

/** A list of the conjecture that decides whether x is transcendental: iπ, and whatever stands under an exp or a log in x. */
export function listFor(x: Num): Num[] {
  const out: Num[] = [];
  const seen = new Set<string>();
  const put = (z: Num) => {
    if (isZero(z) || seen.has(z.key)) return;
    seen.add(z.key);
    out.push(z);
  };
  const visit = (n: Num) => {
    for (const t of n.terms)
      for (const [a] of t.m) {
        if (seen.has(`atom ${a.id}`)) continue;
        seen.add(`atom ${a.id}`);
        if (a.of) visit(a.of);
        put(a.kind === 'pi' ? IPI : a.kind === 'exp' ? a.of! : make([{ c: A1, m: [[a, rat(1)]] }]));
      }
  };
  visit(x);
  return out;
}

export interface Verdict {
  kind: 'algebraic' | 'classical' | 'schanuel' | 'unknown';
  why: string;
  /** The runs that lead there, one number added at a time. */
  runs: { list: Num[]; report: Report }[];
}
const bakerSum = (x: Num): boolean => x.terms.every((t) => !t.m.length || (t.m.length === 1 && ratKey(t.m[0][1]) === '1' && (isPi(t.m[0][0]) || primeLog(t.m[0][0]))));
/** An algebraic multiple of a quotient of two different logarithms, such as log 2 / log 3 or π / log 2. */
const quotientOfLogs = (x: Num): boolean => {
  if (x.terms.length !== 1 || x.terms[0].m.length !== 2) return false;
  const { m } = x.terms[0];
  return m.every(([a]) => isPi(a) || primeLog(a)) && m.map(([, p]) => ratKey(p)).sort().join() === '-1,1';
};
/** On what ground is x known to be transcendental, given these facts? Null if it is algebraic or not known. */
export function knownFree(x: Num, facts: readonly Fact[] = []): Ground | null {
  if (isAlgebraic(x)) return null;
  return bakerSum(x) || quotientOfLogs(x) ? 'classical' : independent(atomsIn([x]), facts)?.ground ?? null;
}
/** Is x transcendental? Classically known, forced by the conjecture, or beyond this page. */
export function askAbout(x: Num): Verdict {
  if (isAlgebraic(x)) return { kind: 'algebraic', why: 'Its normal form is algebraic.', runs: [] };
  const atoms = atomsIn([x]);
  const known = classicalFact(atoms);
  if (known) return { kind: 'classical', why: known, runs: [] };
  if (quotientOfLogs(x)) return { kind: 'classical', why: 'Gelfond and Schneider, 1934: a quotient of two logarithms of algebraic numbers is a fraction or transcendental', runs: [] };
  if (bakerSum(x))
    return { kind: 'classical', why: 'Baker, 1966: a combination of logarithms of algebraic numbers with algebraic coefficients', runs: [] };
  const list = listFor(x);
  const runs: Verdict['runs'] = [];
  let facts: Fact[] = [];
  for (let k = 1; k <= list.length; k++) {
    const report = runMachine(list.slice(0, k), facts);
    runs.push({ list: list.slice(0, k), report });
    facts = learn(facts, factFrom(report));
  }
  return independent(atoms, facts)
    ? { kind: 'schanuel', why: atoms.length === 1 ? `${names(atoms)} comes out transcendental, and so does everything built from it that is not constant.` : `${names(atoms)} come out algebraically independent, so everything built from them that is not constant is transcendental.`, runs }
    : { kind: 'unknown', why: 'The conjecture, applied to the obvious list, does not settle it.', runs };
}

export { atomsIn, names, numText, algKey, rsub };

export interface Family {
  list: Num[];
  facts: Fact[];
  /** The free numbers found so far. */
  atoms: Atom[];
}
export const NO_FAMILY: Family = { list: [], facts: [], atoms: [] };
/** The most of these numbers that one of the older theorems on this page already made independent. */
export function knownBefore(atoms: readonly Atom[]): number {
  const powers = atoms.filter((a) => a.kind === 'exp' && ofAlgebraic(a)).length;
  const pair = atoms.some(isPi) && atoms.some(nesterenkoExp) ? 2 : 0;
  return Math.max(powers, pair, atoms.some((a) => classicalFact([a])) ? 1 : 0);
}
/** Is x built from the numbers of this family alone? */
export const alreadyIn = (f: Family, x: Num): boolean => atomsIn([x]).every((a) => f.atoms.some((b) => b.id === a.id));
/** Let x join a family of free numbers, or say why it cannot. */
export function join(f: Family, x: Num): Family | string {
  let { list, facts } = f;
  if (alreadyIn(f, x)) return `${numText(x)} is built from numbers that are already here`;
  for (const z of listFor(x)) {
    if (list.some((y) => y.key === z.key)) continue;
    const longer = [...list, z];
    const r = runMachine(longer, facts);
    if (r.rank.rank < longer.length || !r.settled) return `The machine cannot settle ${numText(x)} from this family`;
    list = longer;
    facts = learn(facts, factFrom(r));
  }
  const atoms = atomsIn(list.flatMap((z) => [z, exp(z)]));
  return atoms.length > f.atoms.length ? { list, facts, atoms } : `The machine cannot settle ${numText(x)} from this family`;
}
