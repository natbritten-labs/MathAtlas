/**
 * Angular momentum: spherical harmonics, the matrices of Lx, Ly and Lz (units of ħ), and what a
 * measurement along a tilted axis gives.
 */

/** Associated Legendre function without the (−1)^m phase, times the norm that makes Y a unit function. */
export function thetaPart(l: number, m: number, cosTheta: number): number {
  const am = Math.abs(m);
  if (am > l) return 0;
  const c = Math.max(-1, Math.min(1, cosTheta));
  const s = Math.sqrt(1 - c * c);
  // P̄_mm, then upward in l; normalised at every step so nothing overflows.
  let pmm = Math.sqrt(1 / (4 * Math.PI));
  for (let k = 1; k <= am; k++) pmm *= s * Math.sqrt((2 * k + 1) / (2 * k));
  if (l === am) return pmm;
  let prev = pmm;
  let cur = c * Math.sqrt(2 * am + 3) * pmm;
  for (let k = am + 2; k <= l; k++) {
    const a = Math.sqrt((4 * k * k - 1) / (k * k - am * am));
    const b = Math.sqrt(((k - 1) ** 2 - am * am) / (4 * (k - 1) ** 2 - 1));
    [prev, cur] = [cur, a * (c * cur - b * prev)];
  }
  return cur;
}

/** Y_lm(θ, φ) with the usual (−1)^m for m > 0, as [re, im]. */
export function sphericalHarmonic(l: number, m: number, cosTheta: number, phi: number): [number, number] {
  const p = thetaPart(l, m, cosTheta) * (m > 0 && m % 2 !== 0 ? -1 : 1);
  return [p * Math.cos(m * phi), p * Math.sin(m * phi)];
}

/** The real combination chemists draw: cos|m|φ for m > 0, sin|m|φ for m < 0. */
export function realHarmonic(l: number, m: number, cosTheta: number, phi: number): number {
  const p = thetaPart(l, m, cosTheta);
  if (m === 0) return p;
  return Math.SQRT2 * p * (m > 0 ? Math.cos(m * phi) : Math.sin(-m * phi));
}

export type Matrix = { re: number[][]; im: number[][] };

const zeros = (n: number) => Array.from({ length: n }, () => new Array<number>(n).fill(0));

/** Lx, Ly, Lz for total j (integer or half-integer), rows and columns ordered m = j, j − 1, …, −j. */
export function angularMatrices(j: number): { x: Matrix; y: Matrix; z: Matrix } {
  const n = Math.round(2 * j + 1);
  const x = { re: zeros(n), im: zeros(n) };
  const y = { re: zeros(n), im: zeros(n) };
  const z = { re: zeros(n), im: zeros(n) };
  for (let i = 0; i < n; i++) {
    const m = j - i;
    z.re[i][i] = m;
    if (i > 0) {
      // ⟨m+1|L₊|m⟩
      const up = Math.sqrt(j * (j + 1) - m * (m + 1));
      x.re[i - 1][i] = x.re[i][i - 1] = up / 2;
      y.im[i - 1][i] = -up / 2;
      y.im[i][i - 1] = up / 2;
    }
  }
  return { x, y, z };
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  const n = a.re.length;
  const out = { re: zeros(n), im: zeros(n) };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        out.re[i][j] += a.re[i][k] * b.re[k][j] - a.im[i][k] * b.im[k][j];
        out.im[i][j] += a.re[i][k] * b.im[k][j] + a.im[i][k] * b.re[k][j];
      }
  return out;
}

const factorial = (n: number) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};

/** Wigner's d-matrix element d^j_{m′m}(β), from his sum. Good for the small j used here. */
export function wignerD(j: number, mp: number, m: number, beta: number): number {
  const c = Math.cos(beta / 2);
  const s = Math.sin(beta / 2);
  const a = Math.round(j + mp);
  const b = Math.round(j - mp);
  const p = Math.round(j + m);
  const q = Math.round(j - m);
  const pre = Math.sqrt(factorial(a) * factorial(b) * factorial(p) * factorial(q));
  let sum = 0;
  for (let k = Math.max(0, Math.round(m - mp)); k <= Math.min(p, b); k++) {
    const e = Math.round(mp - m) + k;
    const sign = e % 2 === 0 ? 1 : -1;
    sum += (sign * c ** (Math.round(2 * j) - e - k) * s ** (e + k)) / (factorial(p - k) * factorial(k) * factorial(e) * factorial(b - k));
  }
  return pre * sum;
}

/**
 * Probabilities of the results m′ = j, …, −j when a particle prepared with component m along one
 * axis is measured along another, tilted by β.
 */
export function tiltedResults(j: number, m: number, beta: number): number[] {
  const n = Math.round(2 * j + 1);
  return Array.from({ length: n }, (_, i) => wignerD(j, j - i, m, beta) ** 2);
}
