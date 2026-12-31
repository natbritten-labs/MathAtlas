import { describe, expect, it } from 'vitest';
import {
  EDGE, ECLIPTIC_POLE, OBLIQUITY, RAD, STARS, circleImage, direction, halfDay, height, midnightDay, onEcliptic, project, reach, zenith,
} from '@/lib/geometry/astrolabe';
import { centralAngle, cross3, dot3, normalize3, scale3, v3, type V3 } from '@/lib/geometry/sphere';

/** Repeatable luck */
function luck(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const add = (a: V3, b: V3) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
/** Points of the circle this far from a pole */
function ring(pole: V3, away: number, n = 40): V3[] {
  const u = normalize3(cross3(pole, Math.abs(pole.x) < 0.8 ? v3(1, 0, 0) : v3(0, 1, 0)))!;
  const w = cross3(pole, u);
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    return add(scale3(pole, Math.cos(away)), add(scale3(u, Math.sin(away) * Math.cos(t)), scale3(w, Math.sin(away) * Math.sin(t))));
  });
}
/** The circle through three points, by elementary geometry and without our formula */
function through([a, b, c]: [number, number][]) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const q = (p: [number, number]) => p[0] ** 2 + p[1] ** 2;
  const x = (q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d;
  const y = (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d;
  return { x, y, radius: Math.hypot(a[0] - x, a[1] - y) };
}
/** Spherical trigonometry on its own: hour angle in, height out */
const heightByCosines = (dec: number, hour: number, lat: number) =>
  Math.asin(Math.sin(lat * RAD) * Math.sin(dec * RAD) + Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(hour * RAD)) / RAD;
/** From hours, minutes and degrees, minutes */
const at = (h: number, m: number, d: number, dm: number) => [15 * (h + m / 60), Math.sign(d) * (Math.abs(d) + dm / 60)];

describe('the projection', () => {
  it('puts each point on the straight line from the south pole to the star', () => {
    const next = luck(3);
    for (let i = 0; i < 200; i++) {
      const v = direction(next() * 360, next() * 170 - 85);
      const [x, y] = project(v);
      const line = cross3(add(v, v3(0, 0, 1)), v3(x, y, 1));
      expect(Math.hypot(line.x, line.y, line.z)).toBeLessThan(1e-12);
    }
  });

  it('turns circles into circles', () => {
    const next = luck(11);
    for (let i = 0; i < 300; i++) {
      const pole = direction(next() * 360, next() * 180 - 90);
      const away = 0.05 + next() * 1.45;
      // Stay clear of circles that pass close to the south pole
      if (Math.abs(Math.acos(-pole.z) - away) < 0.1) continue;
      const image = ring(pole, away).map(project);
      const fit = through([image[0], image[13], image[27]]);
      for (const [x, y] of image) expect(Math.abs(Math.hypot(x - fit.x, y - fit.y) / fit.radius - 1)).toBeLessThan(1e-9);
      const ours = circleImage(pole, Math.cos(away))!;
      expect(ours.x).toBeCloseTo(fit.x, 7);
      expect(ours.y).toBeCloseTo(fit.y, 7);
      expect(ours.radius).toBeCloseTo(fit.radius, 7);
    }
  });

  it('turns a circle through the south pole into a line', () => {
    const pole = direction(40, -30);
    expect(circleImage(pole, -pole.z)).toBeNull();
    const [a, ...rest] = ring(pole, Math.acos(-pole.z), 41).filter((v) => v.z > -0.99).map(project);
    const b = rest[9];
    for (const p of rest) expect(Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))).toBeLessThan(1e-9);
  });

  it('keeps angles', () => {
    const next = luck(5);
    for (let i = 0; i < 100; i++) {
      const v = direction(next() * 360, next() * 140 - 60);
      const u = normalize3(cross3(v, v3(0.3, -0.5, 0.8)))!;
      const w = cross3(v, u);
      const turn = 0.2 + next() * 2.6;
      const step = (t: V3) => {
        const [p, q] = [project(normalize3(add(v, scale3(t, 1e-5)))!), project(normalize3(add(v, scale3(t, -1e-5)))!)];
        return [p[0] - q[0], p[1] - q[1]];
      };
      const [a, b] = [step(u), step(add(scale3(u, Math.cos(turn)), scale3(w, Math.sin(turn))))];
      expect(Math.acos((a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b))).toBeCloseTo(turn, 6);
    }
  });

  it('keeps the north pole in the middle and has the known radii', () => {
    expect(project(v3(0, 0, 1))).toEqual([0, 0]);
    expect(reach(0)).toBeCloseTo(1, 12);
    // The radii of the tropics are reciprocal: one star map inside the equator, its mirror outside
    expect(EDGE * reach(OBLIQUITY)).toBeCloseTo(1, 12);
    expect(EDGE).toBeCloseTo(1.5236, 3);
  });
});

describe('the plate', () => {
  it('has the horizon and height circles of the textbooks', () => {
    for (const lat of [22, 40, 52.5, 66]) for (const high of [0, 10, 45, 80]) {
      // Radius cos a / (sin a + sin φ), and centre cos φ / (sin a + sin φ) from the pole, for example Morrison, The Astrolabe
      const c = circleImage(zenith(lat, 90), Math.sin(high * RAD))!;
      const s = Math.sin(high * RAD) + Math.sin(lat * RAD);
      expect(c.radius).toBeCloseTo(Math.cos(high * RAD) / s, 10);
      expect(Math.hypot(c.x, c.y)).toBeCloseTo(Math.cos(lat * RAD) / s, 10);
      for (const v of ring(zenith(lat, 90), (90 - high) * RAD, 12)) {
        const [x, y] = project(v);
        expect(Math.hypot(x - c.x, y - c.y)).toBeCloseTo(c.radius, 9);
      }
    }
    const horizon = circleImage(zenith(40, 0), 0)!;
    expect(horizon.radius).toBeCloseTo(1 / Math.sin(40 * RAD), 10);
    expect(horizon.x).toBeCloseTo(1 / Math.tan(40 * RAD), 10);
  });

  it('shows the same heights as spherical trigonometry', () => {
    for (const { ra, dec } of STARS) for (const turn of [0, 77, 211]) for (const lat of [25, 40, 60]) {
      const away = heightByCosines(dec, turn - ra, lat);
      expect(height(direction(ra, dec), lat, turn)).toBeCloseTo(away, 8);
      // Read from the plate: the star's image lies on the image of that height circle
      const c = circleImage(zenith(lat, turn), Math.sin(away * RAD));
      if (!c || c.radius > 50) continue;
      const [x, y] = project(direction(ra, dec));
      expect(Math.abs(Math.hypot(x - c.x, y - c.y) - c.radius)).toBeLessThan(1e-8);
    }
  });

  it('has a star on the horizon circle exactly when it rises and sets', () => {
    for (const { name, ra, dec } of STARS) {
      const half = halfDay(dec, 40);
      if (half === null) { expect(Math.abs(dec), name).toBeGreaterThan(50); continue; }
      for (const side of [-1, 1]) {
        const turn = ra + side * half;
        const c = circleImage(zenith(40, turn), 0)!;
        const [x, y] = project(direction(ra, dec));
        expect(Math.hypot(x - c.x, y - c.y)).toBeCloseTo(c.radius, 9);
        const inside = (t: number) => { const h = circleImage(zenith(40, t), 0)!; return Math.hypot(x - h.x, y - h.y) < h.radius; };
        // Outside the circle before it rises and after it sets
        expect(inside(turn - side)).toBe(true);
        expect(inside(turn + side)).toBe(false);
      }
    }
  });

  it('knows the stars that never set and those that never rise', () => {
    const lowest = (name: string) => { const s = STARS.find((q) => q.name === name)!; return heightByCosines(s.dec, 180, 40); };
    for (const name of ['Polaris', 'Kochab', 'Dubhe', 'Merak', 'Alioth', 'Mizar', 'Schedar', 'Caph']) {
      expect(lowest(name)).toBeGreaterThan(0);
      expect(halfDay(STARS.find((s) => s.name === name)!.dec, 40)).toBeNull();
    }
    expect(heightByCosines(STARS.find((s) => s.name === 'Canopus')!.dec, 0, 40)).toBeLessThan(0);
    // Capella sets at 40° north, though only just, and never at 50°
    expect(halfDay(46, 40)).toBeGreaterThan(145);
    expect(halfDay(46, 50)).toBeNull();
  });

  it('puts the point overhead at height 90, and the north pole as high as the latitude', () => {
    for (const lat of [25, 40, 60]) {
      expect(height(zenith(lat, 33), lat, 33)).toBeCloseTo(90, 5);
      expect(height(v3(0, 0, 1), lat, 33)).toBeCloseTo(lat, 9);
    }
  });
});

describe('the stars', () => {
  it('has no typing errors: distances between pairs from other tables', () => {
    const v = (name: string) => { const s = STARS.find((q) => q.name === name)!; return direction(s.ra, s.dec); };
    // From positions to the minute, as in ordinary handbooks
    const pairs: [string, number[], string, number[]][] = [
      ['Sirius', at(6, 45.1, -16, 43), 'Procyon', at(7, 39.3, 5, 13.5)],
      ['Betelgeuse', at(5, 55.2, 7, 24.4), 'Rigel', at(5, 14.5, -8, 12.1)],
      ['Vega', at(18, 36.9, 38, 47), 'Altair', at(19, 50.8, 8, 52.1)],
      ['Deneb', at(20, 41.4, 45, 16.8), 'Vega', at(18, 36.9, 38, 47)],
      ['Arcturus', at(14, 15.7, 19, 10.9), 'Spica', at(13, 25.2, -11, 9.7)],
      ['Capella', at(5, 16.7, 45, 59.9), 'Aldebaran', at(4, 35.9, 16, 30.6)],
      ['Regulus', at(10, 8.4, 11, 58), 'Denebola', at(11, 49.1, 14, 34.3)],
      ['Antares', at(16, 29.4, -26, 25.9), 'Fomalhaut', at(22, 57.7, -29, 37.3)],
      ['Pollux', at(7, 45.3, 28, 1.6), 'Castor', at(7, 34.6, 31, 53.3)],
    ];
    for (const [a, pa, b, pb] of pairs) {
      expect(centralAngle(v(a), direction(pa[0], pa[1])) / RAD, a).toBeLessThan(0.05);
      expect(centralAngle(v(b), direction(pb[0], pb[1])) / RAD, b).toBeLessThan(0.05);
    }
    // Sayings of the sky: the Pointers are a little over 5° apart, Castor and Pollux four and a half, Orion's belt under three
    expect(centralAngle(v('Dubhe'), v('Merak')) / RAD).toBeCloseTo(5.4, 1);
    expect(centralAngle(v('Castor'), v('Pollux')) / RAD).toBeCloseTo(4.5, 1);
    expect(centralAngle(v('Mintaka'), v('Alnitak')) / RAD).toBeCloseTo(2.7, 1);
    expect(new Set(STARS.map((s) => s.name)).size).toBe(STARS.length);
    expect(STARS.length).toBeGreaterThanOrEqual(60);
  });
});

describe('the Sun', () => {
  it('keeps to its path, between the tropics', () => {
    const c = circleImage(ECLIPTIC_POLE, 0)!;
    const decs: number[] = [];
    for (let l = 0; l < 360; l += 5) {
      const s = onEcliptic(l);
      expect(dot3(s, ECLIPTIC_POLE)).toBeCloseTo(0, 12);
      const [x, y] = project(s);
      expect(Math.hypot(x - c.x, y - c.y)).toBeCloseTo(c.radius, 10);
      decs.push(Math.asin(s.z) / RAD);
    }
    expect(Math.max(...decs)).toBeCloseTo(OBLIQUITY, 9);
    // The path touches both tropics on the brass
    expect(c.radius * 2).toBeCloseTo(EDGE + reach(OBLIQUITY), 10);
  });

  it('names the midnight sky', () => {
    // At the equinoxes and solstices the Sun is at right ascension 0, 90, 180 and 270, so midnight has the opposite due south
    expect(Math.abs(midnightDay(180) - 79)).toBeLessThanOrEqual(1);   // 20 March 2027
    expect(Math.abs(midnightDay(270) - 171)).toBeLessThanOrEqual(1);  // 21 June 2027
    expect(Math.abs(midnightDay(0) - 265)).toBeLessThanOrEqual(1);    // 23 September 2027
    expect(Math.abs(midnightDay(90) - 355)).toBeLessThanOrEqual(1);   // 22 December 2027
  });
});
