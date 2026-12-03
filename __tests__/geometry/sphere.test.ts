import { describe, expect, it } from 'vitest';
import {
  EARTH_RADIUS_KM,
  type V3,
  centralAngle,
  cross3,
  dot3,
  fromGnomonic,
  fromLatLon,
  gnomonic,
  greatCircleArc,
  greatCirclePole,
  haversine,
  highestLatitude,
  initialBearing,
  inverseMercatorY,
  lhuilierExcess,
  mercator,
  mercatorY,
  norm3,
  normalize3,
  rhumbLine,
  rhumbPoints,
  sphericalAngle,
  sphericalTriangle,
  toLatLon,
  unwrappedLatLon,
  v3,
  wrapLongitude,
} from '@/lib/geometry/sphere';

/** A small seeded generator, so the random figures are the same every run. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function randomUnit(r: () => number): V3 {
  // Uniform on the sphere: z uniform in [−1, 1], longitude uniform.
  const z = 2 * r() - 1;
  const t = 2 * Math.PI * r();
  const s = Math.sqrt(1 - z * z);
  return v3(s * Math.cos(t), s * Math.sin(t), z);
}

const LONDON = { lat: 51.5074, lon: -0.1278 };
const TOKYO = { lat: 35.6762, lon: 139.6503 };
const NEW_YORK = { lat: 40.7128, lon: -74.006 };

describe('points on the sphere', () => {
  it('latitude and longitude round-trip', () => {
    const r = rng(1);
    for (let i = 0; i < 200; i++) {
      const lat = -89 + 178 * r();
      const lon = -179 + 358 * r();
      const back = toLatLon(fromLatLon(lat, lon));
      expect(back.lat).toBeCloseTo(lat, 9);
      expect(back.lon).toBeCloseTo(lon, 9);
      expect(norm3(fromLatLon(lat, lon))).toBeCloseTo(1, 12);
    }
    expect(fromLatLon(90, 0).z).toBeCloseTo(1, 12);
    expect(normalize3(v3(0, 0, 0))).toBeNull();
  });

  it('the haversine and vector forms of the central angle agree', () => {
    const r = rng(2);
    for (let i = 0; i < 300; i++) {
      const a = { lat: -90 + 180 * r(), lon: -180 + 360 * r() };
      const b = { lat: -90 + 180 * r(), lon: -180 + 360 * r() };
      expect(haversine(a.lat, a.lon, b.lat, b.lon)).toBeCloseTo(centralAngle(fromLatLon(a.lat, a.lon), fromLatLon(b.lat, b.lon)), 9);
    }
  });

  it('London to Tokyo is about 9,560 km along the great circle', () => {
    // London (51.5074° N, 0.1278° W) to Tokyo (35.6762° N, 139.6503° E), R = 6371 km.
    const km = haversine(LONDON.lat, LONDON.lon, TOKYO.lat, TOKYO.lon) * EARTH_RADIUS_KM;
    expect(km).toBeGreaterThan(9540);
    expect(km).toBeLessThan(9580);
    // and the route runs far north, over Siberia
    const top = highestLatitude(fromLatLon(LONDON.lat, LONDON.lon), fromLatLon(TOKYO.lat, TOKYO.lon));
    expect(top).not.toBeNull();
    expect(top!).toBeGreaterThan(60);
  });

  it('great-circle arcs stay on one great circle and have the right length', () => {
    const r = rng(3);
    for (let i = 0; i < 50; i++) {
      const a = randomUnit(r);
      const b = randomUnit(r);
      const arc = greatCircleArc(a, b, 40)!;
      const pole = greatCirclePole(a, b)!;
      let len = 0;
      for (let k = 0; k < arc.length; k++) {
        expect(norm3(arc[k])).toBeCloseTo(1, 12);
        expect(dot3(arc[k], pole)).toBeCloseTo(0, 12);
        if (k > 0) len += centralAngle(arc[k - 1], arc[k]);
      }
      expect(len).toBeCloseTo(centralAngle(a, b), 9);
    }
    expect(greatCircleArc(v3(0, 0, 1), v3(0, 0, -1))).toBeNull();
    expect(greatCircleArc(v3(1, 0, 0), v3(1, 0, 0))).toHaveLength(1);
    expect(greatCirclePole(v3(1, 0, 0), v3(2, 0, 0))).toBeNull();
  });

  it('the highest latitude matches a dense sample of the arc', () => {
    const r = rng(4);
    for (let i = 0; i < 100; i++) {
      const a = randomUnit(r);
      const b = randomUnit(r);
      const arc = greatCircleArc(a, b, 2000);
      if (!arc) continue;
      const sampled = Math.max(...arc.map((p) => toLatLon(p).lat));
      expect(highestLatitude(a, b)!).toBeCloseTo(sampled, 2);
    }
    expect(highestLatitude(v3(0, 0, 1), v3(0, 0, -1))).toBeNull();
  });

  it('initial bearings point the right way', () => {
    expect(initialBearing(0, 0, 10, 0)).toBeCloseTo(0, 9);
    expect(initialBearing(0, 0, 0, 10)).toBeCloseTo(90, 9);
    expect(initialBearing(0, 0, -10, 0)).toBeCloseTo(180, 9);
    // London to Tokyo sets off north-east, not east
    const b = initialBearing(LONDON.lat, LONDON.lon, TOKYO.lat, TOKYO.lon)!;
    expect(b).toBeGreaterThan(20);
    expect(b).toBeLessThan(45);
    expect(initialBearing(90, 0, 10, 10)).toBeNull();
    expect(initialBearing(10, 10, 10, 10)).toBeNull();
  });
});

describe('spherical triangles', () => {
  it('the octant triangle has three right angles and an eighth of the area', () => {
    const t = sphericalTriangle(v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0))!;
    for (const a of t.angles) expect(a).toBeCloseTo(Math.PI / 2, 12);
    expect(t.angleSum).toBeCloseTo((3 * Math.PI) / 2, 12);
    expect(t.excess).toBeCloseTo(Math.PI / 2, 12);
    expect(t.excess).toBeCloseTo((4 * Math.PI) / 8, 12); // area on the unit sphere
    expect(t.fraction).toBeCloseTo(1 / 8, 12);
    // on a sphere of radius R, the area is E R² = 4πR²/8
    const R = 3;
    expect(t.excess * R * R).toBeCloseTo((4 * Math.PI * R * R) / 8, 10);
  });

  it('angles from vectors agree with the spherical law of cosines', () => {
    const r = rng(5);
    for (let i = 0; i < 200; i++) {
      const A = randomUnit(r);
      const B = randomUnit(r);
      const C = randomUnit(r);
      const t = sphericalTriangle(A, B, C);
      if (!t) continue;
      const [a, b, c] = t.sides;
      if (Math.min(Math.sin(b), Math.sin(c)) < 1e-3) continue;
      const cosA = (Math.cos(a) - Math.cos(b) * Math.cos(c)) / (Math.sin(b) * Math.sin(c));
      expect(t.angles[0]).toBeCloseTo(Math.acos(Math.max(-1, Math.min(1, cosA))), 6);
    }
  });

  it('Girard (from the angles) agrees with L’Huilier (from the sides) and with the solid-angle formula', () => {
    const r = rng(6);
    let checked = 0;
    for (let i = 0; i < 500; i++) {
      const A = randomUnit(r);
      const B = randomUnit(r);
      const C = randomUnit(r);
      const t = sphericalTriangle(A, B, C);
      if (!t) continue;
      const l = lhuilierExcess(...t.sides);
      expect(l).not.toBeNull();
      expect(t.excess).toBeCloseTo(l!, 8);
      // Van Oosterom and Strackee: tan(E/2) = |A·(B×C)| / (1 + A·B + B·C + C·A)
      const num = Math.abs(dot3(A, cross3(B, C)));
      const den = 1 + dot3(A, B) + dot3(B, C) + dot3(C, A);
      expect(t.excess).toBeCloseTo(2 * Math.atan2(num, den), 8);
      checked++;
    }
    expect(checked).toBeGreaterThan(450);
  });

  it('Girard’s area agrees with a Monte Carlo count of random points', () => {
    const r = rng(7);
    const samples = Array.from({ length: 40000 }, () => randomUnit(r));
    const corners: [V3, V3, V3][] = [
      [fromLatLon(10, 0), fromLatLon(60, 40), fromLatLon(-5, 70)],
      [fromLatLon(80, 0), fromLatLon(0, -30), fromLatLon(5, 100)],
      [fromLatLon(-20, -20), fromLatLon(-50, 60), fromLatLon(30, 20)],
    ];
    for (const [A, B, C] of corners) {
      const t = sphericalTriangle(A, B, C)!;
      const orient = Math.sign(dot3(A, cross3(B, C)));
      const inside = samples.filter(
        (p) => Math.sign(dot3(p, cross3(A, B))) === orient && Math.sign(dot3(p, cross3(B, C))) === orient && Math.sign(dot3(p, cross3(C, A))) === orient,
      ).length;
      const monteCarlo = (inside / samples.length) * 4 * Math.PI;
      // standard error of the count is about √(f(1 − f)/n) of the whole sphere
      const sigma = Math.sqrt(t.fraction * (1 - t.fraction) / samples.length) * 4 * Math.PI;
      expect(Math.abs(monteCarlo - t.excess)).toBeLessThan(5 * sigma);
    }
  });

  it('small triangles have angle sums close to 180°', () => {
    let previous = Infinity;
    for (const size of [10, 3, 1, 0.3, 0.1]) {
      const t = sphericalTriangle(fromLatLon(20, 30), fromLatLon(20, 30 + size), fromLatLon(20 + size, 30))!;
      const excessDeg = (t.angleSum - Math.PI) / (Math.PI / 180);
      expect(excessDeg).toBeGreaterThan(0);
      expect(excessDeg).toBeLessThan(previous);
      previous = excessDeg;
    }
    expect(previous).toBeLessThan(1e-4);
  });

  it('degenerate triangles give null, not NaN', () => {
    const A = fromLatLon(0, 0);
    expect(sphericalTriangle(A, A, fromLatLon(10, 10))).toBeNull();
    expect(sphericalTriangle(fromLatLon(0, 0), fromLatLon(0, 40), fromLatLon(0, 100))).toBeNull(); // on the equator
    expect(sphericalTriangle(A, fromLatLon(0, 180), fromLatLon(30, 30))).toBeNull(); // opposite corners
    expect(sphericalAngle(A, A, fromLatLon(1, 1))).toBeNull();
    expect(lhuilierExcess(0, 1, 1)).toBeNull();
    expect(lhuilierExcess(3, 3, 3)).toBeNull();
    expect(lhuilierExcess(0.1, 0.1, 0.5)).toBeNull();
  });
});

describe('rhumb lines and Mercator', () => {
  it('Mercator’s ψ round-trips and is infinite at the poles', () => {
    for (const lat of [-85, -40, 0, 12.5, 60, 85]) expect(inverseMercatorY(mercatorY(lat))).toBeCloseTo(lat, 10);
    expect(mercatorY(90)).toBe(Infinity);
    expect(mercatorY(-90)).toBe(-Infinity);
    expect(mercator(0, 180).x).toBeCloseTo(Math.PI, 12);
  });

  it('wraps longitude differences the short way round', () => {
    expect(wrapLongitude(190)).toBeCloseTo(-170, 12);
    expect(wrapLongitude(-190)).toBeCloseTo(170, 12);
    expect(wrapLongitude(180)).toBe(180);
    expect(wrapLongitude(-180)).toBe(180);
    expect(wrapLongitude(30)).toBeCloseTo(30, 12);
  });

  it('a rhumb line is never shorter than the great circle', () => {
    const r = rng(8);
    for (let i = 0; i < 500; i++) {
      const a = { lat: -85 + 170 * r(), lon: -180 + 360 * r() };
      const b = { lat: -85 + 170 * r(), lon: -180 + 360 * r() };
      const gc = haversine(a.lat, a.lon, b.lat, b.lon);
      const rl = rhumbLine(a.lat, a.lon, b.lat, b.lon).distance;
      expect(rl).toBeGreaterThanOrEqual(gc - 1e-9);
      expect(Number.isFinite(rl)).toBe(true);
    }
    // along the equator and along a meridian the two agree
    expect(rhumbLine(0, 0, 0, 50).distance).toBeCloseTo(50 * (Math.PI / 180), 12);
    expect(rhumbLine(10, 20, 60, 20).distance).toBeCloseTo(50 * (Math.PI / 180), 12);
    // to the pole the rhumb line is the meridian
    expect(rhumbLine(30, 20, 90, 100).distance).toBeCloseTo(60 * (Math.PI / 180), 12);
    expect(rhumbLine(30, 20, 90, 100).bearing).toBe(0);
  });

  it('the rhumb line’s length matches summing its own points, and New York–London rhumb is longer', () => {
    const pts = rhumbPoints(NEW_YORK.lat, NEW_YORK.lon, LONDON.lat, LONDON.lon, 4000);
    let len = 0;
    for (let k = 1; k < pts.length; k++) len += haversine(pts[k - 1].lat, pts[k - 1].lon, pts[k].lat, pts[k].lon);
    const rl = rhumbLine(NEW_YORK.lat, NEW_YORK.lon, LONDON.lat, LONDON.lon);
    expect(len).toBeCloseTo(rl.distance, 6);
    expect(rl.distance).toBeGreaterThan(haversine(NEW_YORK.lat, NEW_YORK.lon, LONDON.lat, LONDON.lon));
  });

  it('the Mercator image of a rhumb line is straight, at its constant bearing', () => {
    const r = rng(9);
    for (let i = 0; i < 50; i++) {
      const a = { lat: -70 + 140 * r(), lon: -180 + 360 * r() };
      const b = { lat: -70 + 140 * r(), lon: -180 + 360 * r() };
      const pts = rhumbPoints(a.lat, a.lon, b.lat, b.lon, 50).map((p) => mercator(p.lat, p.lon));
      const p0 = pts[0];
      const p1 = pts[pts.length - 1];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      for (const p of pts) expect(Math.abs((p.x - p0.x) * dy - (p.y - p0.y) * dx) / len).toBeLessThan(1e-9);
      const bearing = rhumbLine(a.lat, a.lon, b.lat, b.lon).bearing;
      expect(Math.atan2(dx, dy)).toBeCloseTo(Math.atan2(Math.sin(bearing * (Math.PI / 180)), Math.cos(bearing * (Math.PI / 180))), 9);
    }
  });

  it('unwraps longitudes along a path that crosses the date line', () => {
    const arc = greatCircleArc(fromLatLon(-33.87, 151.21), fromLatLon(-33.45, -70.67), 100)!;
    const ll = unwrappedLatLon(arc);
    for (let k = 1; k < ll.length; k++) expect(Math.abs(ll[k].lon - ll[k - 1].lon)).toBeLessThan(10);
    expect(ll[ll.length - 1].lon).toBeCloseTo(-70.67 + 360, 6);
  });
});

describe('the gnomonic projection', () => {
  it('sends great circles to straight lines', () => {
    const r = rng(10);
    for (let i = 0; i < 40; i++) {
      const pole = randomUnit(r);
      // points of the great circle square to `pole`, on the northern hemisphere
      const e1 = normalize3(cross3(pole, v3(0.3, 0.5, 0.8)))!;
      const e2 = cross3(pole, e1);
      const images = [];
      for (let k = 0; k < 60; k++) {
        const t = (2 * Math.PI * k) / 60;
        const p = v3(e1.x * Math.cos(t) + e2.x * Math.sin(t), e1.y * Math.cos(t) + e2.y * Math.sin(t), e1.z * Math.cos(t) + e2.z * Math.sin(t));
        if (p.z < 0.2) continue;
        images.push(gnomonic(p)!);
      }
      if (images.length < 3) continue;
      const [p0, p1] = [images[0], images[images.length - 1]];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-3) continue;
      for (const q of images) expect(Math.abs((q.x - p0.x) * dy - (q.y - p0.y) * dx) / len).toBeLessThan(1e-9);
    }
  });

  it('round-trips and has no image for the southern hemisphere', () => {
    const p = fromLatLon(50, 30);
    const back = fromGnomonic(gnomonic(p)!);
    expect(back.x).toBeCloseTo(p.x, 12);
    expect(back.y).toBeCloseTo(p.y, 12);
    expect(back.z).toBeCloseTo(p.z, 12);
    expect(gnomonic(fromLatLon(0, 10))).toBeNull();
    expect(gnomonic(fromLatLon(-30, 10))).toBeNull();
  });
});
