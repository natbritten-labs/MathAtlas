/**
 * Geometrical optics: reflection and refraction in vector form, Fermat's principle of least time,
 * the Fresnel reflectances, and a two-dimensional ray tracer through any arrangement of flat and
 * spherical surfaces (lenses, mirrors, prisms, fibres). Thin-lens and mirror formulas are here too,
 * so the tracer can be checked against them.
 */

export type Vec = [number, number];

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s];
export const normalize = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1]);
  return l > 0 ? [a[0] / l, a[1] / l] : [0, 0];
};

/** Mirror reflection of direction d in a surface with unit normal n. */
export function reflect(d: Vec, n: Vec): Vec {
  const k = 2 * dot(d, n);
  return [d[0] - k * n[0], d[1] - k * n[1]];
}

/**
 * Snell's law in vector form for a unit direction d meeting a surface with unit normal n facing the
 * incoming ray (d·n < 0), from index n1 to n2. Returns null for total internal reflection.
 */
export function refract(d: Vec, n: Vec, n1: number, n2: number): Vec | null {
  const eta = n1 / n2;
  const cosi = -dot(d, n);
  const k = 1 - eta * eta * (1 - cosi * cosi);
  if (k < 0) return null;
  const cost = Math.sqrt(k);
  return normalize([eta * d[0] + (eta * cosi - cost) * n[0], eta * d[1] + (eta * cosi - cost) * n[1]]);
}

/** Snell's law for angles from the normal: n₁ sin θ₁ = n₂ sin θ₂. NaN beyond the critical angle. */
export function snellAngle(theta1: number, n1: number, n2: number): number {
  const s = (n1 / n2) * Math.sin(theta1);
  return Math.abs(s) > 1 ? NaN : Math.asin(s);
}

/** Critical angle for total internal reflection going from n1 into a smaller n2. */
export function criticalAngle(n1: number, n2: number): number {
  return n2 < n1 ? Math.asin(n2 / n1) : NaN;
}

/**
 * Fresnel power reflectances for light polarised perpendicular (s) and parallel (p) to the plane
 * of incidence, at angle of incidence θ from n1 into n2. Both 1 beyond the critical angle.
 */
export function fresnel(theta: number, n1: number, n2: number): { s: number; p: number } {
  const ci = Math.cos(theta);
  const st = (n1 / n2) * Math.sin(theta);
  if (st >= 1) return { s: 1, p: 1 };
  const ct = Math.sqrt(1 - st * st);
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct);
  const rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  return { s: rs * rs, p: rp * rp };
}

/** Brewster's angle, where reflected light is completely s-polarised: tan θ_B = n₂/n₁. */
export function brewsterAngle(n1: number, n2: number): number {
  return Math.atan2(n2, n1);
}

// ---------------------------------------------------------------------------
// Fermat's principle: the lifeguard problem
// ---------------------------------------------------------------------------

/**
 * A lifeguard at (0, a) on land (speed v1, above the shoreline y = 0) runs to the water's edge at
 * (x, 0) and swims to a swimmer at (L, −b) at speed v2. Total time for crossing point x.
 */
export function crossingTime(x: number, a: number, b: number, L: number, v1: number, v2: number): number {
  return Math.hypot(x, a) / v1 + Math.hypot(L - x, b) / v2;
}

/** The crossing point of least time, by golden-section search (the time is convex in x). */
export function fastestCrossing(a: number, b: number, L: number, v1: number, v2: number): number {
  let lo = Math.min(0, L);
  let hi = Math.max(0, L);
  const phi = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - phi * (hi - lo);
  let x2 = lo + phi * (hi - lo);
  let f1 = crossingTime(x1, a, b, L, v1, v2);
  let f2 = crossingTime(x2, a, b, L, v1, v2);
  for (let i = 0; i < 200 && hi - lo > 1e-12 * (1 + Math.abs(L)); i++) {
    if (f1 < f2) {
      hi = x2;
      x2 = x1;
      f2 = f1;
      x1 = hi - phi * (hi - lo);
      f1 = crossingTime(x1, a, b, L, v1, v2);
    } else {
      lo = x1;
      x1 = x2;
      f1 = f2;
      x2 = lo + phi * (hi - lo);
      f2 = crossingTime(x2, a, b, L, v1, v2);
    }
  }
  return 0.5 * (lo + hi);
}

// ---------------------------------------------------------------------------
// Thin lenses and mirrors
// ---------------------------------------------------------------------------

/**
 * Thin-lens equation 1/u + 1/v = 1/f with distances measured positive for a real object (to the
 * left) and a real image (to the right). Infinite when the object is at the focus.
 */
export function thinLensImage(u: number, f: number): number {
  const inv = 1 / f - 1 / u;
  return Math.abs(inv) < 1e-12 ? Infinity : 1 / inv;
}

/** Lateral magnification −v/u. */
export function magnification(u: number, v: number): number {
  return -v / u;
}

/**
 * Lensmaker's equation for a thick lens of index n in air: 1/f = (n − 1)(1/R₁ − 1/R₂ + (n − 1)d/(nR₁R₂)).
 * Radii are positive when the centre of curvature is to the right of the surface.
 */
export function lensmaker(n: number, R1: number, R2: number, thickness = 0): number {
  const inv = (n - 1) * (1 / R1 - 1 / R2 + ((n - 1) * thickness) / (n * R1 * R2));
  return 1 / inv;
}

// ---------------------------------------------------------------------------
// A general two-dimensional ray tracer
// ---------------------------------------------------------------------------

/**
 * A surface between two media. A segment's front is to the right of the direction a → b; an arc's
 * front is outside its circle. `front` and `back` are the refractive indices on each side, or the
 * surface is a mirror (it reflects everything) or an absorber (rays stop on it).
 */
export type Surface = (
  | { kind: 'segment'; a: Vec; b: Vec }
  | { kind: 'arc'; centre: Vec; radius: number; /** Only the part of the circle within this angular range counts (radians, from start going anticlockwise). */ start?: number; sweep?: number }
) & { front: number; back: number; mirror?: boolean; absorber?: boolean };

interface Hit {
  t: number;
  point: Vec;
  /** Unit normal pointing to the front side. */
  normal: Vec;
  surface: number;
}

function intersect(o: Vec, d: Vec, s: Surface, index: number): Hit | null {
  const EPS = 1e-9;
  if (s.kind === 'segment') {
    const e = sub(s.b, s.a);
    const den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-14) return null;
    const w = sub(s.a, o);
    const t = (w[0] * e[1] - w[1] * e[0]) / den;
    const u = (w[0] * d[1] - w[1] * d[0]) / den;
    if (t <= EPS || u < -1e-12 || u > 1 + 1e-12) return null;
    const normal = normalize([e[1], -e[0]]);
    return { t, point: add(o, scale(d, t)), normal, surface: index };
  }
  const oc = sub(o, s.centre);
  const b = dot(oc, d);
  const c = dot(oc, oc) - s.radius * s.radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  for (const t of [-b - sq, -b + sq]) {
    if (t <= EPS) continue;
    const p = add(o, scale(d, t));
    const rel = sub(p, s.centre);
    if (s.sweep !== undefined) {
      const ang = Math.atan2(rel[1], rel[0]);
      let from = ang - (s.start ?? 0);
      from = ((from % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (from > s.sweep + 1e-12) continue;
    }
    return { t, point: p, normal: scale(rel, 1 / s.radius), surface: index };
  }
  return null;
}

interface TraceEvent {
  point: Vec;
  surface: number;
  kind: 'refract' | 'reflect' | 'total' | 'mirror' | 'absorb';
  /** Index of refraction before and after (equal for reflections). */
  n1: number;
  n2: number;
  /** Angle of incidence from the normal. */
  incidence: number;
}

export interface TraceResult {
  points: Vec[];
  events: TraceEvent[];
  /** Direction of the last segment (which runs to `escapeLength` beyond the last hit). */
  direction: Vec;
  escaped: boolean;
}

/**
 * Follow a ray from `origin` along `direction` through the surfaces. At each boundary it refracts,
 * unless that is impossible (total internal reflection) or `choose` asks for the reflection. Stops
 * after `maxEvents` hits or when it escapes.
 */
export function trace(
  origin: Vec,
  direction: Vec,
  surfaces: readonly Surface[],
  {
    maxEvents = 60,
    escapeLength = 10,
    choose,
  }: { maxEvents?: number; escapeLength?: number; choose?: (hitNumber: number, surface: number) => 'refract' | 'reflect' } = {},
): TraceResult {
  let o = origin;
  let d = normalize(direction);
  const points: Vec[] = [o];
  const events: TraceEvent[] = [];
  for (let k = 0; k < maxEvents; k++) {
    let best: Hit | null = null;
    surfaces.forEach((s, i) => {
      const h = intersect(o, d, s, i);
      if (h && (!best || h.t < best.t)) best = h;
    });
    if (!best) {
      points.push(add(o, scale(d, escapeLength)));
      return { points, events, direction: d, escaped: true };
    }
    const hit: Hit = best;
    const s = surfaces[hit.surface];
    points.push(hit.point);
    const fromFront = dot(d, hit.normal) < 0;
    const n = fromFront ? hit.normal : scale(hit.normal, -1);
    const n1 = fromFront ? s.front : s.back;
    const n2 = fromFront ? s.back : s.front;
    const incidence = Math.acos(Math.min(1, Math.abs(dot(d, n))));
    if (s.absorber) {
      events.push({ point: hit.point, surface: hit.surface, kind: 'absorb', n1, n2: n1, incidence });
      return { points, events, direction: d, escaped: false };
    }
    if (s.mirror) {
      d = normalize(reflect(d, n));
      events.push({ point: hit.point, surface: hit.surface, kind: 'mirror', n1, n2: n1, incidence });
    } else {
      const refracted = refract(d, n, n1, n2);
      const wantReflect = choose?.(k, hit.surface) === 'reflect';
      if (!refracted) {
        d = normalize(reflect(d, n));
        events.push({ point: hit.point, surface: hit.surface, kind: 'total', n1, n2: n1, incidence });
      } else if (wantReflect) {
        d = normalize(reflect(d, n));
        events.push({ point: hit.point, surface: hit.surface, kind: 'reflect', n1, n2: n1, incidence });
      } else {
        d = refracted;
        events.push({ point: hit.point, surface: hit.surface, kind: 'refract', n1, n2, incidence });
      }
    }
    o = hit.point;
  }
  return { points, events, direction: d, escaped: false };
}

/** Where a ray (point p, direction d) crosses the axis y = 0, or NaN if it runs parallel to it. */
export function axisCrossing(p: Vec, d: Vec): number {
  if (Math.abs(d[1]) < 1e-14) return NaN;
  return p[0] - (p[1] * d[0]) / d[1];
}

/**
 * A biconvex or other spherical lens of index n centred at x = cx on the axis: two arcs with
 * radii R1 (left surface) and R2 (right surface), sign convention as in `lensmaker`, centre
 * thickness d, semi-aperture h. A radius of a million or more means a flat face. Returns the surfaces for `trace` (glass on the back side).
 */
export function sphericalLens(cx: number, R1: number, R2: number, thickness: number, n: number, h: number, outside = 1): Surface[] {
  const v1 = cx - thickness / 2;
  const v2 = cx + thickness / 2;
  const arc = (vertex: number, R: number, left: boolean): Surface => {
    // A circle this large is a flat face, and hitting it as a circle would lose rays to rounding.
    if (Math.abs(R) >= 1e6) {
      const sign = left ? 1 : -1;
      return { kind: 'segment', a: [vertex, sign * h], b: [vertex, -sign * h], front: outside, back: n };
    }
    const centre: Vec = [vertex + R, 0];
    const half = Math.asin(Math.min(1, h / Math.abs(R)));
    // The part of the circle facing the vertex.
    const facing = R > 0 ? Math.PI : 0;
    // A surface whose centre lies inside the lens (convex) has glass inside its circle.
    const glassInside = left ? R > 0 : R < 0;
    return {
      kind: 'arc',
      centre,
      radius: Math.abs(R),
      start: facing - half,
      sweep: 2 * half,
      front: glassInside ? outside : n,
      back: glassInside ? n : outside,
    };
  };
  return [arc(v1, R1, true), arc(v2, R2, false)];
}

/**
 * Trace a ray parallel to the axis at height y through surfaces and return where it crosses the
 * axis after them: the marginal focus for that height. NaN if it does not get through.
 */
export function parallelRayFocus(y: number, surfaces: readonly Surface[], startX = -10): number {
  const r = trace([startX, y], [1, 0], surfaces, { escapeLength: 1 });
  if (!r.escaped || r.events.some((e) => e.kind === 'total')) return NaN;
  const last = r.points[r.points.length - 2];
  return axisCrossing(last, r.direction);
}
