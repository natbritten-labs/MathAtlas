/**
 * Conic sections: the curves cut from a double cone by a plane, their foci
 * (found with Dandelin's spheres), the gardener's ellipse, the
 * focus–directrix definition and its polar form, orbits, and light bouncing
 * off a conic mirror.
 *
 * Conventions for the cone and the plane (the first demo):
 *  - The double cone has its apex at the origin and its axis along z:
 *    x² + y² = (z tan α)², where α is the half-angle, 0 < α < 90°.
 *  - The cutting plane is tilted by τ from level (τ = 0 is square to the axis,
 *    τ = 90° is parallel to it) about the y-axis, and sits at signed distance d
 *    from the apex. Its unit normal is n = (−sin τ, 0, cos τ) and it is the set
 *    d·n + s·u + t·v with u = (cos τ, 0, sin τ) running up the slope and
 *    v = (0, 1, 0). The plane's own coordinates are (s, t); the foot of the
 *    perpendicular from the apex is (0, 0).
 *  - The angle between the plane and the axis is 90° − τ. A side of the cone
 *    is tilted 90° − α from level, so the cut is an ellipse when τ < 90° − α
 *    (the plane is tilted less than the side), a parabola when τ = 90° − α and
 *    a hyperbola when τ > 90° − α. In both forms the eccentricity is
 *      e = sin τ / cos α = cos(angle between plane and axis) / cos α.
 *    (Derivation: substituting the plane into the cone gives
 *    A s² + 2B s + C + t² = 0 with A = cos²τ − tan²α sin²τ, and for an
 *    ellipse or hyperbola b²/a² = |A|, so e² = 1 − A = sin²τ / cos²α.)
 *
 * All angles are in radians. Functions that can fail return null or an empty
 * list rather than NaN.
 */
import { type Vec, add, dot, length, scale, sub, unit, vec } from './core';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/* ------------------------------------------------------------------ */
/* The cone and the plane                                              */
/* ------------------------------------------------------------------ */

export interface Slice {
  /** The cone's half-angle α, in (0, π/2). */
  halfAngle: number;
  /** The plane's tilt τ from level, in [0, π/2]. */
  tilt: number;
  /** Signed distance d from the apex to the plane. */
  offset: number;
}

/** Below this, a quantity that decides the kind of cut counts as zero. */
const KIND_TOL = 1e-9;

/** The plane's frame: a point on it (the foot of the perpendicular from the apex), the two in-plane directions and the normal. */
function planeFrame({ tilt, offset }: Slice): { origin: Vec3; u: Vec3; v: Vec3; n: Vec3 } {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const n = { x: -s, y: 0, z: c };
  return { origin: { x: offset * n.x, y: 0, z: offset * n.z }, u: { x: c, y: 0, z: s }, v: { x: 0, y: 1, z: 0 }, n };
}

/** A point of the plane, given in the plane's coordinates (s, t), in space. */
export function planeToSpace(slice: Slice, p: Vec): Vec3 {
  const { origin, u, v } = planeFrame(slice);
  return {
    x: origin.x + p.x * u.x + p.y * v.x,
    y: origin.y + p.x * u.y + p.y * v.y,
    z: origin.z + p.x * u.z + p.y * v.z,
  };
}

const dist3 = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** How far a point is from the cone's surface, measured across from the axis: √(x² + y²) − |z| tan α. */
export function coneGap(halfAngle: number, p: Vec3): number {
  return Math.hypot(p.x, p.y) - Math.abs(p.z) * Math.tan(halfAngle);
}

/** Signed distance from a point to the plane. */
export function planeGap(slice: Slice, p: Vec3): number {
  const { n } = planeFrame(slice);
  return p.x * n.x + p.y * n.y + p.z * n.z - slice.offset;
}

export type ConicKind = 'circle' | 'ellipse' | 'parabola' | 'hyperbola' | 'point' | 'line' | 'two lines';

export interface Section {
  kind: ConicKind;
  /** e = sin τ / cos α (exactly 1 for a parabola, 0 for a circle). */
  e: number;
  /** Centre of an ellipse, circle or hyperbola, the point of a point; null otherwise. */
  centre: Vec | null;
  /** Semi-major (or transverse) axis along s, semi-minor along t; null for a parabola or a degenerate cut. */
  a: number | null;
  b: number | null;
  /** Distance from the centre to each focus. */
  c: number | null;
  /** A parabola's vertex and signed focal length along s (positive opens towards +s). */
  vertex: Vec | null;
  focal: number | null;
  /** The foci and the matching directrices (lines s = constant) from the equation, in the same order. */
  foci: Vec[];
  directrices: number[];
  /** For two crossing lines: their slope t/s. */
  slope: number | null;
}

/**
 * The cut of the double cone by the plane, found from its equation in the
 * plane's coordinates, A s² + 2B s + C + t² = 0.
 */
export function section(slice: Slice): Section {
  const { halfAngle, tilt, offset: d } = slice;
  const k = Math.tan(halfAngle);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // The sign of cos τ − sin α decides the kind (A has the same sign).
  const gap = ct - Math.sin(halfAngle);
  const kindSign = Math.abs(gap) < KIND_TOL ? 0 : Math.sign(gap);
  const A = ct * ct - k * k * st * st;
  const B = -d * st * ct * (1 + k * k);
  const C = d * d * (st * st - k * k * ct * ct);
  const empty = { centre: null, a: null, b: null, c: null, vertex: null, focal: null, foci: [], directrices: [], slope: null };
  const e = kindSign === 0 ? 1 : st / Math.cos(halfAngle);

  if (Math.abs(d) < KIND_TOL) {
    if (kindSign > 0) return { ...empty, kind: 'point', e, centre: vec(0, 0) };
    if (kindSign === 0) return { ...empty, kind: 'line', e };
    return { ...empty, kind: 'two lines', e, slope: Math.sqrt(-A) };
  }

  if (kindSign === 0) {
    // t² + 2B s + C = 0, B ≠ 0 here since d ≠ 0 and 0 < τ < 90°.
    const sv = -C / (2 * B);
    const p = -B / 2;
    return {
      ...empty,
      kind: 'parabola',
      e: 1,
      vertex: vec(sv, 0),
      focal: p,
      foci: [vec(sv + p, 0)],
      directrices: [sv - p],
    };
  }

  // A (s − s0)² + t² = d² tan²α / A
  const s0 = -B / A;
  const a = (Math.abs(d) * k) / Math.abs(A);
  const b = (Math.abs(d) * k) / Math.sqrt(Math.abs(A));
  const centre = vec(s0, 0);
  if (Math.abs(tilt) < KIND_TOL) {
    return { ...empty, kind: 'circle', e: 0, centre, a, b: a, c: 0, foci: [centre, centre] };
  }
  const c = a * e;
  const kind: ConicKind = kindSign > 0 ? 'ellipse' : 'hyperbola';
  return {
    ...empty,
    kind,
    e,
    centre,
    a,
    b,
    c,
    foci: [vec(s0 - c, 0), vec(s0 + c, 0)],
    directrices: [s0 - a / e, s0 + a / e],
  };
}

/** The slant length of each half of a cone cut off at |z| = zMax: no point of it is further from the apex. */
export const slantLength = (halfAngle: number, zMax: number) => zMax / Math.cos(halfAngle);

/**
 * Points of the cut, in the plane's coordinates, as polylines, keeping only
 * the parts of the cone with |z| ≤ zMax. Every point is exactly on the curve
 * (no clipping interpolation). A point cut is one polyline of one point.
 */
export function sectionCurves(slice: Slice, zMax: number, n = 1200): Vec[][] {
  const sec = section(slice);
  const R = slantLength(slice.halfAngle, zMax);
  const samples: Vec[] = [];
  let closed = false;
  const branches: Vec[][] = [];
  switch (sec.kind) {
    case 'point':
      return [[vec(0, 0)]];
    case 'line':
      for (let i = 0; i <= n; i++) samples.push(vec(-R + (2 * R * i) / n, 0));
      branches.push(samples);
      break;
    case 'two lines': {
      const m = sec.slope ?? 0;
      const reach = R / Math.sqrt(1 + m * m);
      for (const sign of [1, -1]) {
        const line: Vec[] = [];
        for (let i = 0; i <= n; i++) {
          const s = -reach + (2 * reach * i) / n;
          line.push(vec(s, sign * m * s));
        }
        branches.push(line);
      }
      break;
    }
    case 'circle':
    case 'ellipse': {
      const { centre, a, b } = sec as { centre: Vec; a: number; b: number };
      for (let i = 0; i < n; i++) {
        const th = (2 * Math.PI * i) / n;
        samples.push(vec(centre.x + a * Math.cos(th), b * Math.sin(th)));
      }
      closed = true;
      branches.push(samples);
      break;
    }
    case 'parabola': {
      const { vertex, focal } = sec as { vertex: Vec; focal: number };
      for (let i = 0; i <= n; i++) {
        const t = -R + (2 * R * i) / n;
        samples.push(vec(vertex.x + (t * t) / (4 * focal), t));
      }
      branches.push(samples);
      break;
    }
    case 'hyperbola': {
      const { centre, a, b } = sec as { centre: Vec; a: number; b: number };
      const U = Math.max(Math.asinh(R / b), Math.acosh(Math.max(1, (R + Math.abs(centre.x)) / a)));
      for (const sign of [1, -1]) {
        const branch: Vec[] = [];
        for (let i = 0; i <= n; i++) {
          const w = -U + (2 * U * i) / n;
          branch.push(vec(centre.x + sign * a * Math.cosh(w), b * Math.sinh(w)));
        }
        branches.push(branch);
      }
      break;
    }
  }
  const inside = (p: Vec) => Math.abs(planeToSpace(slice, p).z) <= zMax + 1e-12;
  const out: Vec[][] = [];
  for (const branch of branches) {
    const runs: Vec[][] = [];
    let run: Vec[] = [];
    for (const p of branch) {
      if (inside(p)) run.push(p);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    if (closed && runs.length) {
      if (runs.length === 1 && runs[0].length === branch.length) {
        runs[0] = [...runs[0], runs[0][0]];
      } else if (runs.length > 1 && inside(branch[0]) && inside(branch[branch.length - 1])) {
        // The run through the start of the parameter joins the last one.
        const first = runs.shift() as Vec[];
        runs[runs.length - 1] = [...runs[runs.length - 1], ...first];
      }
    }
    out.push(...runs.filter((r) => r.length > 1));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Dandelin spheres                                                    */
/* ------------------------------------------------------------------ */

export interface DandelinSphere {
  /** Height of the centre on the axis. */
  centreZ: number;
  radius: number;
  /** Where the sphere touches the plane, in the plane's coordinates: a focus. */
  focus: Vec;
  /** The circle along which the sphere touches the cone: its height and radius. */
  contactZ: number;
  contactRadius: number;
  /** The directrix: the line where the plane of the contact circle meets the cutting plane, as s = constant; null when the planes are parallel. */
  directrix: number | null;
}

/**
 * The spheres inside the cone that touch both the cone and the plane. A
 * sphere centred at height z on the axis touches the cone when its radius is
 * |z| sin α, and the plane when |z cos τ − d| equals that radius, which gives
 * z = d / (cos τ + sin α) and z = d / (cos τ − sin α). Two for an ellipse
 * (both in the same half of the cone), one for a parabola, two for a
 * hyperbola (one in each half); none when the plane passes through the apex.
 */
export function dandelinSpheres(slice: Slice): DandelinSphere[] {
  const { halfAngle, tilt, offset: d } = slice;
  if (Math.abs(d) < KIND_TOL) return [];
  const sa = Math.sin(halfAngle);
  const ca = Math.cos(halfAngle);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const denominators = [ct + sa, ct - sa].filter((x) => Math.abs(x) >= KIND_TOL);
  return denominators.map((den) => {
    const z = d / den;
    const contactZ = z * ca * ca;
    return {
      centreZ: z,
      radius: Math.abs(z) * sa,
      focus: vec(z * st, 0),
      contactZ,
      contactRadius: Math.abs(z) * ca * sa,
      directrix: st > KIND_TOL ? (contactZ - d * ct) / st : null,
    };
  });
}

/**
 * Where the line from the apex through P (a ruling of the cone) crosses the
 * sphere's contact circle; null at the apex.
 */
export function rulingContact(p: Vec3, sphere: DandelinSphere): Vec3 | null {
  if (Math.abs(p.z) < KIND_TOL) return null;
  const k = sphere.contactZ / p.z;
  return { x: p.x * k, y: p.y * k, z: sphere.contactZ };
}

/** Distance between two points of space (exported for the demo's readouts). */
export const distance3 = dist3;

/* ------------------------------------------------------------------ */
/* The gardener's ellipse                                              */
/* ------------------------------------------------------------------ */

export interface Ellipse {
  centre: Vec;
  /** Semi-major and semi-minor axes, and the distance from the centre to each focus. */
  a: number;
  b: number;
  c: number;
  e: number;
  /** Unit vector along the major axis. */
  major: Vec;
}

/**
 * The ellipse drawn by a pencil held taut in a loop of string of length
 * `loop` round two pins F1 and F2: PF1 + PF2 + F1F2 = loop, so the sum of the
 * focal distances is 2a = loop − F1F2. Null when the loop is not longer than
 * twice the gap between the pins (no room for the pencil off the segment).
 */
export function gardenerEllipse(F1: Vec, F2: Vec, loop: number): Ellipse | null {
  const gap = length(sub(F2, F1));
  const sum = loop - gap;
  if (!(sum > gap + 1e-9)) return null;
  const a = sum / 2;
  const c = gap / 2;
  const b = Math.sqrt(a * a - c * c);
  return {
    centre: scale(add(F1, F2), 0.5),
    a,
    b,
    c,
    e: c / a,
    major: unit(sub(F2, F1)) ?? vec(1, 0),
  };
}

/** The point of the ellipse at parameter θ: centre + a cos θ along the major axis + b sin θ across it. */
export function ellipsePoint(E: Ellipse, theta: number): Vec {
  const m = E.major;
  const w = vec(-m.y, m.x);
  return add(E.centre, add(scale(m, E.a * Math.cos(theta)), scale(w, E.b * Math.sin(theta))));
}

/** The point of the ellipse in the direction of p seen from the centre (where a taut string pulls the pencil); null at the centre. */
export function ellipsePointToward(E: Ellipse, p: Vec): Vec | null {
  const q = sub(p, E.centre);
  if (length(q) < 1e-12) return null;
  const m = E.major;
  const x = dot(q, m);
  const y = dot(q, vec(-m.y, m.x));
  const phi = Math.atan2(y, x);
  const r = (E.a * E.b) / Math.hypot(E.b * Math.cos(phi), E.a * Math.sin(phi));
  return add(E.centre, scale(unit(q) as Vec, r));
}

/* ------------------------------------------------------------------ */
/* Focus and directrix, and orbits                                     */
/* ------------------------------------------------------------------ */

/**
 * The conic with a focus at the origin, eccentricity e and semi-latus rectum
 * ℓ, in polar form r = ℓ / (1 + e cos θ). Its directrix is the line x = ℓ/e,
 * and every point has PF = e · PD. Null where the denominator is not positive
 * (those directions never meet this branch).
 */
export function polarRadius(ell: number, e: number, theta: number): number | null {
  const den = 1 + e * Math.cos(theta);
  return den > 1e-12 ? ell / den : null;
}

/** The directrix x = ℓ/e for the polar form, or null for a circle (e = 0), whose directrix has gone off to infinity. */
export function directrixX(ell: number, e: number): number | null {
  return e > 1e-12 ? ell / e : null;
}

/**
 * The points of the focus–directrix curve within distance R of the focus, as
 * polylines (focus at the origin, directrix x = ℓ/e). For e > 1 this includes
 * the second branch, beyond the directrix, where r = ℓ / (e cos θ − 1).
 */
export function focusDirectrixCurves(ell: number, e: number, R: number, n = 1440): Vec[][] {
  const out: Vec[][] = [];
  const collect = (radius: (theta: number) => number | null) => {
    let run: Vec[] = [];
    for (let i = 0; i <= n; i++) {
      const th = -Math.PI + (2 * Math.PI * i) / n;
      const r = radius(th);
      if (r !== null && r <= R) run.push(vec(r * Math.cos(th), r * Math.sin(th)));
      else if (run.length) {
        out.push(run);
        run = [];
      }
    }
    if (run.length) out.push(run);
  };
  collect((th) => polarRadius(ell, e, th));
  // The near branch is sampled from θ = −π to π; a run through θ = ±π is split in two, so join it.
  if (out.length > 1) {
    const first = out[0][0];
    const last = out[out.length - 1][out[out.length - 1].length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-9) {
      const head = out.shift() as Vec[];
      out[out.length - 1] = [...out[out.length - 1], ...head.slice(1)];
    }
  }
  if (e > 1) {
    collect((th) => {
      const den = e * Math.cos(th) - 1;
      return den > 1e-12 ? ell / den : null;
    });
  }
  return out.filter((r) => r.length > 1);
}

/**
 * The direction θ nearest to `theta` at which the near branch is no further
 * than R from the focus (so a dragged point stays on the drawn curve).
 */
export function clampPolarAngle(ell: number, e: number, theta: number, R: number): number {
  let th = Math.atan2(Math.sin(theta), Math.cos(theta));
  if (e < 1e-12 || (e < 1 && ell / (1 - e) <= R)) return th;
  // r ≤ R ⇔ 1 + e cos θ ≥ ℓ / R ⇔ |θ| ≤ acos((ℓ/R − 1)/e)
  const limit = Math.acos(Math.max(-1, Math.min(1, (ell / R - 1) / e)));
  if (Math.abs(th) > limit) th = Math.sign(th || 1) * limit;
  return th;
}

/** Gravitational parameter of the Sun in AU³ per year², so that a 1 AU circular orbit takes one year. */
const GM_SUN = 4 * Math.PI * Math.PI;

/** How fast the angle about the Sun changes, dθ/dt = √(GM ℓ) / r² (equal areas in equal times), in radians per year. */
function orbitAngleRate(ell: number, e: number, theta: number): number {
  const r = polarRadius(ell, e, theta);
  return r === null ? 0 : Math.sqrt(GM_SUN * ell) / (r * r);
}

/** Advance the angle by dt years, in small steps (fast near the Sun, slow far away). */
export function advanceOrbit(ell: number, e: number, theta: number, dt: number): number {
  let th = theta;
  let left = dt;
  for (let guard = 0; guard < 200_000 && Math.abs(left) > 1e-15; guard++) {
    // Steps of at most 0.002 rad, so the fast pass by the Sun is followed as closely as the slow far side.
    const rate = Math.max(1e-9, orbitAngleRate(ell, e, th));
    const h = Math.sign(left) * Math.min(Math.abs(left), 0.002 / rate);
    const k1 = orbitAngleRate(ell, e, th);
    const k2 = orbitAngleRate(ell, e, th + (h * k1) / 2);
    const k3 = orbitAngleRate(ell, e, th + (h * k2) / 2);
    const k4 = orbitAngleRate(ell, e, th + h * k3);
    th += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    left -= h;
  }
  return th;
}

/** Kepler’s third law: the period in years of an orbit with semi-major axis a in AU (null for an open orbit). */
export function orbitPeriod(ell: number, e: number): number | null {
  if (e >= 1) return null;
  const a = ell / (1 - e * e);
  return Math.pow(a, 1.5);
}

/* ------------------------------------------------------------------ */
/* Conic mirrors                                                       */
/* ------------------------------------------------------------------ */

/** The conic A x² + B xy + C y² + D x + E y + F = 0. */
export interface Conic {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
  F: number;
}

export function conicValue(q: Conic, p: Vec): number {
  return q.A * p.x * p.x + q.B * p.x * p.y + q.C * p.y * p.y + q.D * p.x + q.E * p.y + q.F;
}

/** The gradient of the conic's equation: perpendicular to the curve. */
function conicGradient(q: Conic, p: Vec): Vec {
  return vec(2 * q.A * p.x + q.B * p.y + q.D, q.B * p.x + 2 * q.C * p.y + q.E);
}

/** B² − 4AC: negative for an ellipse (or circle), zero for a parabola, positive for a hyperbola. */
export const conicDiscriminant = (q: Conic) => q.B * q.B - 4 * q.A * q.C;

/** The parabola with vertex (h, k) opening upwards with focal length f: x² − 2hx − 4f y + h² + 4fk = 0. Its focus is (h, k + f). */
export const parabolaConic = (f: number, h = 0, k = 0): Conic => ({ A: 1, B: 0, C: 0, D: -2 * h, E: -4 * f, F: h * h + 4 * f * k });

/** x²/a² + y²/b² = 1, cleared of fractions: b²x² + a²y² − a²b² = 0. */
export const ellipseConic = (a: number, b: number): Conic => ({ A: b * b, B: 0, C: a * a, D: 0, E: 0, F: -a * a * b * b });

/** x²/a² − y²/b² = 1, cleared of fractions. */
export const hyperbolaConic = (a: number, b: number): Conic => ({ A: b * b, B: 0, C: -a * a, D: 0, E: 0, F: -a * a * b * b });

/** The circle with centre (h, k) and radius r. */
export const circleConic = (r: number, h = 0, k = 0): Conic => ({ A: 1, B: 0, C: 1, D: -2 * h, E: -2 * k, F: h * h + k * k - r * r });

export interface Mirror {
  conic: Conic;
  /** Which points of the conic are silvered. */
  accept: (p: Vec) => boolean;
}

export interface Hit {
  point: Vec;
  t: number;
  /** Unit normal at the hit, facing the incoming ray. */
  normal: Vec;
}

/** Roots of a t² + b t + c = 0 in increasing order (the linear case when a is negligible). */
function quadraticRoots(a: number, b: number, c: number): number[] {
  const size = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), 1e-300);
  if (Math.abs(a) < 1e-12 * size) {
    return Math.abs(b) < 1e-14 * size ? [] : [-c / b];
  }
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const sq = Math.sqrt(disc);
  // Stable form: avoid subtracting nearly equal numbers.
  const qq = -0.5 * (b + (b >= 0 ? sq : -sq));
  const r1 = qq / a;
  const r2 = qq !== 0 ? c / qq : r1;
  return r1 < r2 ? [r1, r2] : [r2, r1];
}

/** The first point where the ray origin + t·dir (t > minT) meets the silvered part of the mirror. */
export function hitMirror(mirror: Mirror, origin: Vec, dir: Vec, minT = 1e-7): Hit | null {
  const d = unit(dir);
  if (!d) return null;
  const q = mirror.conic;
  const a = q.A * d.x * d.x + q.B * d.x * d.y + q.C * d.y * d.y;
  const b = 2 * q.A * origin.x * d.x + q.B * (origin.x * d.y + origin.y * d.x) + 2 * q.C * origin.y * d.y + q.D * d.x + q.E * d.y;
  const c = conicValue(q, origin);
  for (const t of quadraticRoots(a, b, c)) {
    if (!(t > minT)) continue;
    const point = add(origin, scale(d, t));
    if (!mirror.accept(point)) continue;
    const g = unit(conicGradient(q, point));
    if (!g) continue;
    return { point, t, normal: dot(g, d) > 0 ? scale(g, -1) : g };
  }
  return null;
}

/** The law of reflection: the direction d bounced off a surface with unit normal n, d − 2(d·n)n. */
function reflectDirection(d: Vec, n: Vec): Vec {
  return sub(d, scale(n, 2 * dot(d, n)));
}

export interface RayPath {
  /** The start, then each hit point. */
  points: Vec[];
  /** Unit direction of travel after the last point. */
  finalDir: Vec;
  /** The direction just after each bounce, and the hit it left from. */
  bounces: { point: Vec; dirIn: Vec; dirOut: Vec; normal: Vec }[];
}

/** Follow a ray through up to `maxBounces` reflections. */
export function traceRay(mirror: Mirror, origin: Vec, dir: Vec, maxBounces = 2): RayPath | null {
  let d = unit(dir);
  if (!d) return null;
  let p = origin;
  const points = [origin];
  const bounces: RayPath['bounces'] = [];
  for (let i = 0; i < maxBounces; i++) {
    const hit = hitMirror(mirror, p, d);
    if (!hit) break;
    const out = unit(reflectDirection(d, hit.normal)) as Vec;
    bounces.push({ point: hit.point, dirIn: d, dirOut: out, normal: hit.normal });
    points.push(hit.point);
    p = hit.point;
    d = out;
  }
  return { points, finalDir: d, bounces };
}

/**
 * The point nearest (in least squares) to a set of lines, and the root mean
 * square distance from it to the lines. `behind` is true when the point lies
 * behind the rays on average (they spread out as if from it). Null when the
 * lines are (nearly) parallel and meet nowhere.
 */
export function bestMeetingPoint(lines: { point: Vec; dir: Vec }[]): { point: Vec; rms: number; behind: boolean } | null {
  if (lines.length < 2) return null;
  let m11 = 0;
  let m12 = 0;
  let m22 = 0;
  let r1 = 0;
  let r2 = 0;
  const units: { point: Vec; dir: Vec }[] = [];
  for (const line of lines) {
    const d = unit(line.dir);
    if (!d) continue;
    units.push({ point: line.point, dir: d });
    const a11 = 1 - d.x * d.x;
    const a12 = -d.x * d.y;
    const a22 = 1 - d.y * d.y;
    m11 += a11;
    m12 += a12;
    m22 += a22;
    r1 += a11 * line.point.x + a12 * line.point.y;
    r2 += a12 * line.point.x + a22 * line.point.y;
  }
  if (units.length < 2) return null;
  const det = m11 * m22 - m12 * m12;
  const tr = m11 + m22;
  if (!(det > 1e-10 * tr * tr)) return null;
  const point = vec((m22 * r1 - m12 * r2) / det, (m11 * r2 - m12 * r1) / det);
  let sq = 0;
  let along = 0;
  for (const { point: p, dir: d } of units) {
    const w = sub(point, p);
    const t = dot(w, d);
    along += t;
    sq += dot(w, w) - t * t;
  }
  return { point, rms: Math.sqrt(Math.max(0, sq) / units.length), behind: along < 0 };
}

/** The largest angle between any of the directions and their mean direction (0 for parallel rays); null for no directions. */
export function directionSpread(dirs: Vec[]): number | null {
  const us = dirs.map(unit).filter((d): d is Vec => d !== null);
  if (!us.length) return null;
  const mean = unit(us.reduce((acc, d) => add(acc, d), vec(0, 0)));
  if (!mean) return Math.PI;
  return Math.max(...us.map((d) => Math.acos(Math.max(-1, Math.min(1, dot(d, mean))))));
}
