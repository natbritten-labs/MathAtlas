/**
 * A numerical Riemann map for any region bounded by a drawn closed curve: the geodesic algorithm
 * of Marshall and Rohde ("Convergence of a variant of the zipper algorithm for conformal
 * mapping", SIAM J. Numer. Anal. 45, 2007). The boundary points are opened one at a time. After
 * the first, each step sends the next point to 0 by a map that is a Möbius map, a square root and
 * nothing else, so the composition is conformal exactly; what is approximate is the curve, which
 * passes through every given point and follows hyperbolic geodesics between them.
 */
import { abs, add, conj, cx, div, isFinite2, mul, polar, scale, sqrt, sub, TAU, type Complex } from './arithmetic';
import { distanceToSegment } from './contour';

export interface RiemannMap {
  /** Region → unit disc, base point to 0. */
  toDisc: (z: Complex) => Complex;
  /** Unit disc → region, 0 to the base point. */
  fromDisc: (w: Complex) => Complex;
  /** |f′(0)| of the map from the disc: the region's size as seen from the base point. */
  conformalRadius: number;
  /** Where each boundary point goes on the unit circle, as an angle. */
  boundaryAngles: number[];
}

/** The square root that maps the slit half-plane to the half-plane: imaginary part ≥ 0, and on the real line the sign of `side`. */
function rootUp(v: Complex, side: number): Complex {
  const r = sqrt(v);
  if (r.im < 0 || (Math.abs(r.im) <= 1e-14 * Math.abs(r.re) && r.re * side < 0)) return cx(-r.re, -r.im);
  return r;
}

/**
 * The map for the region inside `boundary` (a simple closed polygon of points, either way round),
 * normalised to send `base` to 0 and with fromDisc′(0) > 0. Returns null if the points are
 * degenerate, the base point is not inside, or part of the region is so far down a thin channel
 * that its share of the circle is lost to rounding (the harmonic measure falls like e^(−π·length/width)).
 */
export function riemannMap(boundary: readonly Complex[], base: Complex): RiemannMap | null {
  const n = boundary.length;
  if (n < 4) return null;
  let area = 0;
  for (let k = 0; k < n; k++) {
    const a = boundary[k];
    const b = boundary[(k + 1) % n];
    area += a.re * b.im - b.re * a.im;
  }
  const p = area > 0 ? boundary.slice() : boundary.slice().reverse();
  const [z0, z1] = p;
  // φ₁ opens the first segment: i√((z − z₁)/(z − z₀)) takes everything off it to the upper half-plane.
  const first = (z: Complex) => {
    const r = sqrt(div(sub(z, z1), sub(z, z0)));
    return cx(-r.im, r.re);
  };
  const firstInverse = (w: Complex) => {
    const u = mul(w, w); // = −(z − z₁)/(z − z₀)
    return div(add(z1, mul(u, z0)), cx(1 + u.re, u.im));
  };
  let rest = p.slice(2).map(first);
  let origin = Infinity; // the image of z₀, real from the first step that moves it
  /** One step per point c: L(z) = z/(1 − z·e) straightens the geodesic from 0 to c into [0, i·d]. */
  const steps: { e: number; d2: number }[] = [];
  const L = (z: Complex, e: number) => div(z, cx(1 - z.re * e, -z.im * e));
  const forward = (z: Complex, s: { e: number; d2: number }) => {
    const l = L(z, s.e);
    return rootUp(cx(l.re * l.re - l.im * l.im + s.d2, 2 * l.re * l.im), l.re);
  };
  // Points already opened lie on the real line: keep them so, one array of reals.
  let opened: number[] = [0];
  for (let k = 0; k < rest.length; k++) {
    const c = rest[k];
    const m2 = c.re * c.re + c.im * c.im;
    if (!isFinite2(c) || !(c.im > 0) || !(m2 > 0)) return null;
    const s = { e: c.re / m2, d2: (m2 / c.im) ** 2 };
    steps.push(s);
    rest = rest.map((z, j) => (j <= k ? z : forward(z, s)));
    const alongReal = (x: number, side: number) => {
      const q = 1 - x * s.e;
      const l = x / q;
      return (l === 0 ? side : Math.sign(l)) * Math.sqrt(l * l + s.d2);
    };
    // the point opened last sits at 0, where the curve now branches: it goes to the left, ahead of the older ones
    opened = opened.map((x) => alongReal(x, -1));
    opened.push(0);
    // L(∞) = −1/e
    if (Number.isFinite(origin)) origin = alongReal(origin, 1);
    else if (s.e !== 0) origin = -Math.sign(s.e) * Math.sqrt(1 / (s.e * s.e) + s.d2);
  }
  const x0 = origin;
  const last = Number.isFinite(x0) ? 1 / x0 : 0;
  // What is left is a half-disc between 0 and x₀: straighten its edge and square.
  const close1 = (z: Complex) => {
    const l = L(z, last);
    return mul(l, l);
  };
  const openAll = (z: Complex) => {
    let w = first(z);
    for (const s of steps) w = forward(w, s);
    return close1(w);
  };
  const b = openAll(base);
  if (!isFinite2(b) || Math.abs(b.im) < 1e-14 * abs(b)) return null;
  // The inside is one of the two quarter-planes; after squaring, a whole half-plane, upper or lower.
  const cayley = (w: Complex) => div(sub(w, b), sub(w, conj(b)));
  const cayleyInverse = (u: Complex) => div(sub(b, mul(conj(b), u)), cx(1 - u.re, -u.im));
  const quarterSign = (() => {
    let w = first(base);
    for (const s of steps) w = forward(w, s);
    return Math.sign(L(w, last).re) || 1;
  })();
  const back = (u: Complex): Complex => {
    const w = cayleyInverse(u);
    let r = sqrt(w);
    if (r.im < 0 || (r.im === 0 && r.re * quarterSign < 0)) r = cx(-r.re, -r.im);
    // l → z: invert L
    let z = div(r, cx(1 + r.re * last, r.im * last));
    for (let k = steps.length - 1; k >= 0; k--) {
      const s = steps[k];
      // z = √(l² + d²), so l = √(z² − d²) = √(z − d)·√(z + d), which has no cut in the half-plane
      const d = Math.sqrt(s.d2);
      const l = rootUp(mul(cx(z.re - d, z.im), cx(z.re + d, z.im)), z.re);
      z = div(l, cx(1 + l.re * s.e, l.im * s.e));
    }
    return firstInverse(z);
  };
  // Fix the rotation: make the derivative at 0 positive.
  const h = 1e-4;
  const dz = scale(sub(back(cx(h)), back(cx(-h))), 1 / (2 * h));
  const radius = abs(dz);
  if (!(radius > 0) || !Number.isFinite(radius)) return null;
  const turn = scale(conj(dz), 1 / radius); // fromDisc(w) = back(turn·w)
  const angleOfReal = (x: number) => {
    const l = Number.isFinite(x) ? x / (1 - x * last) : last === 0 ? Infinity : -1 / last;
    const w = l * l;
    const u = Number.isFinite(w) ? cayley(cx(w)) : cx(1);
    const v = mul(u, conj(turn));
    return Math.atan2(v.im, v.re);
  };
  // z₀ is at x₀, where L is infinite; the others are the opened reals, in order.
  const boundaryAngles = [angleOfReal(x0), ...opened.map(angleOfReal)];
  return {
    toDisc: (z) => mul(cayley(openAll(z)), conj(turn)),
    fromDisc: (w) => back(mul(w, turn)),
    conformalRadius: radius,
    boundaryAngles: area > 0 ? boundaryAngles : boundaryAngles.slice().reverse(),
  };
}

/** Whether a closed polygon crosses itself. */
export function crossesItself(p: readonly Complex[]): boolean {
  const n = p.length;
  const side = (a: Complex, b: Complex, c: Complex) => Math.sign((b.re - a.re) * (c.im - a.im) - (b.im - a.im) * (c.re - a.re));
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b, c, d] = [p[i], p[i + 1], p[j], p[(j + 1) % n]];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  return false;
}

/** The point of a region farthest from its edge, roughly: a natural base point. */
export function innerPoint(p: readonly Complex[]): Complex {
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const z of p) {
    left = Math.min(left, z.re);
    right = Math.max(right, z.re);
    bottom = Math.min(bottom, z.im);
    top = Math.max(top, z.im);
  }
  let best = p[0];
  let depth = -1;
  const N = 24;
  for (let i = 1; i < N; i++)
    for (let j = 1; j < N; j++) {
      const z = cx(left + ((right - left) * i) / N, bottom + ((top - bottom) * j) / N);
      if (!insidePolygon(p, z)) continue;
      let d = Infinity;
      for (const q of p) d = Math.min(d, abs(sub(q, z)));
      if (d > depth) {
        depth = d;
        best = z;
      }
    }
  return best;
}

export function insidePolygon(p: readonly Complex[], z: Complex): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i].im > z.im !== p[j].im > z.im && z.re < ((p[j].re - p[i].re) * (z.im - p[i].im)) / (p[j].im - p[i].im) + p[i].re) inside = !inside;
  }
  return inside;
}

/** A curve sampled at `n` steps, and more finely wherever it bends or runs fast, so that it draws smooth. */
function smoothCurve(at: (t: number) => Complex, a: number, b: number, n: number): Complex[] {
  const out = [at(a)];
  const add = (t0: number, z0: Complex, t1: number, z1: Complex, depth: number) => {
    const t = (t0 + t1) / 2;
    const m = at(t);
    if (depth > 0 && distanceToSegment(m, z0, z1) > 0.003) {
      add(t0, z0, t, m, depth - 1);
      add(t, m, t1, z1, depth - 1);
    } else out.push(m, z1);
  };
  for (let k = 0; k < n; k++) add(a + ((b - a) * k) / n, out[out.length - 1], a + ((b - a) * (k + 1)) / n, at(a + ((b - a) * (k + 1)) / n), 5);
  return out;
}

/** Points along the images of circles |w| = r and rays of the disc, ready to draw. */
export function polarGrid(map: RiemannMap, rings: number, rays: number): { rings: Complex[][]; rays: Complex[][] } {
  const at = (r: number, t: number) => map.fromDisc(polar(r, t));
  return {
    rings: Array.from({ length: rings }, (_, k) => smoothCurve((t) => at((k + 1) / (rings + 1), t), 0, TAU, 48)),
    rays: Array.from({ length: rays }, (_, k) => smoothCurve((s) => at(0.999 * Math.sin(s), (TAU * k) / rays), 0, Math.PI / 2, 12)),
  };
}
