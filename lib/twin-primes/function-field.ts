/**
 * Twin primes in F_q[T], for a prime q.
 *
 * In the ring of polynomials over the field with q elements, the primes are the monic irreducible
 * polynomials, and the size of f is |f| = q^deg f. Gauss counted the primes of degree n exactly:
 * I(n) = (1/n) Σ_{d | n} μ(d) q^{n/d} ~ qⁿ/n, the prime number theorem with no error worth the name.
 * A twin pair is (f, f + h) with both prime, for a fixed nonzero h; here h is a nonzero constant.
 *
 * Sawin and Shusterman (“On the Chowla and twin primes conjectures over F_q[T]”, Annals of
 * Mathematics 196, 2022; arXiv 1808.04001) proved that for q a power of an odd prime p with
 * q > 685090 p², the number of monic f of degree n with f and f + h both prime is
 * ~ S_q(h) qⁿ / n² as n → ∞, with S_q(h) = ∏_P (1 − 1/|P|)^−2 (1 − 1/|P| − 1_{P∤h}/|P|).
 * For constant h no P divides h, so S_q = ∏_P (1 − 2/|P|)/(1 − 1/|P|)², over all primes P.
 *
 * Polynomials of degree < n are indexed by their coefficients in base q, constant term first, so
 * adding a constant only changes the lowest digit.
 */

/** The Möbius function for small n. */
function mobius(n: number): number {
  let m = n;
  let result = 1;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      m /= p;
      if (m % p === 0) return 0;
      result = -result;
    }
  }
  if (m > 1) result = -result;
  return result;
}

/** Gauss's formula: the number of monic irreducible polynomials of degree n over F_q. */
export function irreducibleCount(q: number, n: number): number {
  if (n < 1) return 0;
  let s = 0;
  for (let d = 1; d <= n; d++) if (n % d === 0) s += mobius(d) * q ** (n / d);
  return s / n;
}

/** The twin singular series S_q for a constant shift, as a product over degrees d ≤ maxDegree. */
export function singularSeries(q: number, maxDegree = 60): number {
  let logS = 0;
  for (let d = 1; d <= maxDegree; d++) {
    const x = q ** -d;
    if (2 * x >= 1) return 0;
    // log1p keeps the digits: the local factor is 1 − x² − … and there are about q^d/d primes of degree d.
    logS += irreducibleCount(q, d) * (Math.log1p(-2 * x) - 2 * Math.log1p(-x));
  }
  return Math.exp(logS);
}

/** Partial products of S_q over the primes of degree ≤ d, for d = 1..maxDegree. */
export function singularSeriesPartials(q: number, maxDegree: number): number[] {
  const out: number[] = [];
  let logS = 0;
  for (let d = 1; d <= maxDegree; d++) {
    const x = q ** -d;
    if (2 * x >= 1) {
      out.push(0);
      logS = Number.NEGATIVE_INFINITY;
      continue;
    }
    logS += irreducibleCount(q, d) * (Math.log1p(-2 * x) - 2 * Math.log1p(-x));
    out.push(Math.exp(logS));
  }
  return out;
}

/** The prediction S_q qⁿ / n² for twins of degree n with a constant shift. */
export function twinPolynomialPrediction(q: number, n: number): number {
  return (singularSeries(q) * q ** n) / (n * n);
}

/** Largest qⁿ the live count handles (3¹², 5⁸, 7⁷ are all below it). */
export const MAX_POLYS = 1_000_000;

export interface PolySieve {
  q: number;
  n: number;
  /** irreducible[i] = 1 if the monic polynomial with lower coefficients i is irreducible. */
  irreducible: Uint8Array;
  /** Irreducibles of degree d ≤ n/2 (as coefficient index of the lower part), by degree. */
  small: number[][];
  /** Progress through the factor list. */
  degree: number;
  index: number;
  done: boolean;
}

/** Coefficients (lowest first, monic leading 1 omitted) from an index. */
export function digits(index: number, q: number, length: number): number[] {
  const out = new Array(length);
  let v = index;
  for (let i = 0; i < length; i++) {
    out[i] = v % q;
    v = Math.floor(v / q);
  }
  return out;
}

/** Monic irreducibles of degree d by brute force (trial division by smaller irreducibles). Small d only. */
function irreduciblesUpTo(q: number, maxDeg: number): number[][] {
  // Each polynomial of degree d stored as full coefficient array (with leading 1).
  const byDeg: number[][][] = [[]];
  const result: number[][] = [[]];
  for (let d = 1; d <= maxDeg; d++) {
    const list: number[][] = [];
    const idxs: number[] = [];
    for (let i = 0; i < q ** d; i++) {
      const f = [...digits(i, q, d), 1];
      let reducible = false;
      for (let e = 1; e <= d / 2 && !reducible; e++) {
        for (const g of byDeg[e]) {
          if (polyRemainderIsZero(f, g, q)) {
            reducible = true;
            break;
          }
        }
      }
      if (!reducible) {
        list.push(f);
        idxs.push(i);
      }
    }
    byDeg.push(list);
    result.push(idxs);
  }
  return result;
}

function polyRemainderIsZero(f: number[], g: number[], q: number): boolean {
  // g monic.
  const r = f.slice();
  const dg = g.length - 1;
  for (let i = r.length - 1; i >= dg; i--) {
    const c = r[i] % q;
    if (c === 0) continue;
    for (let j = 0; j <= dg; j++) r[i - dg + j] = (((r[i - dg + j] - c * g[j]) % q) + q) % q;
  }
  for (let i = 0; i < dg; i++) if (r[i] % q !== 0) return false;
  return true;
}

export function createPolySieve(qIn: number, nIn: number): PolySieve {
  const q = Math.max(2, Math.floor(qIn));
  let n = Math.max(1, Math.floor(nIn));
  while (q ** n > MAX_POLYS) n--;
  const irreducible = new Uint8Array(q ** n).fill(1);
  return { q, n, irreducible, small: irreduciblesUpTo(q, Math.floor(n / 2)), degree: 1, index: 0, done: n < 2 };
}

/**
 * Mark as reducible every product g·h with g a monic irreducible of degree d ≤ n/2 and h any
 * monic polynomial of degree n − d. Works one g at a time until the budget runs out.
 */
export function runPolySieveFor(s: PolySieve, budgetMs: number): boolean {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const t0 = now();
  const { q, n } = s;
  const pow = Array.from({ length: n + 1 }, (_, i) => q ** i);
  while (!s.done) {
    if (s.degree > n / 2) {
      s.done = true;
      break;
    }
    const list = s.small[s.degree];
    if (s.index >= list.length) {
      s.degree++;
      s.index = 0;
      continue;
    }
    const d = s.degree;
    const g = [...digits(list[s.index], q, d), 1];
    const e = n - d;
    const count = pow[e];
    const h = new Array(e + 1).fill(0);
    h[e] = 1;
    const prod = new Array(n + 1);
    for (let j = 0; j < count; j++) {
      // h = monic of degree e with lower digits j (incremented in place).
      if (j > 0) {
        let i = 0;
        while (++h[i] === q) {
          h[i] = 0;
          i++;
        }
      }
      prod.fill(0);
      for (let a = 0; a <= d; a++) {
        const ga = g[a];
        if (!ga) continue;
        for (let b = 0; b <= e; b++) prod[a + b] += ga * h[b];
      }
      let idx = 0;
      for (let i = n - 1; i >= 0; i--) idx = idx * q + (prod[i] % q);
      s.irreducible[idx] = 0;
    }
    s.index++;
    if (now() - t0 > budgetMs) break;
  }
  return !s.done;
}

export function polySieve(q: number, n: number): PolySieve {
  const s = createPolySieve(q, n);
  while (runPolySieveFor(s, 1e9));
  return s;
}

export interface TwinPolyCount {
  irreducibles: number;
  /** twins[a] for a = 1..q−1: monic f of degree n with f and f + a irreducible. */
  twinsByShift: number[];
  /** Average over the shifts. */
  average: number;
}

export function countTwinPolys(s: PolySieve): TwinPolyCount {
  const { q, irreducible } = s;
  let irreducibles = 0;
  for (let i = 0; i < irreducible.length; i++) irreducibles += irreducible[i];
  const twinsByShift: number[] = [];
  for (let a = 1; a < q; a++) {
    let c = 0;
    for (let i = 0; i < irreducible.length; i++) {
      if (!irreducible[i]) continue;
      const low = i % q;
      const j = i - low + ((low + a) % q);
      c += irreducible[j];
    }
    twinsByShift.push(c);
  }
  const average = twinsByShift.reduce((x, y) => x + y, 0) / Math.max(1, twinsByShift.length);
  return { irreducibles, twinsByShift, average };
}

/** Text form of a monic polynomial from its lower-coefficient index, e.g. “T³ + 2T + 1”. */
export function polyText(index: number, q: number, n: number): string {
  const c = digits(index, q, n);
  const sup = (e: number) => String(e).replace(/\d/g, (x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(x)]);
  const parts = [n === 1 ? 'T' : `T${sup(n)}`];
  for (let e = n - 1; e >= 0; e--) {
    const a = c[e];
    if (!a) continue;
    const coef = a === 1 && e > 0 ? '' : String(a);
    parts.push(e === 0 ? coef : e === 1 ? `${coef}T` : `${coef}T${sup(e)}`);
  }
  return parts.join(' + ');
}

/** Sawin–Shusterman’s condition q = p^e > 685090 p²: the smallest exponent e that satisfies it. */
export function smallestExponent(p: number): number {
  let e = 1;
  while (p ** e <= 685090 * p * p) e++;
  return e;
}
