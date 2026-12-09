/** Complex numbers in double precision, for roots and closed forms. */

export interface Complex {
  re: number;
  im: number;
}

export const C = (re: number, im = 0): Complex => ({ re, im });
const ZERO_C: Complex = { re: 0, im: 0 };
const ONE_C: Complex = { re: 1, im: 0 };

export const cadd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const csub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cmul = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const cscale = (a: Complex, s: number): Complex => ({ re: a.re * s, im: a.im * s });
export const cconj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const cabs = (a: Complex): number => Math.hypot(a.re, a.im);
export const carg = (a: Complex): number => Math.atan2(a.im, a.re);

export function cdiv(a: Complex, b: Complex): Complex {
  // Smith's algorithm, to avoid overflow for large or small b.
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    if (b.re === 0 && b.im === 0) return { re: NaN, im: NaN };
    const r = b.im / b.re;
    const d = b.re + b.im * r;
    return { re: (a.re + a.im * r) / d, im: (a.im - a.re * r) / d };
  }
  const r = b.re / b.im;
  const d = b.re * r + b.im;
  return { re: (a.re * r + a.im) / d, im: (a.im * r - a.re) / d };
}

/** zⁿ for a non-negative integer n, by repeated squaring (exact pattern for small n, stable for large). */
export function cpow(z: Complex, n: number): Complex {
  let result = ONE_C;
  let base = z;
  let e = Math.floor(n);
  while (e > 0) {
    if (e & 1) result = cmul(result, base);
    base = cmul(base, base);
    e = Math.floor(e / 2);
  }
  return result;
}

/** p(z) for a polynomial with float coefficients (constant term first). */
export function cpolyEval(p: readonly number[], z: Complex): Complex {
  let s = ZERO_C;
  for (let i = p.length - 1; i >= 0; i--) s = cadd(cmul(s, z), C(p[i]));
  return s;
}

/** Solve the square complex system A x = b by Gaussian elimination with partial pivoting. */
export function csolve(A: Complex[][], b: Complex[]): Complex[] {
  const n = b.length;
  const M = A.map((row, i) => [...row.map((z) => ({ ...z })), { ...b[i] }]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (cabs(M[r][col]) > cabs(M[piv][col])) piv = r;
    [M[col], M[piv]] = [M[piv], M[col]];
    const d = M[col][col];
    if (cabs(d) === 0) throw new Error('Singular system');
    for (let r = col + 1; r < n; r++) {
      const f = cdiv(M[r][col], d);
      if (f.re === 0 && f.im === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] = csub(M[r][c], cmul(f, M[col][c]));
    }
  }
  const x: Complex[] = new Array(n).fill(ZERO_C);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s = csub(s, cmul(M[r][c], x[c]));
    x[r] = cdiv(s, M[r][r]);
  }
  return x;
}

export function formatComplex(z: Complex, digits = 4): string {
  // Snap parts within rounding error of an integer (or of 0), so 1.0000000000002 prints as 1, not 1.000.
  const snap = (x: number) => {
    if (Math.abs(x) < 10 ** -digits) return 0;
    const k = Math.round(x);
    return Math.abs(x - k) < 1e-9 * Math.max(1, Math.abs(x)) ? k : x;
  };
  const re = snap(z.re);
  const im = snap(z.im);
  const f = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(digits)).replace('-', '−');
  if (im === 0) return f(re);
  const imPart = Math.abs(im) === 1 ? 'i' : `${f(Math.abs(im))}i`;
  if (re === 0) return im < 0 ? `−${imPart}` : imPart;
  return `${f(re)} ${im < 0 ? '−' : '+'} ${imPart}`;
}
