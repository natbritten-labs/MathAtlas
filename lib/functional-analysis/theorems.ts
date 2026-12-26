/** Limits for every sequence, humps that pile up, and a game that proves Baire's theorem. */

/** The least and greatest average over any window of n neighbours, for a pattern that repeats for ever, and where such windows start. */
export function windowRange(pattern: readonly number[], n: number): { from: number; to: number; low: number; high: number } {
  const L = pattern.length;
  const whole = Math.floor(n / L) * pattern.reduce((a, b) => a + b, 0);
  let [from, to, low, high] = [Infinity, -Infinity, 0, 0];
  for (let s = 0; s < L; s++) {
    let t = whole;
    for (let i = 0; i < n % L; i++) t += pattern[(s + i) % L];
    if (t / n < from) [from, low] = [t / n, s];
    if (t / n > to) [to, high] = [t / n, s];
  }
  return { from, to, low, high };
}
/** Blocks of 0s and 1s of lengths growth⁰, growth¹, growth² …: the windows never agree. */
export function growingBlocks(growth: number, length: number): number[] {
  const out: number[] = [];
  let size = 1;
  for (let bit = 0; out.length < length; bit = 1 - bit, size *= growth) for (let i = 0; i < Math.round(size) && out.length < length; i++) out.push(bit);
  return out;
}
/** Averages of the first n terms. */
export function runningMeans(list: readonly number[]): number[] {
  let s = 0;
  return list.map((v, i) => (s += v) / (i + 1));
}

/** Σ_{k≤n} 1⁄k, for n given as a power of two that may be far too large to write down. */
export function harmonicOfPower(log2n: number): number {
  if (log2n <= 12) {
    let s = 0;
    for (let k = Math.round(2 ** log2n); k >= 1; k--) s += 1 / k;
    return s;
  }
  return log2n * Math.LN2 + 0.5772156649015329;
}
/** The greatest height of 2 sin(Nx) Σ_{k≤n} sin(kx)⁄k, whatever n and N: twice the Gibbs–Wilbraham integral. */
export const HUMP_TOP = 2 * 1.8519370519824662;
/**
 * Fejér's hump, 2 sin(Nx) Σ_{k≤n} sin(kx)⁄k = Σ_{k≤n} [cos((N−k)x) − cos((N+k)x)]⁄k. It never rises above HUMP_TOP,
 * but half its Fourier series, added up at 0, is 1 + ½ + … + 1⁄n.
 */
export function humpAt(x: number, n: number, N: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += Math.sin(k * x) / k;
  return 2 * Math.sin(N * x) * s;
}
/** The m-th partial sum of its Fourier series at 0. */
export function humpSum(m: number, n: number, N: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += ((N - k <= m ? 1 : 0) - (N + k <= m ? 1 : 0)) / k;
  return s;
}
/** Places for humps of the given sizes so that no two share a frequency. */
export function placeHumps(sizes: readonly number[]): number[] {
  let top = 0;
  return sizes.map((n) => {
    const N = top + n + 1;
    top = N + n;
    return N;
  });
}

/** D_n(x) = sin((n+½)x) ⁄ sin(x⁄2): the weight with which the n-th partial sum at 0 looks at f. */
export const dirichlet = (n: number, x: number) => (Math.abs(Math.sin(x / 2)) < 1e-9 ? 2 * n + 1 : Math.sin((n + 0.5) * x) / Math.sin(x / 2));
export const fejer = (n: number, x: number) => (Math.abs(Math.sin(x / 2)) < 1e-9 ? n + 1 : (Math.sin(((n + 1) * x) / 2) / Math.sin(x / 2)) ** 2 / (n + 1));
/** (1⁄2π) ∫ f(x) K(x) dx over [−π, π], with f a curve on the grid. */
export function look(f: ArrayLike<number>, K: (x: number) => number): number {
  const parts = 16;
  const n = f.length;
  let s = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < parts; j++) s += f[i] * K(-Math.PI + (2 * Math.PI * (i + (j + 0.5) / parts)) / n);
  return s / (n * parts);
}
/** The Lebesgue constant: the greatest n-th partial sum at 0 of any function between −1 and 1. */
export function lebesgueConstant(n: number, parts = 4000): number {
  let s = 0;
  for (let i = 0; i < parts; i++) s += Math.abs(dirichlet(n, (Math.PI * (i + 0.5)) / parts));
  return s / parts;
}

/** 1⁄2, 1⁄3, 2⁄3, 1⁄4, 3⁄4 …: every fraction between 0 and 1, each once. */
export function fractions(count: number): [number, number][] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const out: [number, number][] = [];
  for (let q = 2; out.length < count; q++) for (let p = 1; p < q && out.length < count; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out;
}
/** A quarter of the interval about the place chosen, moved aside if it would hold the forbidden number. */
export function dodge(a: number, b: number, at: number, forbidden: number): [number, number] {
  const w = (b - a) / 4;
  let lo = Math.max(a, Math.min(b - w, at - w / 2));
  if (forbidden >= lo && forbidden <= lo + w) {
    const gap = w / 8;
    const [left, right] = [forbidden - gap - w, forbidden + gap];
    lo = left >= a && (at <= forbidden || right + w > b) ? left : right;
  }
  return [lo, lo + w];
}
/** The digits after the point that every number of the interval shares. */
export function sharedDigits(a: number, b: number): string {
  const [s, t] = [a.toFixed(15), b.toFixed(15)];
  let i = 0;
  while (i < s.length && s[i] === t[i]) i++;
  return s.slice(0, Math.max(2, i));
}
