/**
 * Samuelson's (1939) multiplier–accelerator model, from a suggestion by his
 * teacher Alvin Hansen. Income Yₜ is government spending G plus consumption
 * plus investment. Households consume a fraction c (the marginal propensity
 * to consume) of last period's income, and firms invest in proportion v (the
 * accelerator) to the growth of consumption:
 *
 *   Cₜ = c·Yₜ₋₁,   Iₜ = v·(Cₜ − Cₜ₋₁),   Yₜ = G + Cₜ + Iₜ
 *
 * so Yₜ = c(1 + v)·Yₜ₋₁ − cv·Yₜ₋₂ + G, a second-order difference equation
 * whose steady state is the Keynesian multiplier, Y* = G/(1 − c). The roots
 * of λ² − c(1 + v)λ + cv = 0 decide how income approaches it.
 */

export type MARegion = 'monotone' | 'damped' | 'explosive-oscillation' | 'explosive';

export const REGION_LABEL: Record<MARegion, string> = {
  monotone: 'Smooth approach',
  damped: 'Damped cycles',
  'explosive-oscillation': 'Explosive cycles',
  explosive: 'Runaway growth',
};

export interface Complex {
  re: number;
  im: number;
}

/** The two roots of λ² − c(1 + v)λ + cv = 0, the larger real part first. */
export function characteristicRoots(c: number, v: number): [Complex, Complex] {
  const sum = c * (1 + v);
  const product = c * v;
  const disc = sum * sum - 4 * product;
  if (disc >= 0) {
    const r = Math.sqrt(disc);
    return [
      { re: (sum + r) / 2, im: 0 },
      { re: (sum - r) / 2, im: 0 },
    ];
  }
  const r = Math.sqrt(-disc) / 2;
  return [
    { re: sum / 2, im: r },
    { re: sum / 2, im: -r },
  ];
}

/** Roots are complex, so income cycles, when c < 4v/(1 + v)². */
export function oscillationBoundary(v: number): number {
  return (4 * v) / ((1 + v) * (1 + v));
}

/**
 * Which of Samuelson's four regions (c, v) falls in. The product of the
 * roots is cv, so the motion dies away when cv < 1 and grows when cv > 1;
 * with c < 1 real roots are both positive, so they cannot change sign.
 */
export function classify(c: number, v: number): MARegion {
  const complex = c < oscillationBoundary(v);
  const stable = c * v < 1;
  if (complex) return stable ? 'damped' : 'explosive-oscillation';
  return stable ? 'monotone' : 'explosive';
}

/** The size of the dominant root: how much a deviation from Y* grows (> 1) or shrinks (< 1) per period. */
export function dominantModulus(c: number, v: number): number {
  const [a, b] = characteristicRoots(c, v);
  return Math.max(Math.hypot(a.re, a.im), Math.hypot(b.re, b.im));
}

/** Periods per full cycle when the roots are complex, otherwise Infinity. */
export function cyclePeriod(c: number, v: number): number {
  const [root] = characteristicRoots(c, v);
  if (root.im === 0) return Infinity;
  return (2 * Math.PI) / Math.atan2(root.im, root.re);
}

export function steadyState(c: number, G: number): number {
  return G / (1 - c);
}

export interface MAPeriod {
  Y: number;
  C: number;
  I: number;
  G: number;
}

/**
 * Income period by period. `G` may be a number or a function of the period
 * (to model one-off or permanent changes); the economy starts with
 * `initialIncome` in the two periods before the first, so starting at Y*
 * shows a resting economy and starting at 0 reproduces Samuelson's tables.
 */
export function simulate(
  c: number,
  v: number,
  periods: number,
  { G = 1, initialIncome = 0 }: { G?: number | ((t: number) => number); initialIncome?: number } = {}
): MAPeriod[] {
  const g = typeof G === 'number' ? () => G : G;
  const out: MAPeriod[] = [];
  let y1 = initialIncome;
  let cPrev = c * initialIncome;
  for (let t = 1; t <= periods; t++) {
    const C = c * y1;
    const I = v * (C - cPrev);
    const Gt = g(t);
    const Y = Gt + C + I;
    out.push({ Y, C, I, G: Gt });
    cPrev = C;
    y1 = Y;
  }
  return out;
}
