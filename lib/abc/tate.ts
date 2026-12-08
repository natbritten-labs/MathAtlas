/**
 * Tate's algorithm in BigInt: the reduction type, conductor exponent and Tamagawa number of an
 * elliptic curve over ℚ at a prime p, and the conductor and minimal discriminant of the curve.
 *
 * For p = 2 and 3 this is the full algorithm (Tate, 1975; as set out in Silverman, Advanced
 * Topics in the Arithmetic of Elliptic Curves, IV.9, and Cohen, A Course in Computational
 * Algebraic Number Theory, 7.5.1), including the I_n* subprocedure and the step that rescales a
 * non-minimal model. Each change of coordinates the algorithm asks for is found by trying the p
 * residues, which is cheap for p ≤ 3 and avoids special-case formulas. For p ≥ 5 the reduction
 * type depends only on the valuations of c4, c6 and Δ of a minimal model, so a shortcut is used.
 */
import { ONE, TWO, ZERO, abs, modPow } from './bigint';

/** [a1, a2, a3, a4, a6] of y² + a1·xy + a3·y = x³ + a2·x² + a4·x + a6. */
export type Weierstrass = readonly [bigint, bigint, bigint, bigint, bigint];

const B = (n: number) => BigInt(n);

export interface Invariants {
  b2: bigint;
  b4: bigint;
  b6: bigint;
  b8: bigint;
  c4: bigint;
  c6: bigint;
  disc: bigint;
}

export function invariants([a1, a2, a3, a4, a6]: Weierstrass): Invariants {
  const b2 = a1 * a1 + B(4) * a2;
  const b4 = a1 * a3 + TWO * a4;
  const b6 = a3 * a3 + B(4) * a6;
  const b8 = a1 * a1 * a6 + B(4) * a2 * a6 - a1 * a3 * a4 + a2 * a3 * a3 - a4 * a4;
  const c4 = b2 * b2 - B(24) * b4;
  const c6 = -b2 * b2 * b2 + B(36) * b2 * b4 - B(216) * b6;
  const disc = -b2 * b2 * b8 - B(8) * b4 * b4 * b4 - B(27) * b6 * b6 + B(9) * b2 * b4 * b6;
  return { b2, b4, b6, b8, c4, c6, disc };
}

/** v_p(n), with v_p(0) = Infinity. */
export function valuation(n: bigint, p: bigint): number {
  if (n === ZERO) return Number.POSITIVE_INFINITY;
  let v = 0;
  n = abs(n);
  while (n % p === ZERO) {
    n /= p;
    v++;
  }
  return v;
}

const mod = (a: bigint, m: bigint) => ((a % m) + m) % m;
const divides = (p: bigint, n: bigint) => n % p === ZERO;

/** x = x' + r, y = y' + s·x' + t (u = 1). */
function rst([a1, a2, a3, a4, a6]: Weierstrass, r: bigint, s: bigint, t: bigint): Weierstrass {
  return [
    a1 + TWO * s,
    a2 - s * a1 + B(3) * r - s * s,
    a3 + r * a1 + TWO * t,
    a4 - s * a3 + TWO * r * a2 - (t + r * s) * a1 + B(3) * r * r - TWO * s * t,
    a6 + r * a4 + r * r * a2 + r * r * r - t * a3 - t * t - r * t * a1,
  ];
}

/** Number of roots mod p (p ≤ 3 here, or any p by brute force) of a polynomial given by coefficients, constant first. */
function rootsMod(coeffs: readonly bigint[], p: bigint): bigint[] {
  const out: bigint[] = [];
  for (let x = ZERO; x < p; x += ONE) {
    let v = ZERO;
    for (let i = coeffs.length - 1; i >= 0; i--) v = v * x + coeffs[i];
    if (mod(v, p) === ZERO) out.push(x);
  }
  return out;
}

export type Kodaira =
  | 'I0'
  | `I${number}`
  | 'II'
  | 'III'
  | 'IV'
  | 'I0*'
  | `I${number}*`
  | 'IV*'
  | 'III*'
  | 'II*';

export type ReductionKind = 'good' | 'split multiplicative' | 'non-split multiplicative' | 'additive';

export interface LocalData {
  p: bigint;
  kodaira: Kodaira;
  kind: ReductionKind;
  /** Exponent of p in the conductor. */
  f: number;
  /** Tamagawa number c_p, or null when it was not determined (some additive types at p ≥ 5). */
  cp: number | null;
  /** v_p of the minimal discriminant. */
  vMinDisc: number;
  /** How many times the model was rescaled by p to reach a minimal one. */
  scalings: number;
  /** Number of components of the special fibre of the Néron model (for Ogg's formula). */
  components: number;
}

function componentsOf(k: Kodaira): number {
  if (k === 'I0') return 1;
  if (k === 'II' || k === 'II*') return k === 'II' ? 1 : 9;
  if (k === 'III') return 2;
  if (k === 'IV') return 3;
  if (k === 'IV*') return 7;
  if (k === 'III*') return 8;
  if (k.endsWith('*')) return Number(k.slice(1, -1)) + 5;
  return Number(k.slice(1));
}

function result(p: bigint, kodaira: Kodaira, kind: ReductionKind, f: number, cp: number | null, vMinDisc: number, scalings: number): LocalData {
  return { p, kodaira, kind, f, cp, vMinDisc, scalings, components: componentsOf(kodaira) };
}

/** Local data at p of the curve with integral model A. */
export function localData(A: Weierstrass, p: bigint): LocalData {
  if (p < TWO) throw new RangeError('p must be prime');
  return p <= B(3) ? tateSmallPrime(A, p) : tateLargePrime(A, p);
}

function tateLargePrime(A: Weierstrass, p: bigint): LocalData {
  const { c4, c6, disc } = invariants(A);
  let v4 = valuation(c4, p);
  let v6 = valuation(c6, p);
  let vd = valuation(disc, p);
  let scalings = 0;
  while (v4 >= 4 && v6 >= 6 && vd >= 12) {
    v4 -= 4;
    v6 -= 6;
    vd -= 12;
    scalings++;
  }
  if (vd === 0) return result(p, 'I0', 'good', 0, 1, 0, scalings);
  if (v4 === 0) {
    // Multiplicative: split exactly when −c6 is a square mod p (of the minimal model; scaling by p^6 keeps the class).
    const c6min = c6 / p ** B(6 * scalings);
    const split = modPow(mod(-c6min, p), (p - ONE) / TWO, p) === ONE;
    return result(p, `I${vd}`, split ? 'split multiplicative' : 'non-split multiplicative', 1, split ? vd : vd % 2 === 1 ? 1 : 2, vd, scalings);
  }
  // Additive. The type is read from v(Δ) and v(j) = 3·v(c4) − v(Δ).
  const vj = 3 * v4 - vd;
  let kodaira: Kodaira;
  if (vj < 0) kodaira = `I${vd - 6}*`;
  else kodaira = ({ 2: 'II', 3: 'III', 4: 'IV', 6: 'I0*', 8: 'IV*', 9: 'III*', 10: 'II*' } as Record<number, Kodaira>)[vd] ?? 'I0*';
  const cp = kodaira === 'II' || kodaira === 'II*' ? 1 : kodaira === 'III' || kodaira === 'III*' ? 2 : null;
  return result(p, kodaira, 'additive', 2, cp, vd, scalings);
}

function tateSmallPrime(A0: Weierstrass, p: bigint): LocalData {
  let A = A0;
  let scalings = 0;
  for (;;) {
    const inv = invariants(A);
    const vD = valuation(inv.disc, p);
    if (vD === 0) return result(p, 'I0', 'good', 0, 1, 0, scalings);
    // Move the singular point of the reduction to (0, 0): p | a3, a4, a6.
    A = findRst(A, p, (C) => divides(p, C[2]) && divides(p, C[3]) && divides(p, C[4]), [ONE, ZERO, ONE], [ONE, ONE, ONE]);
    let [a1, a2, a3, a4, a6] = A;
    const { b2, b6, b8 } = invariants(A);
    if (!divides(p, b2)) {
      const split = rootsMod([-a2, a1, ONE], p).length > 0;
      return result(p, `I${vD}`, split ? 'split multiplicative' : 'non-split multiplicative', 1, split ? vD : vD % 2 === 1 ? 1 : 2, vD, scalings);
    }
    if (valuation(a6, p) < 2) return result(p, 'II', 'additive', vD, 1, vD, scalings);
    if (valuation(b8, p) < 3) return result(p, 'III', 'additive', vD - 1, 2, vD, scalings);
    if (valuation(b6, p) < 3) {
      const cp = rootsMod([-a6 / (p * p), a3 / p, ONE], p).length > 0 ? 3 : 1;
      return result(p, 'IV', 'additive', vD - 2, cp, vD, scalings);
    }
    // p | a1, a2; p² | a3, a4; p³ | a6.
    A = findRst(
      A,
      p,
      (C) => divides(p, C[0]) && divides(p, C[1]) && divides(p * p, C[2]) && divides(p * p, C[3]) && divides(p ** B(3), C[4]),
      [ZERO, ONE, p],
      [ONE, ONE, ONE],
    );
    [a1, a2, a3, a4, a6] = A;
    const b = a2 / p;
    const c = a4 / (p * p);
    const d = a6 / (p * p * p);
    const cubic = [d, c, b, ONE];
    const roots = rootsMod(cubic, p);
    const deriv = [c, TWO * b, B(3)];
    const multiple = roots.filter((r) => rootsMod(deriv, p).includes(r));
    if (multiple.length === 0) return result(p, 'I0*', 'additive', vD - 4, 1 + roots.length, vD, scalings);
    // A multiple root r is a triple root exactly when T³ + bT² + cT + d = (T − r)³, i.e. b ≡ −3r.
    const isTriple = mod(b + B(3) * multiple[0], p) === ZERO;
    if (!isTriple) {
      // I_n*: move the double root to 0, then refine alternately in y and x until a quadratic separates.
      A = rst(A, p * multiple[0], ZERO, ZERO);
      let ix = 3;
      let iy = 3;
      let mx = p * p;
      let my = p * p;
      let cp = 0;
      for (let guard = 0; guard < 400; guard++) {
        [a1, a2, a3, a4, a6] = A;
        const a3t = a3 / my;
        const a6t = a6 / (mx * my);
        if (!divides(p, a3t * a3t + B(4) * a6t)) {
          cp = rootsMod([-a6t, a3t, ONE], p).length > 0 ? 4 : 2;
          break;
        }
        const ty = rootsMod([-a6t, a3t, ONE], p)[0];
        A = rst(A, ZERO, ZERO, my * ty);
        my *= p;
        iy++;
        [a1, a2, a3, a4, a6] = A;
        const b2t = a2 / p;
        const b4t = a4 / (p * mx);
        const b6t = a6 / (mx * my);
        if (!divides(p, b4t * b4t - B(4) * b6t * b2t)) {
          cp = rootsMod([b6t, b4t, b2t], p).length > 0 ? 4 : 2;
          break;
        }
        const rx = rootsMod([b6t, b4t, b2t], p)[0];
        A = rst(A, mx * rx, ZERO, ZERO);
        mx *= p;
        ix++;
      }
      const n = ix + iy - 5;
      return result(p, `I${n}*`, 'additive', vD - ix - iy + 1, cp, vD, scalings);
    }
    // Triple root: move it to 0. Then p² | a2, p³ | a4, p⁴ | a6.
    A = rst(A, p * multiple[0], ZERO, ZERO);
    [a1, a2, a3, a4, a6] = A;
    const x3 = a3 / (p * p);
    const x6 = a6 / p ** B(4);
    if (!divides(p, x3 * x3 + B(4) * x6)) {
      const cp = rootsMod([-x6, x3, ONE], p).length > 0 ? 3 : 1;
      return result(p, 'IV*', 'additive', vD - 6, cp, vD, scalings);
    }
    const t0 = rootsMod([-x6, x3, ONE], p)[0];
    A = rst(A, ZERO, ZERO, p * p * t0);
    [a1, a2, a3, a4, a6] = A;
    if (valuation(a4, p) < 4) return result(p, 'III*', 'additive', vD - 7, 2, vD, scalings);
    if (valuation(a6, p) < 6) return result(p, 'II*', 'additive', vD - 8, 1, vD, scalings);
    // Not minimal: divide a_i by p^i and start again.
    A = [a1 / p, a2 / (p * p), a3 / p ** B(3), a4 / p ** B(4), a6 / p ** B(6)];
    scalings++;
  }
}

/** Try r = r0·rs, s = s0·ss, t = t0·ts over residues (r0, s0, t0 < p) until `ok` holds. */
function findRst(
  A: Weierstrass,
  p: bigint,
  ok: (C: Weierstrass) => boolean,
  [rs, ss, ts]: [bigint, bigint, bigint],
  use: [bigint, bigint, bigint],
): Weierstrass {
  const range = (on: bigint) => (on === ZERO ? [ZERO] : Array.from({ length: Number(p) }, (_, i) => B(i)));
  for (const r0 of range(use[0] === ZERO ? ZERO : rs)) {
    for (const s0 of range(use[1] === ZERO ? ZERO : ss)) {
      for (const t0 of range(use[2] === ZERO ? ZERO : ts)) {
        const C = rst(A, r0 * rs, s0 * ss, t0 * ts);
        if (ok(C)) return C;
      }
    }
  }
  throw new Error('Tate’s algorithm: no change of coordinates found (model not integral?)');
}

export interface GlobalData {
  conductor: bigint;
  minimalDiscriminant: bigint;
  local: LocalData[];
}

/**
 * Conductor and minimal discriminant, given the primes dividing the discriminant
 * (the caller usually knows them; a Frey curve's are the primes of 2abc).
 */
export function globalData(A: Weierstrass, primesOfDisc: readonly bigint[]): GlobalData {
  const { disc } = invariants(A);
  let conductor = ONE;
  let minimal = disc;
  const local: LocalData[] = [];
  for (const p of [...new Set(primesOfDisc)].sort((x, y) => (x < y ? -1 : 1))) {
    const L = localData(A, p);
    local.push(L);
    conductor *= p ** B(L.f);
    minimal /= p ** B(12 * L.scalings);
  }
  return { conductor, minimalDiscriminant: minimal, local };
}

/** The quadratic twist of y² = x³ + Ax + B by d: y² = x³ + A·d²·x + B·d³. */
export function shortTwist(A: bigint, Bc: bigint, d: bigint): Weierstrass {
  return [ZERO, ZERO, ZERO, A * d * d, Bc * d * d * d];
}

/** The short model y² = x³ − 27c4·x − 54c6, isomorphic over ℚ to A. */
export function shortModel(A: Weierstrass): { A: bigint; B: bigint } {
  const { c4, c6 } = invariants(A);
  return { A: -B(27) * c4, B: -B(54) * c6 };
}
