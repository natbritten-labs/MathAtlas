/**
 * Maps of the circle and their degree, and polynomials winding round zero. Complex numbers are
 * pairs [re, im]. The degree is read off a lift: the angle of f(e^{2πit}) followed continuously in
 * t, so that degree = (lift(1) − lift(0)) / 2π.
 */

export type Complex = readonly [number, number];

const cAdd = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const cSub = (a: Complex, b: Complex): Complex => [a[0] - b[0], a[1] - b[1]];
const cMul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cAbs = (a: Complex) => Math.hypot(a[0], a[1]);
const cExpI = (theta: number): Complex => [Math.cos(theta), Math.sin(theta)];

/** z raised to an integer power n (negative n allowed for z ≠ 0). */
function cPow(z: Complex, n: number): Complex {
  if (n < 0) {
    const r2 = z[0] * z[0] + z[1] * z[1];
    return cPow([z[0] / r2, -z[1] / r2], -n);
  }
  let out: Complex = [1, 0];
  for (let k = 0; k < n; k++) out = cMul(out, z);
  return out;
}

export interface Lift {
  /** Parameter values t in [0, 1]. */
  t: number[];
  /** The continuous angle of f at each t, starting in (−π, π]. */
  angle: number[];
  /** (angle(1) − angle(0)) / 2π, rounded; null if the map hit zero or moved too fast to follow. */
  degree: number | null;
  /** The unrounded value of (angle(1) − angle(0)) / 2π. */
  turns: number;
  /** The smallest |f| met, relative to the largest. */
  minModulus: number;
  /** True if a step between samples turned more than a quarter turn, so the lift is unreliable. */
  tooFast: boolean;
}

/**
 * Lift a loop f: [0, 1] → ℂ \ {0} (with f(0) = f(1)) to a continuous angle, by adding up the
 * principal angle of each step f(t_{k+1}) / f(t_k). Each step must stay under a quarter turn for
 * the count to be trusted; the sampling is refined up to `maxSamples` until it does.
 */
export function liftLoop(f: (t: number) => Complex, samples = 720, maxSamples = 23040): Lift {
  let n = samples;
  for (;;) {
    const t: number[] = [];
    const angle: number[] = [];
    let maxStep = 0;
    let minR = Infinity;
    let maxR = 0;
    let prev = f(0);
    let acc = Math.atan2(prev[1], prev[0]);
    t.push(0);
    angle.push(acc);
    minR = Math.min(minR, cAbs(prev));
    maxR = Math.max(maxR, cAbs(prev));
    for (let k = 1; k <= n; k++) {
      const tk = k / n;
      const z = f(tk);
      const r = cAbs(z);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
      // Angle of z / prev, without dividing.
      const step = Math.atan2(prev[0] * z[1] - prev[1] * z[0], prev[0] * z[0] + prev[1] * z[1]);
      maxStep = Math.max(maxStep, Math.abs(step));
      acc += step;
      t.push(tk);
      angle.push(acc);
      prev = z;
    }
    const rel = maxR > 0 ? minR / maxR : 0;
    const tooFast = maxStep > Math.PI / 2;
    if (tooFast && n * 2 <= maxSamples && rel > 1e-9) {
      n *= 2;
      continue;
    }
    const turns = (angle[angle.length - 1] - angle[0]) / (2 * Math.PI);
    const degree = rel < 1e-9 || tooFast || !Number.isFinite(turns) ? null : Math.round(turns) || 0;
    return { t, angle, degree, turns, minModulus: rel, tooFast };
  }
}

/** The circle maps offered in the degree demo. */
export type CircleMapKind = 'power' | 'conjugate' | 'blend';

/**
 * f(e^{iθ}) for the demo's maps, normalised onto the unit circle:
 *  - power: z ↦ zⁿ;
 *  - conjugate: z ↦ z̄ (reverses the circle);
 *  - blend: z ↦ (zᵃ + c·zᵇ) / |zᵃ + c·zᵇ|, a family whose degree jumps from a to b as |c| passes 1,
 *    at the moment the numerator hits zero and the map stops being defined.
 * Returns the raw (un-normalised) value, so a zero shows.
 */
export function circleMapValue(kind: CircleMapKind, theta: number, opts: { n?: number; a?: number; b?: number; c?: Complex } = {}): Complex {
  const z = cExpI(theta);
  if (kind === 'power') return cPow(z, opts.n ?? 2);
  if (kind === 'conjugate') return [z[0], -z[1]];
  const a = opts.a ?? 1;
  const b = opts.b ?? 3;
  const c = opts.c ?? [0.5, 0];
  return cAdd(cPow(z, a), cMul(c, cPow(z, b)));
}

/** Evaluate a monic polynomial given by its roots, (z − r₁)(z − r₂)…(z − r_d). */
export function polyFromRoots(roots: readonly Complex[], z: Complex): Complex {
  let out: Complex = [1, 0];
  for (const r of roots) out = cMul(out, cSub(z, r));
  return out;
}

/**
 * The winding number round 0 of the image of the circle |z| = radius under the monic polynomial
 * with these roots, computed from the image curve alone by lifting its angle. Null when the image
 * passes through (or within rounding of) 0, which happens exactly when a root lies on the circle.
 */
export function polynomialWinding(roots: readonly Complex[], radius: number, samples = 512): { winding: number | null; minModulus: number } {
  if (radius <= 0) {
    const v = polyFromRoots(roots, [0, 0]);
    return { winding: cAbs(v) > 1e-12 ? 0 : null, minModulus: cAbs(v) };
  }
  const lift = liftLoop((t) => polyFromRoots(roots, [radius * Math.cos(2 * Math.PI * t), radius * Math.sin(2 * Math.PI * t)]), samples);
  // A root very close to the circle makes the image graze 0: refuse to round in that case.
  const nearRoot = roots.some((r) => Math.abs(cAbs(r) - radius) < 1e-6 * Math.max(1, radius));
  return { winding: nearRoot ? null : lift.degree, minModulus: lift.minModulus };
}

/**
 * The winding number as a function of the radius, on an even grid of radii, and the radii where
 * it jumps (located by bisection on the winding number itself, not by looking at the roots).
 */
export function windingProfile(roots: readonly Complex[], maxRadius: number, steps = 120): { radii: number[]; windings: (number | null)[]; jumps: number[] } {
  const radii: number[] = [];
  const windings: (number | null)[] = [];
  for (let k = 0; k <= steps; k++) {
    const r = (k / steps) * maxRadius;
    radii.push(r);
    windings.push(polynomialWinding(roots, r, 256).winding);
  }
  const jumps: number[] = [];
  let last = 0;
  let lastValue: number | null = windings[0];
  for (let k = 1; k <= steps; k++) {
    const w = windings[k];
    if (w === null) continue;
    if (lastValue !== null && w !== lastValue) {
      // Bisect between radii[last] and radii[k] for each jump; several roots may share an interval.
      let lo = radii[last];
      let hi = radii[k];
      for (let it = 0; it < 26; it++) {
        const mid = (lo + hi) / 2;
        const wm = polynomialWinding(roots, mid, 1024).winding;
        // Null means the image passes too close to 0 to call: the jump is here, to that precision.
        if (wm === null) {
          // Close in from both sides instead.
          const left = (lo + mid) / 2;
          const right = (mid + hi) / 2;
          const wl = polynomialWinding(roots, left, 1024).winding;
          const wr = polynomialWinding(roots, right, 1024).winding;
          if (wl === null && wr === null) {
            lo = left;
            hi = right;
            break;
          }
          if (wl === lastValue) lo = left;
          else if (wl !== null) hi = left;
          if (wr !== null && wr !== lastValue) hi = Math.min(hi, right);
          continue;
        }
        if (wm === lastValue) lo = mid;
        else hi = mid;
      }
      jumps.push((lo + hi) / 2);
    }
    last = k;
    lastValue = w;
  }
  return { radii, windings, jumps };
}
