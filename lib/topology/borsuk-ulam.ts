/**
 * Borsuk–Ulam in its two smallest cases. On a circle: any continuous function takes equal values at
 * some pair of opposite points. In the plane: any two finite point sets can be cut in half, both at
 * once, by one line (the discrete ham sandwich theorem).
 */
import type { Pt } from './plane-curves';

/**
 * Antipodal pairs with equal values for the periodic piecewise-linear function through `values`
 * at angles 2πk/n (n even). g(θ) = T(θ) − T(θ + π) is piecewise linear on the same nodes and
 * changes sign under θ ↦ θ + π, so it has a zero in [0, π]; the zeros are found exactly.
 * Returns angles in [0, π).
 */
export function antipodalMatches(values: readonly number[]): number[] {
  const n = values.length;
  if (n < 2 || n % 2) return [];
  const half = n / 2;
  const g = (k: number) => values[k % n] - values[(k + half) % n];
  const out: number[] = [];
  const step = (2 * Math.PI) / n;
  for (let k = 0; k < half; k++) {
    const g0 = g(k);
    const g1 = g(k + 1);
    if (g0 === 0) out.push(k * step);
    else if (g1 !== 0 && (g0 < 0) !== (g1 < 0)) out.push((k + g0 / (g0 - g1)) * step);
    else if (g1 === 0 && k + 1 === half && !out.length) out.push(Math.PI);
  }
  return out.map((a) => (a >= Math.PI ? a - Math.PI : a));
}

/** Value of the periodic piecewise-linear function at angle θ. */
export function periodicValue(values: readonly number[], theta: number): number {
  const n = values.length;
  const t = ((((theta / (2 * Math.PI)) % 1) + 1) % 1) * n;
  const k = Math.floor(t) % n;
  const f = t - Math.floor(t);
  return values[k] * (1 - f) + values[(k + 1) % n] * f;
}

/** A made-up smooth "temperature" profile: a few random Fourier modes, sampled at n angles. */
export function madeUpTemperatures(n: number, rand: () => number): number[] {
  const modes = Array.from({ length: 4 }, (_, k) => ({ k: k + 1, a: (rand() - 0.5) * (12 / (k + 1)), p: rand() * 2 * Math.PI }));
  const base = 10 + rand() * 12;
  return Array.from({ length: n }, (_, i) => {
    const th = (2 * Math.PI * i) / n;
    const v = base + modes.reduce((s, m) => s + m.a * Math.cos(m.k * th + m.p), 0);
    return Math.round(v * 10) / 10;
  });
}

export interface HamSandwichCut {
  /** Unit normal of the line. */
  normal: Pt;
  /** The line is {p : normal · p = offset}. */
  offset: number;
  /** Points of each set strictly on each side: [above, below] per set. */
  counts: [[number, number], [number, number]];
}

const proj = (n: Pt, p: Pt) => n[0] * p[0] + n[1] * p[1];

/** A median of the values: for an even count, the midpoint of the middle two. */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length;
  return m % 2 ? s[(m - 1) / 2] : (s[m / 2 - 1] + s[m / 2]) / 2;
}

/** Does the line {n · p = c} have at most half of each set strictly on each side? */
function bisects(sets: readonly (readonly Pt[])[], n: Pt, c: number, eps: number): [[number, number], [number, number]] | null {
  const counts = sets.map((set) => {
    let above = 0;
    let below = 0;
    for (const p of set) {
      const d = proj(n, p) - c;
      if (d > eps) above++;
      else if (d < -eps) below++;
    }
    return [above, below] as [number, number];
  }) as [[number, number], [number, number]];
  const ok = counts.every(([a, b], k) => a <= Math.floor(sets[k].length / 2) && b <= Math.floor(sets[k].length / 2));
  return ok ? counts : null;
}

/**
 * A line bisecting two finite point sets, found by turning a direction: for each direction take
 * the line through the median of set A, and watch how many of set B lie above minus below it. That
 * count changes sign when the direction turns by π, so somewhere it passes zero. Only the angles
 * where two points line up can change it, so all of those (and the gaps between them) are tried.
 * Returns null only if no bisector was found, which the theorem says cannot happen.
 */
export function hamSandwichCut(a: readonly Pt[], b: readonly Pt[]): HamSandwichCut | null {
  if (!a.length || !b.length) return null;
  const all = [...a, ...b];
  const scale = Math.max(1e-9, ...all.map((p) => Math.hypot(p[0], p[1])));
  const eps = 1e-9 * scale;
  const critical: number[] = [0];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const dx = all[j][0] - all[i][0];
      const dy = all[j][1] - all[i][1];
      if (dx === 0 && dy === 0) continue;
      // The normal is perpendicular to the segment: projections of i and j tie.
      let ang = Math.atan2(dx, -dy);
      ang = ((ang % Math.PI) + Math.PI) % Math.PI;
      critical.push(ang);
    }
  }
  critical.sort((x, y) => x - y);
  const candidates: number[] = [];
  for (let k = 0; k < critical.length; k++) {
    candidates.push(critical[k]);
    const next = k + 1 < critical.length ? critical[k + 1] : critical[0] + Math.PI;
    candidates.push((critical[k] + next) / 2);
  }
  const sets = [a, b] as const;
  for (const ang of candidates) {
    const n: Pt = [Math.cos(ang), Math.sin(ang)];
    const projA = a.map((p) => proj(n, p));
    const sortedA = [...projA].sort((x, y) => x - y);
    // Any offset between the two middle values of A bisects A; try the ends and the middle, and
    // also lines through points of B inside that range.
    const m = sortedA.length;
    const lo = m % 2 ? sortedA[(m - 1) / 2] : sortedA[m / 2 - 1];
    const hi = m % 2 ? lo : sortedA[m / 2];
    const offsets = [median(projA), lo, hi, ...b.map((p) => proj(n, p)).filter((v) => v >= lo - eps && v <= hi + eps)];
    for (const c of offsets) {
      const counts = bisects(sets, n, c, eps);
      if (counts) return { normal: n, offset: c, counts };
    }
  }
  return null;
}
