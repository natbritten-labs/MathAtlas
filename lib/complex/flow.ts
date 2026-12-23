/**
 * Ideal flow past a cylinder and past everything a conformal map can turn a cylinder into:
 * Joukowsky's aerofoils, and any shape the reader draws (by the numerical Riemann map).
 */
import { abs, add, cx, div, exp, log, mul, polar, scale, sqrt, sub, TAU, type Complex } from './arithmetic';
import { innerPoint, riemannMap } from './zipper';

/**
 * Flow outside a body, described by a map from the outside of the unit circle: far away the map is
 * z ≈ size·ζ. The stream has speed 1 and comes in at angle `alpha`; `gamma` is the clockwise
 * circulation (positive gamma lifts).
 */
export interface Body {
  /** ζ, |ζ| ≥ 1 → z. */
  toPlane: (zeta: Complex) => Complex;
  /** z outside the body → ζ. */
  toCircle: (z: Complex) => Complex;
  /** dz/dζ. */
  slope: (zeta: Complex) => Complex;
  /** Leading coefficient of the map at infinity, as a positive number: the equivalent cylinder's radius. */
  size: number;
  outline: Complex[];
  /** The point of the unit circle that goes to a sharp trailing edge, as an angle; null for a smooth body. */
  trailing: number | null;
}

/** Joukowsky's aerofoil: the circle about `centre` through 1, mapped by z = ζ + 1/ζ. */
export function joukowsky(centre: Complex): Body {
  const r = abs(sub(cx(1), centre));
  const w = (zeta: Complex) => add(centre, scale(zeta, r));
  const toPlane = (zeta: Complex) => {
    const p = w(zeta);
    return add(p, div(cx(1), p));
  };
  return {
    toPlane,
    toCircle: (z) => {
      // ζ = (z ± √(z² − 4))/2, the root outside the circle
      const s = mul(sqrt(sub(z, cx(2))), sqrt(add(z, cx(2))));
      const p = scale(add(z, s), 0.5);
      const q = scale(sub(z, s), 0.5);
      const pick = abs(sub(p, centre)) >= abs(sub(q, centre)) ? p : q;
      return scale(sub(pick, centre), 1 / r);
    },
    slope: (zeta) => {
      const p = w(zeta);
      return scale(sub(cx(1), div(cx(1), mul(p, p))), r);
    },
    size: r,
    outline: Array.from({ length: 361 }, (_, k) => toPlane(polar(1, (TAU * k) / 360))),
    trailing: Math.atan2(-centre.im, 1 - centre.re),
  };
}

/** Any drawn body: turn it inside out by 1/(z − c), and the outside becomes a region the Riemann map can handle. */
export function drawnBody(outline: readonly Complex[]): Body | null {
  const c = innerPoint(outline);
  const map = riemannMap(outline.map((z) => div(cx(1), sub(z, c))), cx(0));
  if (!map) return null;
  // z = c + 1/F(1/ζ), with F(u) ≈ R·u near 0, so z ≈ ζ/R.
  const toPlane = (zeta: Complex) => add(c, div(cx(1), map.fromDisc(div(cx(1), zeta))));
  return {
    toPlane,
    toCircle: (z) => div(cx(1), map.toDisc(div(cx(1), sub(z, c)))),
    slope: (zeta) => {
      const h = 1e-4 * abs(zeta);
      return scale(sub(toPlane(cx(zeta.re + h, zeta.im)), toPlane(cx(zeta.re - h, zeta.im))), 1 / (2 * h));
    },
    size: 1 / map.conformalRadius,
    outline: outline.slice(),
    trailing: null,
  };
}

/** The complex potential φ + iψ in the circle's plane: uniform stream, its reflection, and a vortex. */
export function potential(body: Body, zeta: Complex, alpha: number, gamma: number): Complex {
  const stream = scale(add(mul(zeta, polar(1, -alpha)), div(polar(1, alpha), zeta)), body.size);
  const swirl = mul(cx(0, gamma / TAU), log(zeta));
  return add(stream, swirl);
}

/** Velocity (u, v) at the point with circle coordinate ζ: the conjugate of dF/dz. */
export function velocity(body: Body, zeta: Complex, alpha: number, gamma: number): Complex {
  const dF = add(scale(sub(polar(1, -alpha), div(polar(1, alpha), mul(zeta, zeta))), body.size), div(cx(0, gamma / TAU), zeta));
  const v = div(dF, body.slope(zeta));
  return cx(v.re, -v.im);
}

/** The clockwise circulation that stops the flow whipping round the trailing edge: Kutta's condition. */
export function kuttaCirculation(body: Body, alpha: number): number | null {
  return body.trailing === null ? null : 2 * TAU * body.size * Math.sin(alpha - body.trailing);
}

/**
 * The force on the body from Bernoulli's pressure, −∮ p n ds with p = −½|v|² (density 1), added up
 * over the outline. Returns drag (along the stream) and lift (across it).
 */
export function pressureForce(body: Body, alpha: number, gamma: number, n = 4000): { drag: number; lift: number } {
  let fx = 0;
  let fy = 0;
  for (let k = 0; k < n; k++) {
    const zeta = polar(1, (TAU * (k + 0.5)) / n);
    const v = velocity(body, zeta, alpha, gamma);
    const dz = scale(mul(mul(cx(0, 1), zeta), body.slope(zeta)), TAU / n);
    const p = -0.5 * (v.re * v.re + v.im * v.im);
    // outward normal times ds is −i·dz for an anticlockwise loop
    fx -= p * dz.im;
    fy += p * dz.re;
  }
  return alongStream(fx, fy, alpha);
}

const alongStream = (fx: number, fy: number, alpha: number) => ({
  drag: fx * Math.cos(alpha) + fy * Math.sin(alpha),
  lift: -fx * Math.sin(alpha) + fy * Math.cos(alpha),
});

/**
 * The same force by Blasius's theorem: Fx − iFy = (i/2)∮ (dF/dz)² dz round any loop outside the
 * body. The loop used is the image of |ζ| = r, where the numerical map of a drawn body is smooth.
 */
export function blasiusForce(body: Body, alpha: number, gamma: number, r = 1.3, n = 400): { drag: number; lift: number } {
  let sum = cx(0);
  for (let k = 0; k < n; k++) {
    const zeta = polar(r, (TAU * k) / n);
    const v = velocity(body, zeta, alpha, gamma);
    const w = cx(v.re, -v.im);
    sum = add(sum, mul(mul(w, w), scale(mul(mul(cx(0, 1), zeta), body.slope(zeta)), TAU / n)));
  }
  const f = mul(cx(0, 0.5), sum);
  return alongStream(f.re, -f.im, alpha);
}

/** Points of the streamline through z₀, stepping along the velocity both ways until it leaves the box. */
export function streamline(body: Body, start: Complex, alpha: number, gamma: number, half: number, step = 0.04): Complex[] {
  const trace = (sign: number) => {
    const out: Complex[] = [];
    let z = start;
    const speedAt = (p: Complex) => {
      const zeta = body.toCircle(p);
      if (abs(zeta) < 1) return null;
      const v = velocity(body, zeta, alpha, gamma);
      const m = abs(v);
      return m > 1e-6 && Number.isFinite(m) ? scale(v, sign / m) : null;
    };
    for (let k = 0; k < 500; k++) {
      const a = speedAt(z);
      if (!a) break;
      const b = speedAt(add(z, scale(a, step / 2)));
      if (!b) break;
      z = add(z, scale(b, step));
      out.push(z);
      if (Math.abs(z.re) > 1.3 * half || Math.abs(z.im) > 1.3 * half) break;
    }
    return out;
  };
  return [...trace(-1).reverse(), start, ...trace(1)];
}

/**
 * The edge of a parallel-plate capacitor (Maxwell, 1873): z = (d/2π)(1 + w + e^w) takes the strip
 * |Im w| < π to the plane cut along two half-lines y = ±d/2, x < 0. Im w/π is the potential, from −1 to 1.
 */
export function fringePoint(w: Complex, gap = 1): Complex {
  return scale(add(add(cx(1), w), exp(w)), gap / TAU);
}

/** The w with |Im w| ≤ π that `fringePoint` sends to z, by Newton's method from up to three starts. */
export function fringeInverse(z: Complex, gap = 1): Complex {
  const t = scale(z, TAU / gap);
  const miss = (w: Complex) => abs(sub(add(add(cx(1), w), exp(w)), t));
  // far outside the plates w ≈ log t, deep between them w ≈ t − 1, and near the edge neither
  const starts = [log(sub(t, log(add(t, cx(0, 1e-9))))), cx(t.re - 1, Math.max(-Math.PI, Math.min(Math.PI, t.im)))];
  let near = cx(0);
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
    const w = cx(-3 + i / 4, Math.PI * (j / 8 - 1) * 0.98);
    if (miss(w) < miss(near)) near = w;
  }
  starts.push(near);
  let best = near;
  for (const start of starts) {
    let w = start;
    for (let k = 0; k < 40; k++) {
      const e = exp(w);
      const step = div(sub(add(add(cx(1), w), e), t), add(cx(1), e));
      if (!(abs(step) < 1e6)) break;
      // a full step can jump out of the strip near the plates' edges
      const s = Math.min(1, 0.5 / (abs(step) || 1));
      w = cx(w.re - s * step.re, Math.max(-Math.PI, Math.min(Math.PI, w.im - s * step.im)));
      if (abs(step) < 1e-13) break;
    }
    if (miss(w) < miss(best)) best = w;
    if (miss(best) < 1e-10) break;
  }
  return best;
}

/** Field strength at the point with potential coordinate w, as a multiple of the field deep between the plates. */
export const fringeField = (w: Complex): number => 1 / abs(add(cx(1), exp(w)));
