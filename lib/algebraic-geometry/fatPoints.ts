/** Curves of degree d with prescribed multiplicities at given points: the expected number and the true one. */
const P = 67108859; // the largest prime below 2²⁶, so that products stay exact

const inverse = (v: number) => {
  let [r, b, k] = [1, v % P, P - 2];
  for (; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) r = (r * b) % P;
    b = (b * b) % P;
  }
  return r;
};
export const exponents = (d: number): [number, number][] => Array.from({ length: d + 1 }, (_, k) => Array.from({ length: k + 1 }, (__, j): [number, number] => [k - j, j])).flat();
const choose = (n: number, k: number) => {
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
};
/** One row for each Taylor coefficient that has to vanish. */
function conditions(points: readonly (readonly [number, number])[], times: readonly number[], d: number, power: (v: number, n: number) => number, times2: (a: number, b: number) => number): number[][] {
  const e = exponents(d);
  return points.flatMap(([x, y], k) => exponents(times[k] - 1).map(([a, b]) => e.map(([i, j]) => (i < a || j < b ? 0 : times2(times2(choose(i, a), choose(j, b)), times2(power(x, i - a), power(y, j - b)))))));
}
/** Whole-number coordinates; the rank is taken modulo a large prime, which can only make it smaller by a freak of chance. */
export function rankOf(points: readonly (readonly [number, number])[], times: readonly number[], d: number): number {
  const mod = (v: number) => ((v % P) + P) % P;
  const mul = (a: number, b: number) => (mod(a) * mod(b)) % P;
  const m = conditions(points, times, d, (v, n) => {
    let r = 1;
    for (let i = 0; i < n; i++) r = mul(r, v);
    return r;
  }, mul);
  const cols = ((d + 1) * (d + 2)) / 2;
  let r = 0;
  for (let c = 0; c < cols && r < m.length; c++) {
    const k = m.findIndex((row, i) => i >= r && row[c] !== 0);
    if (k < 0) continue;
    [m[r], m[k]] = [m[k], m[r]];
    const v = inverse(m[r][c]);
    for (let i = r + 1; i < m.length; i++) {
      if (!m[i][c]) continue;
      const f = P - ((m[i][c] * v) % P);
      for (let j = c; j < cols; j++) m[i][j] = (m[i][j] + ((f * m[r][j]) % P)) % P;
    }
    r++;
  }
  return r;
}
export interface FatReport {
  conditions: number;
  /** Dimension of the space of all equations of degree d. */
  all: number;
  /** What is left if every condition counts, and what is really left. */
  expected: number;
  actual: number;
}
export function fatReport(points: readonly (readonly [number, number])[], times: readonly number[], d: number): FatReport {
  const all = ((d + 1) * (d + 2)) / 2;
  const n = times.reduce((s, m) => s + (m * (m + 1)) / 2, 0);
  return { conditions: n, all, expected: Math.max(0, all - n), actual: all - rankOf(points, times, d) };
}
export const realConditions = (points: readonly (readonly [number, number])[], times: readonly number[], d: number) => conditions(points, times, d, (v, n) => v ** n, (a, b) => a * b);
