/**
 * The conformal maps in the warp demo, with the principal inverse branch of
 * each one. The demo paints the w-plane by pulling every pixel back through
 * the inverse, so each map needs an honest choice of branch:
 *
 *   z²         inverse √w (principal): the picture shown is the image of Re z > 0
 *   √z         principal root, cut along the negative real axis; image is Re w > 0
 *   eᶻ         inverse log w (principal): the image of the strip −π < Im z ≤ π
 *   log z      principal log, same cut as √z; image is the strip −π < Im w ≤ π
 *   1/z        its own inverse
 *   Möbius     (az + b)/(cz + d), fixed by where it sends three points
 *   Joukowsky  z + 1/z; inverse chooses the root with |z| ≥ 1 (the outside of the unit circle)
 */

import type { Complex } from './arithmetic';

export type ConformalMapId = 'square' | 'sqrt' | 'exp' | 'log' | 'inverse' | 'mobius' | 'joukowsky';

/** w = (az + b)/(cz + d) */
export interface Mobius {
  a: Complex;
  b: Complex;
  c: Complex;
  d: Complex;
}

const add = (p: Complex, q: Complex): Complex => ({ re: p.re + q.re, im: p.im + q.im });
const sub = (p: Complex, q: Complex): Complex => ({ re: p.re - q.re, im: p.im - q.im });
const mul = (p: Complex, q: Complex): Complex => ({
  re: p.re * q.re - p.im * q.im,
  im: p.re * q.im + p.im * q.re,
});
const div = (p: Complex, q: Complex): Complex => {
  const d = q.re * q.re + q.im * q.im;
  return { re: (p.re * q.re + p.im * q.im) / d, im: (p.im * q.re - p.re * q.im) / d };
};
const neg = (p: Complex): Complex => ({ re: -p.re, im: -p.im });
const abs = (p: Complex) => Math.hypot(p.re, p.im);

/** Principal square root: Re ≥ 0, and the negative reals go to the positive imaginary axis. */
export function principalSqrt(z: Complex): Complex {
  const r = abs(z);
  const re = Math.sqrt(Math.max(0, (r + z.re) / 2));
  const im = Math.sqrt(Math.max(0, (r - z.re) / 2));
  return { re, im: z.im < 0 ? -im : im };
}

function principalLog(z: Complex): Complex {
  return { re: Math.log(abs(z)), im: Math.atan2(z.im, z.re) };
}

function cexp(z: Complex): Complex {
  const m = Math.exp(z.re);
  return { re: m * Math.cos(z.im), im: m * Math.sin(z.im) };
}

export function applyMobius(m: Mobius, z: Complex): Complex {
  return div(add(mul(m.a, z), m.b), add(mul(m.c, z), m.d));
}

export function invertMobius(m: Mobius): Mobius {
  return { a: m.d, b: neg(m.b), c: neg(m.c), d: m.a };
}

function compose(p: Mobius, q: Mobius): Mobius {
  // p ∘ q as a 2×2 matrix product
  return {
    a: add(mul(p.a, q.a), mul(p.b, q.c)),
    b: add(mul(p.a, q.b), mul(p.b, q.d)),
    c: add(mul(p.c, q.a), mul(p.d, q.c)),
    d: add(mul(p.c, q.b), mul(p.d, q.d)),
  };
}

/** The Möbius map sending z₁, z₂, z₃ to 0, 1, ∞ (the cross-ratio). */
function crossRatioMap([z1, z2, z3]: [Complex, Complex, Complex]): Mobius {
  const k1 = sub(z2, z3);
  const k2 = sub(z2, z1);
  return { a: k1, b: neg(mul(z1, k1)), c: k2, d: neg(mul(z3, k2)) };
}

/** The unique Möbius map with zₖ ↦ wₖ for k = 1, 2, 3 (points in each triple must be distinct). */
export function mobiusFromPoints(
  z: [Complex, Complex, Complex],
  w: [Complex, Complex, Complex],
): Mobius {
  const m = compose(invertMobius(crossRatioMap(w)), crossRatioMap(z));
  // Normalize so the determinant is 1 (keeps the numbers tame for the shader).
  const det = sub(mul(m.a, m.d), mul(m.b, m.c));
  const s = principalSqrt(det);
  return { a: div(m.a, s), b: div(m.b, s), c: div(m.c, s), d: div(m.d, s) };
}

export function forwardMap(id: ConformalMapId, z: Complex, mobius?: Mobius): Complex {
  switch (id) {
    case 'square':
      return mul(z, z);
    case 'sqrt':
      return principalSqrt(z);
    case 'exp':
      return cexp(z);
    case 'log':
      return principalLog(z);
    case 'inverse':
      return div({ re: 1, im: 0 }, z);
    case 'mobius':
      return applyMobius(mobius!, z);
    case 'joukowsky':
      return add(z, div({ re: 1, im: 0 }, z));
  }
}

/** The preimage of w on the principal branch, or null when w is not in that branch's image. */
export function inverseMap(id: ConformalMapId, w: Complex, mobius?: Mobius): Complex | null {
  switch (id) {
    case 'square':
      return principalSqrt(w);
    case 'sqrt':
      return w.re > 0 || (w.re === 0 && w.im > 0) ? mul(w, w) : null;
    case 'exp':
      return abs(w) > 0 ? principalLog(w) : null;
    case 'log':
      return w.im > -Math.PI && w.im <= Math.PI ? cexp(w) : null;
    case 'inverse':
      return abs(w) > 0 ? div({ re: 1, im: 0 }, w) : null;
    case 'mobius':
      return applyMobius(invertMobius(mobius!), w);
    case 'joukowsky': {
      // z² − wz + 1 = 0; the two roots multiply to 1, so exactly one lies outside the unit circle
      const s = principalSqrt(sub(mul(w, w), { re: 4, im: 0 }));
      const z1 = { re: (w.re + s.re) / 2, im: (w.im + s.im) / 2 };
      return abs(z1) >= 1 ? z1 : { re: (w.re - s.re) / 2, im: (w.im - s.im) / 2 };
    }
  }
}

/** True if the segment ab crosses the branch cut (the negative real axis) of √z or log z. */
export function crossesBranchCut(id: ConformalMapId, a: Complex, b: Complex): boolean {
  if (id !== 'sqrt' && id !== 'log') return false;
  if ((a.im >= 0) === (b.im >= 0)) return false;
  const t = a.im / (a.im - b.im);
  return a.re + t * (b.re - a.re) < 0;
}

/**
 * How f acts on a tiny right angle at z₀ with arms along 1 and i, measured
 * from f itself by finite differences: the angle between the image arms,
 * the local stretch |f′(z₀)| and rotation arg f′(z₀).
 */
export function localAction(id: ConformalMapId, z0: Complex, mobius?: Mobius, h = 1e-6) {
  const f0 = forwardMap(id, z0, mobius);
  const e1 = sub(forwardMap(id, { re: z0.re + h, im: z0.im }, mobius), f0);
  const e2 = sub(forwardMap(id, { re: z0.re, im: z0.im + h }, mobius), f0);
  const ratio = div(e2, e1);
  const angle = (Math.atan2(ratio.im, ratio.re) * 180) / Math.PI;
  // Central difference for f′ along the real direction
  const fp = div(
    sub(forwardMap(id, { re: z0.re + h, im: z0.im }, mobius), forwardMap(id, { re: z0.re - h, im: z0.im }, mobius)),
    { re: 2 * h, im: 0 },
  );
  return {
    angleDeg: angle,
    scale: abs(fp),
    rotationDeg: (Math.atan2(fp.im, fp.re) * 180) / Math.PI,
  };
}
