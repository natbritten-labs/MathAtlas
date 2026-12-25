/** Exact whole numbers and fractions, and how to print them. Counts in this module are BigInt throughout. */

const FACTORIALS: bigint[] = [BigInt(1)];
export function factorial(n: number): bigint {
  if (n < 0) return BigInt(0);
  for (let k = FACTORIALS.length; k <= n; k++) FACTORIALS.push(FACTORIALS[k - 1] * BigInt(k));
  return FACTORIALS[n];
}

export function binomial(n: number, k: number): bigint {
  if (k < 0 || n < 0 || k > n) return BigInt(0);
  const m = Math.min(k, n - k);
  let c = BigInt(1);
  for (let i = 1; i <= m; i++) c = (c * BigInt(n - m + i)) / BigInt(i);
  return c;
}

export function multinomial(parts: readonly number[]): bigint {
  let c = BigInt(1);
  let n = 0;
  for (const p of parts) c *= binomial((n += p), p);
  return c;
}

export const catalan = (n: number): bigint => (n < 0 ? BigInt(0) : binomial(2 * n, n) / BigInt(n + 1));

export const bigGcd = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < BigInt(0) ? -a : a, b < BigInt(0) ? -b : b];
  while (y) [x, y] = [y, x % y];
  return x;
};

/** The determinant of a matrix of whole numbers, by Bareiss's elimination, in which every division is exact. */
export function determinant(matrix: readonly (readonly bigint[])[]): bigint {
  const a = matrix.map((r) => [...r]);
  const n = a.length;
  let sign = BigInt(1);
  let last = BigInt(1);
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === BigInt(0)) {
      const swap = a.findIndex((r, i) => i > k && r[k] !== BigInt(0));
      if (swap < 0) return BigInt(0);
      [a[k], a[swap]] = [a[swap], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / last;
    last = a[k][k];
  }
  return n ? sign * a[n - 1][n - 1] : BigInt(1);
}

/** log₁₀ of a positive whole number of any size. */
export function log10Big(n: bigint): number {
  const s = (n < BigInt(0) ? -n : n).toString();
  return s.length - 1 + Math.log10(Number(`${s[0]}.${s.slice(1, 17) || '0'}`));
}

/** The number of digits of a whole number. */
export const digits = (n: bigint): number => (n < BigInt(0) ? -n : n).toString().length;

/** a ÷ b as an ordinary number, however large both are. */
export function ratio(a: bigint, b: bigint): number {
  if (b === BigInt(0)) return NaN;
  if (a === BigInt(0)) return 0;
  const negative = a < BigInt(0) !== b < BigInt(0);
  const [x, y] = [a < BigInt(0) ? -a : a, b < BigInt(0) ? -b : b];
  const shift = Math.max(0, 20 - (x.toString().length - y.toString().length));
  const q = Number((x * BigInt(10) ** BigInt(shift)) / y) / 10 ** Math.min(shift, 300) / 10 ** Math.max(0, shift - 300);
  return negative ? -q : q;
}

/** 1,234,567 in full while it is short, then 1.23 × 10^{45} (rendered by MathText). */
export function show(n: bigint | number, longest = 15): string {
  const b = BigInt(n);
  const s = (b < BigInt(0) ? -b : b).toString();
  const sign = b < BigInt(0) ? '−' : '';
  if (s.length <= longest) return sign + s.replace(/\B(?=(\d{3})+$)/g, ',');
  let mantissa = Number(`${s[0]}.${s.slice(1, 12)}`).toFixed(2);
  let e = s.length - 1;
  if (mantissa === '10.00') [mantissa, e] = ['1.00', e + 1];
  return `${sign}${mantissa} × 10^{${e}}`;
}

export const full = (n: bigint | number): string => show(n, Infinity);

export interface Frac {
  n: bigint;
  d: bigint;
}
export const frac = (n: bigint | number, d: bigint | number = BigInt(1)): Frac => {
  let [a, b] = [BigInt(n), BigInt(d)];
  if (b === BigInt(0)) throw new RangeError('division by zero');
  if (b < BigInt(0)) [a, b] = [-a, -b];
  const g = bigGcd(a, b) || BigInt(1);
  return { n: a / g, d: b / g };
};
export const fadd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fsub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const fmul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const fdiv = (a: Frac, b: Frac): Frac => frac(a.n * b.d, a.d * b.n);

/**
 * The kernel of a matrix of fractions: a basis of the solutions of M x = 0, each scaled to whole
 * numbers without a common factor.
 */
export function kernel(matrix: readonly (readonly Frac[])[], columns: number): bigint[][] {
  const a = matrix.map((r) => [...r]);
  const pivots: number[] = [];
  let row = 0;
  for (let c = 0; c < columns && row < a.length; c++) {
    const p = a.findIndex((r, i) => i >= row && r[c].n !== BigInt(0));
    if (p < 0) continue;
    [a[row], a[p]] = [a[p], a[row]];
    const inv = a[row][c];
    a[row] = a[row].map((v) => fdiv(v, inv));
    for (let i = 0; i < a.length; i++) {
      if (i === row || a[i][c].n === BigInt(0)) continue;
      const by = a[i][c];
      a[i] = a[i].map((v, j) => (a[row][j].n === BigInt(0) ? v : fsub(v, fmul(by, a[row][j]))));
    }
    pivots.push(c);
    row++;
  }
  const basis: bigint[][] = [];
  for (let free = 0; free < columns; free++) {
    if (pivots.includes(free)) continue;
    const v: Frac[] = Array.from({ length: columns }, () => frac(0));
    v[free] = frac(1);
    pivots.forEach((c, i) => (v[c] = frac(-a[i][free].n, a[i][free].d)));
    const lcm = v.reduce((l, f) => (l * f.d) / bigGcd(l, f.d), BigInt(1));
    const whole = v.map((f) => (f.n * lcm) / f.d);
    const g = whole.reduce((x, y) => bigGcd(x, y), BigInt(0)) || BigInt(1);
    basis.push(whole.map((x) => x / g));
  }
  return basis;
}
