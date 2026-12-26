/**
 * Scaling laws: fitting loss = E + A·N^(−α) to measured runs, and the compute-optimal trade between parameters and
 * training tokens under the law L(N, D) = E + A/N^α + B/D^β of Hoffmann and others (2022).
 */

export interface PowerFit {
  E: number;
  A: number;
  alpha: number;
  predict: (n: number) => number;
}

/** Least squares of log(L − E) against log N for a given floor E. */
function fitGivenFloor(points: readonly (readonly [number, number])[], E: number): { A: number; alpha: number; sse: number } | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [n, l] of points) {
    if (l - E <= 0) return null;
    xs.push(Math.log(n));
    ys.push(Math.log(l - E));
  }
  const k = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / k;
  const my = ys.reduce((s, y) => s + y, 0) / k;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < k; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const A = Math.exp(my - slope * mx);
  const alpha = -slope;
  let sse = 0;
  for (const [n, l] of points) sse += (E + A * n ** -alpha - l) ** 2;
  return { A, alpha, sse };
}

/**
 * Fit loss = E + A·N^(−α) to (N, loss) points, with the floor E searched on a fine grid below the smallest loss
 * (E ≥ 0). With `floor` given, E is fixed instead.
 */
export function fitPowerLaw(points: readonly (readonly [number, number])[], floor?: number): PowerFit {
  if (points.length < 2) throw new Error('need at least two points');
  const lowest = Math.min(...points.map((p) => p[1]));
  let best: { E: number; A: number; alpha: number; sse: number } | null = null;
  const candidates = floor !== undefined ? [floor] : Array.from({ length: 400 }, (_, i) => (lowest * i) / 400);
  for (const E of candidates) {
    const f = fitGivenFloor(points, E);
    if (f && (!best || f.sse < best.sse)) best = { E, ...f };
  }
  if (!best) throw new Error('no fit');
  const { E, A, alpha } = best;
  return { E, A, alpha, predict: (n) => E + A * n ** -alpha };
}

export interface ChinchillaLaw {
  name: string;
  E: number;
  A: number;
  B: number;
  alpha: number;
  beta: number;
  source: string;
}

/**
 * The fitted law of Hoffmann and others (2022, approach 3) and the refit of the same data by Besiroglu, Erdil, Barnett
 * and You (2024, table 1), loss in nats per token. Retrieved 2026-12-25 from arXiv 2404.10102v2, table 1.
 */
export const LAWS: readonly ChinchillaLaw[] = [
  { name: 'Hoffmann and others, 2022', E: 1.6934, A: 406.4, B: 410.7, alpha: 0.3392, beta: 0.2849, source: 'arXiv 2203.15556' },
  { name: 'Besiroglu and others, 2024', E: 1.8172, A: 482.01, B: 2085.43, alpha: 0.3478, beta: 0.3658, source: 'arXiv 2404.10102' },
];

export function chinchillaLoss(law: ChinchillaLaw, n: number, d: number): number {
  return law.E + law.A / n ** law.alpha + law.B / d ** law.beta;
}

/**
 * The parameter count that minimises loss for compute C, with D = C / 6N training tokens. Setting the derivative of
 * A·N^(−α) + B·(C/6N)^(−β) to zero gives N = G·(C/6)^(β/(α+β)) with G = (αA / βB)^(1/(α+β)).
 */
export function optimalParameters(law: ChinchillaLaw, compute: number): number {
  const G = ((law.alpha * law.A) / (law.beta * law.B)) ** (1 / (law.alpha + law.beta));
  return G * (compute / 6) ** (law.beta / (law.alpha + law.beta));
}
