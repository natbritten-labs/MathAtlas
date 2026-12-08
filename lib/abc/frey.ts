/**
 * The Frey curve of an abc triple, y² = x(x − a)(x + b), studied by Hellegouarch (1970s) and
 * Frey (1985). Its discriminant is 16·(abc)², and at every odd prime of abc it has multiplicative
 * reduction, so its conductor is rad(abc) up to a bounded power of 2. Szpiro's conjecture
 * (|Δ_min| ≪ N^(6+ε)) for these curves is therefore the abc conjecture up to constants.
 */
import { ONE, TWO, ZERO, gcd, ln } from './bigint';
import { factor, type PrimePower } from './factor';
import { globalData, invariants, type GlobalData, type LocalData, type Weierstrass } from './tate';

export interface FreyAnalysis {
  a: bigint;
  b: bigint;
  c: bigint;
  model: Weierstrass;
  /** 16·(abc)², the discriminant of the model y² = x(x − a)(x + b). */
  disc: bigint;
  minimalDiscriminant: bigint;
  conductor: bigint;
  rad: bigint;
  local: LocalData[];
  quality: number;
  /** log|Δ_min| / log N. */
  szpiro: number;
  /** False if a, b or c could not be fully factored. */
  complete: boolean;
}

/** a-invariants of y² = x(x − a)(x + b) = x³ + (b − a)x² − ab·x. */
export function freyModel(a: bigint, b: bigint): Weierstrass {
  return [ZERO, b - a, ZERO, -a * b, ZERO];
}

function primesFrom(...lists: PrimePower[][]): bigint[] {
  return [...new Set(lists.flat().map((f) => f.p))];
}

/** Analyse the Frey curve of the coprime triple a + b = c (a, b > 0). */
export function analyseFrey(a: bigint, b: bigint): FreyAnalysis {
  if (a <= ZERO || b <= ZERO) throw new RangeError('a and b must be positive');
  if (gcd(a, b) !== ONE) throw new RangeError('a and b must be coprime');
  const c = a + b;
  const Fa = factor(a);
  const Fb = factor(b);
  const Fc = factor(c);
  const complete = Fa.complete && Fb.complete && Fc.complete;
  const model = freyModel(a, b);
  const { disc } = invariants(model);
  const primes = primesFrom(Fa.factors, Fb.factors, Fc.factors);
  if (!primes.includes(TWO)) primes.push(TWO);
  const rad = primesFrom(Fa.factors, Fb.factors, Fc.factors).reduce((x, p) => x * p, ONE);
  if (!complete) {
    return { a, b, c, model, disc, minimalDiscriminant: disc, conductor: ZERO, rad, local: [], quality: Number.NaN, szpiro: Number.NaN, complete };
  }
  const g: GlobalData = globalData(model, primes);
  const N = g.conductor;
  return {
    a,
    b,
    c,
    model,
    disc,
    minimalDiscriminant: g.minimalDiscriminant,
    conductor: N,
    rad,
    local: g.local.filter((L) => L.f > 0 || L.vMinDisc > 0),
    quality: ln(c) / ln(rad),
    szpiro: N > ONE ? ln(g.minimalDiscriminant < ZERO ? -g.minimalDiscriminant : g.minimalDiscriminant) / ln(N) : Number.NaN,
    complete,
  };
}

/**
 * Number of points of y² + a1·xy + a3·y = x³ + a2·x² + a4·x + a6 over F_p, the point at infinity
 * included (p prime, p up to a few thousand). For odd p it completes the square and counts square
 * roots; for p = 2 it tries all four points.
 */
export function countPointsModP(A: Weierstrass, p: number): number {
  const m = BigInt(p);
  const red = A.map((x) => Number(((x % m) + m) % m));
  const [a1, a2, a3, a4, a6] = red;
  if (p === 2) {
    let n = 1;
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 2; y++) if ((y * y + a1 * x * y + a3 * y - (x * x * x + a2 * x * x + a4 * x + a6)) % 2 === 0) n++;
    return n;
  }
  // (2y + a1x + a3)² = 4(x³ + a2x² + a4x + a6) + (a1x + a3)².
  const roots = new Uint8Array(p);
  for (let y = 0; y < p; y++) roots[(y * y) % p]++;
  let n = 1;
  for (let x = 0; x < p; x++) {
    const g = (((((x * x) % p) * x) % p) + ((a2 * x) % p) * x + a4 * x + a6) % p;
    const h = (a1 * x + a3) % p;
    const rhs = (4 * g + h * h) % p;
    n += roots[rhs];
  }
  return n;
}

export interface ReductionRow {
  p: number;
  points: number;
  /** a_p = p + 1 − #E(F_p). */
  ap: number;
  bad: boolean;
  /** At a bad odd prime the reduction of a Frey curve is a node (multiplicative reduction). */
  kind: 'good' | 'node';
}

/**
 * Point counts of the Frey curve of (a, b) at odd primes, each marked good or bad. (At 2 the model
 * y² = x(x − a)(x + b) is always singular, whatever the curve does there; Tate's algorithm decides.)
 */
export function freyReductionTable(a: bigint, b: bigint, primes: readonly number[]): ReductionRow[] {
  const model = freyModel(a, b);
  const c = a + b;
  return primes
    .filter((p) => p > 2)
    .map((p) => {
      const m = BigInt(p);
      const points = countPointsModP(model, p);
      // At an odd p dividing abc exactly one of a, b, c is ≡ 0, so two of the roots 0, a, −b collide: a node.
      const bad = a % m === ZERO || b % m === ZERO || c % m === ZERO;
      return { p, points, ap: p + 1 - points, bad, kind: bad ? ('node' as const) : ('good' as const) };
    });
}
