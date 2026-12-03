/**
 * Geometry on a sphere: points as unit vectors and as latitude and longitude,
 * great circles (the "lines" of the sphere), spherical triangles with their
 * angles, angle excess and area, great-circle and rhumb-line distances, and
 * the Mercator and gnomonic projections.
 *
 * Conventions:
 *  - Vectors are in 3D with z up: the north pole is (0, 0, 1), and longitude 0
 *    lies along +x. `fromLatLon` takes degrees (as maps do); everything else
 *    returns radians unless its name says otherwise.
 *  - A spherical triangle is the one whose sides are the shorter great-circle
 *    arcs between its corners (each side less than half a great circle).
 *  - Lengths and areas are for the unit sphere; multiply by R or R² for a
 *    sphere of radius R.
 *  - Functions that cannot answer (two corners equal or opposite, three corners
 *    on one great circle) return null rather than NaN.
 */

export interface V3 {
  x: number;
  y: number;
  z: number;
}

/** Tolerance for "the same direction" and "on one great circle". */
const EPS = 1e-10;

/** The Earth's mean radius, km. */
export const EARTH_RADIUS_KM = 6371;

const D = Math.PI / 180;

export const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const dot3 = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const norm3 = (a: V3): number => Math.hypot(a.x, a.y, a.z);
export const scale3 = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const sub3 = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/** a scaled to length 1, or null for the zero vector. */
export function normalize3(a: V3): V3 | null {
  const n = norm3(a);
  return n > EPS ? scale3(a, 1 / n) : null;
}

/** The unit vector at latitude `lat` and longitude `lon`, both in degrees. */
export function fromLatLon(lat: number, lon: number): V3 {
  const p = lat * D;
  const l = lon * D;
  return { x: Math.cos(p) * Math.cos(l), y: Math.cos(p) * Math.sin(l), z: Math.sin(p) };
}

/** Latitude in [−90°, 90°] and longitude in (−180°, 180°] of a non-zero vector, in degrees. */
export function toLatLon(v: V3): { lat: number; lon: number } {
  const lat = Math.atan2(v.z, Math.hypot(v.x, v.y)) / D;
  let lon = Math.atan2(v.y, v.x) / D;
  if (lon <= -180) lon += 360;
  return { lat, lon };
}

/** The angle between two directions at the centre (the great-circle distance on the unit sphere), radians in [0, π]. */
export function centralAngle(a: V3, b: V3): number {
  return Math.atan2(norm3(cross3(a, b)), dot3(a, b));
}

/** The same central angle from latitudes and longitudes in degrees, by the haversine formula. */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const s1 = Math.sin(((lat2 - lat1) * D) / 2);
  const s2 = Math.sin(((lon2 - lon1) * D) / 2);
  const h = s1 * s1 + Math.cos(lat1 * D) * Math.cos(lat2 * D) * s2 * s2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, h))));
}

/**
 * Points along the shorter great-circle arc from a to b (n + 1 of them, both
 * ends included). Null when a and b are opposite (every great circle through
 * them is equally short) or either is the zero vector; a single point when they coincide.
 */
export function greatCircleArc(a: V3, b: V3, n = 64): V3[] | null {
  const ua = normalize3(a);
  const ub = normalize3(b);
  if (!ua || !ub) return null;
  const theta = centralAngle(ua, ub);
  if (theta < EPS) return [ua];
  if (Math.PI - theta < 1e-7) return null;
  const s = Math.sin(theta);
  const out: V3[] = [];
  const steps = Math.max(1, Math.round(n));
  for (let i = 0; i <= steps; i++) {
    const t = (theta * i) / steps;
    const ka = Math.sin(theta - t) / s;
    const kb = Math.sin(t) / s;
    out.push({ x: ka * ua.x + kb * ub.x, y: ka * ua.y + kb * ub.y, z: ka * ua.z + kb * ub.z });
  }
  return out;
}

/** The pole of the great circle through a and b (a unit vector square to its plane), or null if a and b are equal or opposite. */
export function greatCirclePole(a: V3, b: V3): V3 | null {
  return normalize3(cross3(a, b));
}

/**
 * The angle at corner A of the spherical triangle ABC: the angle between the
 * great-circle arcs AB and AC where they leave A, radians in [0, π]. Null if
 * B or C coincides with A or is opposite it.
 */
export function sphericalAngle(A: V3, B: V3, C: V3): number | null {
  const a = normalize3(A);
  if (!a) return null;
  // Directions of the arcs at A: the parts of B and C square to A.
  const tb = sub3(B, scale3(a, dot3(a, B)));
  const tc = sub3(C, scale3(a, dot3(a, C)));
  const nb = norm3(tb);
  const nc = norm3(tc);
  if (nb < 1e-9 * Math.max(1, norm3(B)) || nc < 1e-9 * Math.max(1, norm3(C))) return null;
  return Math.atan2(norm3(cross3(tb, tc)), dot3(tb, tc));
}

export interface SphericalTriangle {
  /** Angles at A, B, C, radians. */
  angles: [number, number, number];
  /** Their sum, radians (more than π for every proper triangle). */
  angleSum: number;
  /** Angle sum − π: by Girard's theorem, the area on the unit sphere. */
  excess: number;
  /** Sides a = BC, b = CA, c = AB as central angles (lengths on the unit sphere), radians. */
  sides: [number, number, number];
  /** The area as a fraction of the whole sphere, excess / 4π. */
  fraction: number;
}

/**
 * Angles, sides, excess and area of the spherical triangle with corners A, B, C
 * (any non-zero vectors; they are scaled onto the unit sphere). Null when two
 * corners coincide or are opposite, or all three lie on one great circle.
 */
export function sphericalTriangle(A: V3, B: V3, C: V3): SphericalTriangle | null {
  const a = normalize3(A);
  const b = normalize3(B);
  const c = normalize3(C);
  if (!a || !b || !c) return null;
  if (Math.abs(dot3(a, cross3(b, c))) < 1e-9) return null;
  const angA = sphericalAngle(a, b, c);
  const angB = sphericalAngle(b, c, a);
  const angC = sphericalAngle(c, a, b);
  if (angA === null || angB === null || angC === null) return null;
  const angleSum = angA + angB + angC;
  const excess = angleSum - Math.PI;
  return {
    angles: [angA, angB, angC],
    angleSum,
    excess,
    sides: [centralAngle(b, c), centralAngle(c, a), centralAngle(a, b)],
    fraction: excess / (4 * Math.PI),
  };
}

/**
 * The angle excess of a spherical triangle from its three sides alone, by
 * L'Huilier's formula: tan(E/4) = √(tan(s/2) tan((s−a)/2) tan((s−b)/2) tan((s−c)/2)),
 * with s the semi-perimeter. Sides are central angles in radians, each in (0, π).
 * Null if the sides break the triangle inequality or a side is not in (0, π).
 */
export function lhuilierExcess(a: number, b: number, c: number): number | null {
  if (![a, b, c].every((x) => Number.isFinite(x) && x > 0 && x < Math.PI)) return null;
  const s = (a + b + c) / 2;
  if (s >= Math.PI) return null;
  const terms = [s, s - a, s - b, s - c].map((x) => Math.tan(x / 2));
  if (terms.some((t) => t < -1e-15)) return null;
  const product = terms.reduce((p, t) => p * Math.max(0, t), 1);
  return 4 * Math.atan(Math.sqrt(product));
}

/**
 * Initial bearing of the great-circle route from point 1 to point 2, degrees
 * clockwise from north in [0°, 360°). Null when the points coincide or are
 * opposite, or the start is at a pole (where "north" has no direction).
 */
export function initialBearing(lat1: number, lon1: number, lat2: number, lon2: number): number | null {
  if (Math.abs(lat1) > 90 - 1e-9) return null;
  const a = fromLatLon(lat1, lon1);
  const b = fromLatLon(lat2, lon2);
  const theta = centralAngle(a, b);
  if (theta < EPS || Math.PI - theta < 1e-7) return null;
  const p1 = lat1 * D;
  const p2 = lat2 * D;
  const dl = (lon2 - lon1) * D;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / D + 360) % 360;
}

/**
 * The highest latitude (degrees) reached anywhere on the shorter great-circle
 * arc from a to b: either an end, or the arc's northernmost point if the arc
 * passes it. Null when the arc is not unique (opposite points).
 */
export function highestLatitude(a: V3, b: V3): number | null {
  const ua = normalize3(a);
  const ub = normalize3(b);
  if (!ua || !ub) return null;
  const theta = centralAngle(ua, ub);
  const zEnds = Math.max(ua.z, ub.z);
  const latOf = (z: number) => Math.asin(Math.max(-1, Math.min(1, z))) / D;
  if (theta < EPS) return latOf(ua.z);
  if (Math.PI - theta < 1e-7) return null;
  // The arc is p(t) = a cos t + u sin t for t in [0, θ], u the unit vector towards b square to a.
  const u = normalize3(sub3(ub, scale3(ua, dot3(ua, ub))));
  if (!u) return latOf(zEnds);
  const peak = Math.atan2(u.z, ua.z);
  const t = peak < 0 ? peak + 2 * Math.PI : peak;
  if (t > 0 && t < theta) return latOf(Math.hypot(ua.z, u.z));
  return latOf(zEnds);
}

/* ------------------------------------------------------------------ */
/* Rhumb lines and the Mercator projection                             */
/* ------------------------------------------------------------------ */

/** Mercator's stretched latitude ψ = ln tan(π/4 + φ/2), for φ in degrees; ±Infinity at the poles. */
export function mercatorY(lat: number): number {
  if (lat >= 90) return Infinity;
  if (lat <= -90) return -Infinity;
  return Math.log(Math.tan(Math.PI / 4 + (lat * D) / 2));
}

/** The latitude (degrees) whose Mercator ψ is y. */
export function inverseMercatorY(y: number): number {
  return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / D;
}

/** The Mercator map of a point: x is the longitude in radians, y is ψ. */
export function mercator(lat: number, lon: number): { x: number; y: number } {
  return { x: lon * D, y: mercatorY(lat) };
}

/** A longitude difference reduced to (−180°, 180°], so a route goes the short way round. */
export function wrapLongitude(dLon: number): number {
  let d = ((dLon + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

interface Rhumb {
  /** Length on the unit sphere, radians of arc. */
  distance: number;
  /** The constant bearing, degrees clockwise from north in [0°, 360°). */
  bearing: number;
}

/**
 * The rhumb line (loxodrome) from point 1 to point 2: the route that keeps a
 * constant compass bearing, a straight line on a Mercator map, going the
 * short way round in longitude. Its length is √(Δφ² + q²Δλ²), where
 * q = Δφ/Δψ (or cos φ along a parallel). Degrees in, radians of arc out.
 */
export function rhumbLine(lat1: number, lon1: number, lat2: number, lon2: number): Rhumb {
  const p1 = lat1 * D;
  const p2 = lat2 * D;
  const dPhi = p2 - p1;
  const dLambda = wrapLongitude(lon2 - lon1) * D;
  const dPsi = mercatorY(lat2) - mercatorY(lat1);
  let q: number;
  if (!Number.isFinite(dPsi)) q = 0; // to or from a pole: along a meridian
  else if (Math.abs(dPsi) > 1e-12) q = dPhi / dPsi;
  else q = Math.cos(p1);
  const distance = Math.sqrt(dPhi * dPhi + q * q * dLambda * dLambda);
  const bearing = Number.isFinite(dPsi) ? (Math.atan2(dLambda, dPsi) / D + 360) % 360 : dPhi >= 0 ? 0 : 180;
  return { distance, bearing };
}

/**
 * Points (latitude, unwrapped longitude, degrees) along the rhumb line from
 * point 1 to point 2: longitude moves in proportion to Mercator's ψ, so the
 * route is straight on the map. The longitudes run continuously from lon1 and
 * may leave (−180°, 180°].
 */
export function rhumbPoints(lat1: number, lon1: number, lat2: number, lon2: number, n = 64): { lat: number; lon: number }[] {
  const dLon = wrapLongitude(lon2 - lon1);
  const psi1 = mercatorY(lat1);
  const dPsi = mercatorY(lat2) - psi1;
  const steps = Math.max(1, Math.round(n));
  const out: { lat: number; lon: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = lat1 + t * (lat2 - lat1);
    let f: number;
    if (!Number.isFinite(dPsi)) f = i === steps ? 1 : 0;
    else if (Math.abs(dPsi) > 1e-12) f = (mercatorY(lat) - psi1) / dPsi;
    else f = t;
    out.push({ lat, lon: lon1 + f * dLon });
  }
  return out;
}

/** Latitudes and longitudes (degrees) of points along a path of unit vectors, with longitudes unwrapped so the path runs continuously. */
export function unwrappedLatLon(path: readonly V3[]): { lat: number; lon: number }[] {
  const out: { lat: number; lon: number }[] = [];
  for (const p of path) {
    const ll = toLatLon(p);
    if (out.length > 0) {
      const prev = out[out.length - 1].lon;
      ll.lon = prev + wrapLongitude(ll.lon - prev);
    }
    out.push(ll);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The gnomonic projection                                             */
/* ------------------------------------------------------------------ */

/**
 * The gnomonic projection from the centre of the unit sphere onto the plane
 * touching it at the north pole: (x, y, z) ↦ (x/z, y/z). Every great circle
 * becomes a straight line. Null for points on or below the equator, which
 * have no image.
 */
export function gnomonic(v: V3): { x: number; y: number } | null {
  if (!(v.z > EPS * norm3(v))) return null;
  return { x: v.x / v.z, y: v.y / v.z };
}

/** The point of the northern hemisphere whose gnomonic image is (x, y). */
export function fromGnomonic(p: { x: number; y: number }): V3 {
  const n = Math.hypot(p.x, p.y, 1);
  return { x: p.x / n, y: p.y / n, z: 1 / n };
}
