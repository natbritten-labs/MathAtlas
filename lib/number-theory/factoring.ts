/** Pollard's rho drawn as a ρ, and proofs of primality that anyone can check. */
import { factorB, gcdB, isPrimeB, modB, powModB } from './big';

const ONE = BigInt(1);

export interface RhoPath {
  /** x₀, x₁, … modulo the hidden prime, up to the first repeat. */
  points: number[];
  /** Index at which the loop is joined, and its length. */
  tail: number;
  loop: number;
}

/** x² + c on the clock of p. Below 2³², cutting x in two keeps every product under 2⁵³, where numbers are exact. */
function rhoNext(x: number, c: number, p: number): number {
  if (p >= 2 ** 32) return Number(modB(BigInt(x) * BigInt(x) + BigInt(c), BigInt(p)));
  const top = Math.floor(x / 65536);
  return ((((top * x) % p) * 65536 + (x % 65536) * x) % p + c) % p;
}

/** How many steps the slow and the fast walker take to meet on the clock of p, or `most` if they have not met by then. */
export function rhoMeeting(p: number, c: number, most: number, x0 = 2): number {
  let [slow, fast] = [x0 % p, x0 % p];
  for (let i = 1; i < most; i++) {
    slow = rhoNext(slow, c, p);
    fast = rhoNext(rhoNext(fast, c, p), c, p);
    if (slow === fast) return i;
  }
  return most;
}

/** The path of x → x² + c modulo a prime p: what rho walks on without knowing p. */
export function rhoPath(p: number, c: number, x0 = 2): RhoPath {
  const at = new Map<number, number>();
  const points: number[] = [];
  let x = x0 % p;
  while (!at.has(x)) {
    at.set(x, points.length);
    points.push(x);
    x = rhoNext(x, c, p);
  }
  const tail = at.get(x)!;
  return { points, tail, loop: points.length - tail };
}

export interface RhoStep { i: number; slow: bigint; fast: bigint; g: bigint }

/** Floyd's tortoise and hare on n itself, until gcd(slow − fast, n) is more than 1. */
export function rhoRun(n: bigint, c: number, x0 = 2, limit = 20_000): { steps: RhoStep[]; factor: bigint | null; capped: boolean } {
  const f = (x: bigint) => modB(x * x + BigInt(c), n);
  let slow = BigInt(x0) % n;
  let fast = slow;
  const steps: RhoStep[] = [];
  for (let i = 1; i <= limit; i++) {
    slow = f(slow);
    fast = f(f(fast));
    const g = gcdB(slow - fast, n);
    steps.push({ i, slow, fast, g });
    if (g !== ONE) return { steps, factor: g === n ? null : g, capped: false };
  }
  return { steps, factor: null, capped: true };
}

/* ------------------------------------------------------------- Pratt certificates */

/** A proof that p is prime: g has order exactly p − 1, which needs the primes of p − 1, each with its own proof. */
export interface Certificate { p: bigint; root: bigint; factors: { p: bigint; e: number }[]; below: Certificate[] }

/** Vaughan Pratt's certificate (1975). `why` says what stopped it when there is none. */
export function certify(p: bigint, budget = 200_000): Certificate | { why: 'composite' | 'too-hard' } {
  if (!isPrimeB(p)) return { why: 'composite' };
  if (p === BigInt(2)) return { p, root: ONE, factors: [], below: [] };
  const { factors, left } = factorB(p - ONE, budget);
  if (left !== ONE) return { why: 'too-hard' };
  let root = BigInt(2);
  while (!factors.every((f) => powModB(root, (p - ONE) / f.p, p) !== ONE)) root += ONE;
  if (powModB(root, p - ONE, p) !== ONE) return { why: 'composite' };
  const below: Certificate[] = [];
  for (const f of factors) {
    if (f.p === BigInt(2)) continue;
    const c = certify(f.p, budget);
    if ('why' in c) return c;
    below.push(c);
  }
  return { p, root, factors, below };
}

/** Check a certificate using multiplication alone: no search, no factoring. Returns the number of powers computed, or null if it fails. */
export function checkCertificate({ p, root, factors, below }: Certificate): number | null {
  if (p === BigInt(2)) return 0;
  if (factors.reduce((v, f) => v * f.p ** BigInt(f.e), ONE) !== p - ONE || powModB(root, p - ONE, p) !== ONE) return null;
  if (factors.some((f) => powModB(root, (p - ONE) / f.p, p) === ONE)) return null;
  let powers = 1 + factors.length;
  for (const f of factors) {
    if (f.p === BigInt(2)) continue;
    const c = below.find((b) => b.p === f.p);
    const more = c ? checkCertificate(c) : null;
    if (more === null) return null;
    powers += more;
  }
  return powers;
}
