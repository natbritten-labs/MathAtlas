/**
 * Arithmetic in the finite field F_p and polynomials over it. Interactive
 * proofs, probabilistic checking and randomised identity testing all work by
 * turning Boolean statements into low-degree polynomials over a field like
 * this one, where two different polynomials can agree at only a few points.
 *
 * Plain doubles: keep p below 2^26 so products stay exact.
 */

export function fmod(a: number, p: number): number {
  const r = a % p;
  return r < 0 ? r + p : r + 0 === 0 ? 0 : r;
}

export function fadd(a: number, b: number, p: number): number {
  return (a + b) % p;
}

export function fsub(a: number, b: number, p: number): number {
  return fmod(a - b, p);
}

export function fmul(a: number, b: number, p: number): number {
  return (a * b) % p;
}

export function fpow(base: number, exp: number, p: number): number {
  let result = 1 % p;
  let b = fmod(base, p);
  let e = exp;
  while (e > 0) {
    if (e & 1) result = (result * b) % p;
    b = (b * b) % p;
    e = Math.floor(e / 2);
  }
  return result;
}

/** Inverse of a non-zero element, by Fermat's little theorem. */
export function finv(a: number, p: number): number {
  if (fmod(a, p) === 0) throw new Error('Zero has no inverse');
  return fpow(a, p - 2, p);
}

/** A polynomial over F_p as coefficients, constant term first. */
export type FPoly = number[];

export function polyEval(f: readonly number[], x: number, p: number): number {
  let acc = 0;
  for (let i = f.length - 1; i >= 0; i--) acc = (acc * x + f[i]) % p;
  return fmod(acc, p);
}

export function polyDegree(f: readonly number[]): number {
  for (let i = f.length - 1; i >= 0; i--) if (f[i] !== 0) return i;
  return -1;
}

function polyAdd(a: readonly number[], b: readonly number[], p: number): FPoly {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => ((a[i] ?? 0) + (b[i] ?? 0)) % p);
}

export function polyMul(a: readonly number[], b: readonly number[], p: number): FPoly {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] = (out[i + j] + a[i] * b[j]) % p;
  return out;
}

/**
 * The unique polynomial of degree below n through n points with distinct x
 * (Lagrange interpolation), as coefficients.
 */
export function interpolate(points: ReadonlyArray<readonly [number, number]>, p: number): FPoly {
  let result: FPoly = [];
  for (let i = 0; i < points.length; i++) {
    let term: FPoly = [1];
    let denom = 1;
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      term = polyMul(term, [fmod(-points[j][0], p), 1], p);
      denom = fmul(denom, fsub(points[i][0], points[j][0], p), p);
    }
    const scale = fmul(fmod(points[i][1], p), finv(denom, p), p);
    result = polyAdd(result, term.map((c) => fmul(c, scale, p)), p);
  }
  return result;
}

/** Evaluate, at x, the polynomial of degree below n through the n given points, without finding coefficients. */
export function interpolateAt(points: ReadonlyArray<readonly [number, number]>, x: number, p: number): number {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    let num = 1;
    let den = 1;
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      num = fmul(num, fsub(x, points[j][0], p), p);
      den = fmul(den, fsub(points[i][0], points[j][0], p), p);
    }
    total = fadd(total, fmul(fmod(points[i][1], p), fmul(num, finv(den, p), p), p), p);
  }
  return total;
}

/** Number of roots of f in F_p, by trying every element. At most deg f unless f is zero. */
export function countRoots(f: readonly number[], p: number): number {
  let count = 0;
  for (let x = 0; x < p; x++) if (polyEval(f, x, p) === 0) count++;
  return count;
}
