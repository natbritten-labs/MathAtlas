/** Solutions built from products: a box heated on one side, a square drum's still lines, and a ball that rings. */

/** The first `terms` sine amounts of a curve on [0, 1] that is zero at both ends. */
export function sineAmounts(f: ArrayLike<number>, terms: number): number[] {
  const n = f.length - 1;
  return Array.from({ length: terms }, (_, k) => {
    let s = 0;
    for (let i = 1; i < n; i++) s += f[i] * Math.sin((Math.PI * (k + 1) * i) / n);
    return (2 * s) / n;
  });
}
/** sinh(a)/sinh(b) for 0 ≤ a ≤ b, without overflow. */
const share = (a: number, b: number) => (Math.exp(a - b) * (1 - Math.exp(-2 * a))) / (1 - Math.exp(-2 * b));
/** The temperature in a box of width 1 and height `h`, cold on three sides, whose top has the given sine amounts: Σ bₖ sin(kπx) sinh(kπy)/sinh(kπh). */
export function boxHeat(amounts: readonly number[], h: number, x: number, y: number): number {
  let s = 0;
  for (let k = 1; k <= amounts.length; k++) if (amounts[k - 1]) s += amounts[k - 1] * Math.sin(k * Math.PI * x) * share(k * Math.PI * y, k * Math.PI * h);
  return s;
}

/** Pairs (m, n) with m² + n² = total: the modes of a square drum that sound the same note. */
export function pairsOf(total: number): [number, number][] {
  const out: [number, number][] = [];
  for (let m = 1; m * m < total; m++) {
    const n = Math.round(Math.sqrt(total - m * m));
    if (n >= 1 && m * m + n * n === total) out.push([m, n]);
  }
  return out;
}
/** The place of a note among all modes of the square, counting each mode: how many lie strictly below, plus one. */
export function rank(total: number): number {
  let c = 1;
  for (let m = 1; m * m < total; m++) for (let n = 1; m * m + n * n < total; n++) c++;
  return c;
}
/** Regions into which the still lines cut the square: neighbours of the same sign are joined on a grid of n × n cells. */
export function regions(value: ArrayLike<number>, n: number): { count: number; label: Int32Array } {
  const label = new Int32Array(n * n).fill(-1);
  let count = 0;
  const stack: number[] = [];
  for (let s = 0; s < n * n; s++) {
    if (label[s] >= 0) continue;
    stack.push(s);
    label[s] = count;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % n;
      for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n])
        if (j >= 0 && j < n * n && label[j] < 0 && value[j] > 0 === value[i] > 0) {
          label[j] = count;
          stack.push(j);
        }
    }
    count++;
  }
  return { count, label };
}

/** Legendre polynomials P₀ … P_top at x. */
export function legendre(top: number, x: number): Float64Array {
  const p = new Float64Array(top + 1);
  p[0] = 1;
  if (top > 0) p[1] = x;
  for (let l = 1; l < top; l++) p[l + 1] = ((2 * l + 1) * x * p[l] - l * p[l - 1]) / (l + 1);
  return p;
}
const TOP = 70;
const WIDTH = 0.045;
/**
 * A ball struck at one point at time 0: the height of its surface at each of `n` equal steps of angle from the blow. Mode l has 2l + 1 shapes and the frequency
 * √(l(l + 1)). The blow is a small bell rather than a point, so that 70 modes are plenty.
 */
export function ballProfile(n: number): (t: number) => Float64Array {
  const table = Array.from({ length: n + 1 }, (_, i) => legendre(TOP, Math.cos((Math.PI * i) / n)));
  const amount = Array.from({ length: TOP + 1 }, (_, l) => ((2 * l + 1) / (4 * Math.PI)) * Math.exp(-l * (l + 1) * WIDTH * WIDTH) * 0.05);
  return (t) => {
    const now = amount.map((a, l) => (l ? a * Math.cos(Math.sqrt(l * (l + 1)) * t) : 0));
    return Float64Array.from(table, (p) => now.reduce((s, a, l) => s + a * p[l], 0));
  };
}
