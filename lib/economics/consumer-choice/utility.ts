/**
 * Utility functions for two goods, their marginal rates of substitution and
 * their indifference curves. Utility is ordinal: only the ranking of bundles
 * matters, so any increasing transformation of these functions describes the
 * same tastes, the same indifference curves and the same choices.
 */

export type Preference =
  /** U = x^a · y^(1−a): the buyer spends the share a of income on x */
  | { kind: 'cobb-douglas'; a: number }
  /** U = a·x + b·y: one unit of x is worth a/b units of y, always */
  | { kind: 'substitutes'; a: number; b: number }
  /** U = min(x/a, y/b): the goods are only useful in the fixed ratio a : b */
  | { kind: 'complements'; a: number; b: number }
  /** U = a·√x + y: no income effect on x once the buyer can afford its preferred amount */
  | { kind: 'quasilinear'; a: number }
  /** U = (a·x^ρ + (1−a)·y^ρ)^(1/ρ) with ρ = 1 − 1/σ: σ is the elasticity of substitution */
  | { kind: 'ces'; a: number; sigma: number }
  /**
   * U = y − e^(−s(x + y − C)) / s. A staple x (rice) and a food the buyer
   * prefers, y (meat), each giving one unit of the C calories needed;
   * eating less than C hurts sharply, the more so the larger the strength s.
   * Rice is an inferior good here, and for strong enough s a Giffen good.
   */
  | { kind: 'subsistence'; calories: number; strength: number };

export type PreferenceKind = Preference['kind'];

const SIGMA_ONE = 1e-6;

/** U(x, y) */
export function utility(pref: Preference, x: number, y: number): number {
  switch (pref.kind) {
    case 'cobb-douglas':
      return Math.pow(x, pref.a) * Math.pow(y, 1 - pref.a);
    case 'substitutes':
      return pref.a * x + pref.b * y;
    case 'complements':
      return Math.min(x / pref.a, y / pref.b);
    case 'quasilinear':
      return pref.a * Math.sqrt(Math.max(0, x)) + y;
    case 'ces': {
      if (Math.abs(pref.sigma - 1) < SIGMA_ONE) return utility({ kind: 'cobb-douglas', a: pref.a }, x, y);
      const rho = 1 - 1 / pref.sigma;
      if (rho < 0 && (x <= 0 || y <= 0)) return 0;
      return Math.pow(pref.a * Math.pow(x, rho) + (1 - pref.a) * Math.pow(y, rho), 1 / rho);
    }
    case 'subsistence': {
      const s = pref.strength;
      return y - Math.exp(-s * (x + y - pref.calories)) / s;
    }
  }
}

/**
 * Marginal rate of substitution MRS = MUx / MUy: how many units of y the
 * buyer would give up for one more unit of x and feel no worse off. It is
 * minus the slope of the indifference curve. For perfect complements it is
 * Infinity on the vertical arm, 0 on the horizontal arm and NaN at the kink.
 */
export function mrs(pref: Preference, x: number, y: number): number {
  switch (pref.kind) {
    case 'cobb-douglas':
      return (pref.a / (1 - pref.a)) * (y / x);
    case 'substitutes':
      return pref.a / pref.b;
    case 'complements': {
      const gap = x / pref.a - y / pref.b;
      if (Math.abs(gap) < 1e-9 * Math.max(1, Math.abs(x / pref.a))) return NaN;
      return gap < 0 ? Infinity : 0;
    }
    case 'quasilinear':
      return pref.a / (2 * Math.sqrt(x));
    case 'ces':
      if (Math.abs(pref.sigma - 1) < SIGMA_ONE) return (pref.a / (1 - pref.a)) * (y / x);
      return (pref.a / (1 - pref.a)) * Math.pow(y / x, 1 / pref.sigma);
    case 'subsistence': {
      const e = Math.exp(-pref.strength * (x + y - pref.calories));
      return e / (1 + e);
    }
  }
}

/** Marginal utilities [∂U/∂x, ∂U/∂y], by central differences (exact enough for readouts). */
export function marginalUtilities(pref: Preference, x: number, y: number): [number, number] {
  const h = 1e-5 * Math.max(1, Math.abs(x), Math.abs(y));
  const xl = Math.max(0, x - h);
  const yl = Math.max(0, y - h);
  return [
    (utility(pref, x + h, y) - utility(pref, xl, y)) / (x + h - xl),
    (utility(pref, x, y + h) - utility(pref, x, yl)) / (y + h - yl),
  ];
}

/**
 * The y that puts (x, y) on the indifference curve of level u, or NaN where
 * the curve has no point above x with y ≥ 0 (or, for complements, where the
 * curve is vertical: use `indifferenceCurve` to draw those).
 */
export function indifferenceY(pref: Preference, u: number, x: number): number {
  switch (pref.kind) {
    case 'cobb-douglas':
      return x > 0 ? Math.pow(u / Math.pow(x, pref.a), 1 / (1 - pref.a)) : NaN;
    case 'substitutes': {
      const y = (u - pref.a * x) / pref.b;
      return y >= 0 ? y : NaN;
    }
    case 'complements':
      return x >= pref.a * u ? pref.b * u : NaN;
    case 'quasilinear': {
      const y = u - pref.a * Math.sqrt(x);
      return y >= 0 ? y : NaN;
    }
    case 'ces': {
      if (Math.abs(pref.sigma - 1) < SIGMA_ONE) return indifferenceY({ kind: 'cobb-douglas', a: pref.a }, u, x);
      const rho = 1 - 1 / pref.sigma;
      const inner = (Math.pow(u, rho) - pref.a * Math.pow(x, rho)) / (1 - pref.a);
      if (!(inner > 0)) return NaN;
      const y = Math.pow(inner, 1 / rho);
      return Number.isFinite(y) && y >= 0 ? y : NaN;
    }
    case 'subsistence': {
      // U is increasing in y, so bisect
      const g = (y: number) => utility(pref, x, y) - u;
      if (g(0) > 0) return NaN;
      let lo = 0;
      let hi = Math.max(1, u + 1);
      while (g(hi) < 0) hi *= 2;
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2;
        if (g(mid) < 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
  }
}

/**
 * Points along the indifference curve of level u inside [0, xMax] × [0, yCap],
 * sampled more densely near the y-axis where convex curves are steep. Points
 * above yCap are clamped to it, so the curve leaves through the top.
 */
export function indifferenceCurve(
  pref: Preference,
  u: number,
  xMax: number,
  yCap: number,
  n = 240
): [number, number][] {
  if (pref.kind === 'complements') {
    return [
      [pref.a * u, yCap],
      [pref.a * u, pref.b * u],
      [xMax, pref.b * u],
    ];
  }
  const pts: [number, number][] = [];
  let entered = false;
  let lastX = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = xMax * (pref.kind === 'substitutes' ? t : t * t);
    const y = indifferenceY(pref, u, x);
    if (!Number.isFinite(y)) {
      if (!entered) continue;
      // the curve reaches the x-axis between lastX and x: find where
      let lo = lastX;
      let hi = x;
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (Number.isFinite(indifferenceY(pref, u, mid))) lo = mid;
        else hi = mid;
      }
      pts.push([lo, Math.max(0, indifferenceY(pref, u, lo))]);
      break;
    }
    if (y > yCap) {
      // before the curve comes into view keep only the latest clamped point
      if (!entered) pts.splice(0, pts.length, [x, yCap]);
      continue;
    }
    entered = true;
    lastX = x;
    pts.push([x, y]);
  }
  return pts;
}

/**
 * Utility levels for an indifference map: the utilities of `count` bundles
 * evenly spaced along the ray from the origin to (xMax, yMax), skipping the
 * ends, so the curves spread across the chart for any preference.
 */
export function mapLevels(pref: Preference, xMax: number, yMax: number, count: number): number[] {
  const levels: number[] = [];
  for (let k = 1; k <= count; k++) {
    const t = k / (count + 1);
    levels.push(utility(pref, t * xMax, t * yMax));
  }
  return levels;
}
