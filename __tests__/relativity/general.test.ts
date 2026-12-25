import { describe, expect, it } from 'vitest';
import { parseFormula } from '@/lib/relativity/formula';
import { christoffel, curvature, cyclic, gaussian, geodesic, inner, makeMetric, metricAt, momentum } from '@/lib/relativity/geometry';
import { SPACETIMES, SURFACES } from '@/lib/relativity/presets';
import { arcsecPerCentury, einsteinAdvance, geodeticTurn, lightBending, orbitEnergy, orbitStep, perihelionAdvance, PLANETS, shapiroDelay, sunBending, weakAcceleration } from '@/lib/relativity/gravity';
import { criticalCurves, deflection, images, pointMagnification, readMap, shootRays, startRayMap, zeroContour, type Lens } from '@/lib/relativity/lensing';
import { bestLimb, displaced, plateMiss, sunCentre } from '@/lib/relativity/eclipse';
import { ECLIPSE_STARS } from '@/lib/relativity/data/eclipse1919';
import { ballPull, BUCHDAHL, excessRadius, funnelHeight, restBall, stepBall, uniformStar, volume } from '@/lib/relativity/stars';

const close = (a: number, b: number, d = 8) => expect(a).toBeCloseTo(b, d);
const surface = (id: string) => {
  const s = SURFACES.find((q) => q.id === id)!;
  return makeMetric(s.coords, { 'x,x': s.g[0], 'x,y': s.g[1], 'y,y': s.g[2] });
};
const spacetime = (id: string, over: Record<string, number> = {}) => {
  const s = SPACETIMES.find((q) => q.id === id)!;
  return makeMetric(s.coords, s.g, { ...Object.fromEntries(Object.entries(s.params).map(([k, v]) => [k, v.value])), ...over });
};

describe('formulas', () => {
  it('differentiates exactly', () => {
    const f = parseFormula('x^2*sin(y) + exp(x*y)/(1 + y^2) - 3 x y', ['x', 'y']);
    const F = (x: number, y: number) => x * x * Math.sin(y) + Math.exp(x * y) / (1 + y * y) - 3 * x * y;
    const at = [0.7, -0.4];
    const j = f.jet(at, {});
    close(j.v, F(0.7, -0.4), 12);
    const h = 1e-4;
    close(j.g[0], (F(0.7 + h, -0.4) - F(0.7 - h, -0.4)) / (2 * h), 6);
    close(j.g[1], (F(0.7, -0.4 + h) - F(0.7, -0.4 - h)) / (2 * h), 6);
    close(j.h[0], (F(0.7 + h, -0.4) - 2 * F(0.7, -0.4) + F(0.7 - h, -0.4)) / h ** 2, 5);
    close(j.h[1], (F(0.7 + h, -0.4 + h) - F(0.7 + h, -0.4 - h) - F(0.7 - h, -0.4 + h) + F(0.7 - h, -0.4 - h)) / (4 * h * h), 5);
  });
  it('reads the usual ways of writing', () => {
    const v = (s: string) => parseFormula(s, ['r'], ['M']).jet([2], { M: 3 }).v;
    expect(v('2M/r')).toBe(3);
    expect(v('-r^2')).toBe(-4);
    expect(v('2^-1')).toBe(0.5);
    close(v('sin^2(r) + cos(r)^2'), 1, 12);
    close(v('r^M'), 8, 10);
    expect(v('1 − 2·M/r')).toBe(-2);
  });
  it('explains bad input', () => {
    for (const s of ['', '1 +', '(r', 'q + 1', 'sin r', 'r $ 2', 'x'.repeat(300)]) expect(() => parseFormula(s, ['r'])).toThrow(/\w/);
  });
});

describe('curvature', () => {
  it('knows the surfaces', () => {
    close(gaussian(surface('flat'), [1, 1]), 0);
    close(gaussian(surface('sphere'), [0.3, 0.8]), 1);
    close(gaussian(surface('half-plane'), [0.3, 0.8]), -1);
    // z = e^{−x²−y²}: K = (z_xx z_yy − z_xy²)/(1 + |∇z|²)² = 4 at the top.
    close(gaussian(surface('hill'), [0, 0]), 4);
  });
  it('finds empty space round a star, matter in it, and none in flat space', () => {
    const out = curvature(spacetime('schwarzschild'), [0, 6, 1.1, 0])!;
    for (const r of out.einstein) for (const v of r) close(v, 0, 10);
    close(out.kretschmann, 48 / 6 ** 6, 9);
    const inside = curvature(spacetime('interior'), [0, 4, 1.1, 0])!;
    // G^t_t = −8πρ with 8πρ = 3 × 0.0002 k, and pressure equal in all directions.
    close(-inside.einstein[0][0], 3 * 0.004, 10);
    close(inside.einstein[1][1], inside.einstein[2][2], 9);
    const p = uniformStar(0.4, 0.4).pressure;
    close(inside.einstein[1][1] / -inside.einstein[0][0], p, 9);
  });
  it('gives Friedmann’s equations', () => {
    const c = curvature(spacetime('flrw', { n: 0.5 }), [2, 0, 0, 0])!;
    close(-c.einstein[0][0], 3 * (0.5 / 2) ** 2);
    close(c.einstein[1][1] / -c.einstein[0][0], 1 / 3);
    const ds = curvature(spacetime('de-sitter'), [1, 0, 0, 0])!;
    close(ds.einstein[1][1], ds.einstein[0][0]);
  });
  it('shows what wormholes and warp drives cost', () => {
    const w = curvature(spacetime('wormhole'), [0, 0.5, 1.1, 0])!;
    close(w.einstein[0][0], 1 / (1 + 0.25) ** 2);
    const v = 1.5;
    const m = spacetime('warp');
    const at = [0, 0.3, 1.2, 0.4];
    const c = curvature(m, at)!;
    // Energy density for observers riding with the bubble's slices: −v²(y² + z²) f′²/(4r²) / 8π.
    const r2 = 0.09 + 1.44 + 0.16;
    const f = Math.exp(-r2 / 4);
    const drag = v * f;
    const u = [1, drag, 0, 0];
    const lower = c.g.map((row) => row.reduce((s, q, i) => s + q * u[i], 0));
    let energy = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) energy += lower[a] * c.einstein[a][b] * u[b];
    close(energy, (-(v * v) * (1.44 + 0.16) * ((f * f) / 4)) / 4, 9);
  });
});

describe('geodesics', () => {
  it('follows great circles', () => {
    const m = surface('sphere');
    const run = geodesic(m, [0, 0], [Math.cos(0.7), Math.sin(0.7)], 2 * Math.PI);
    expect(run.end).toBe('done');
    const q = run.points.at(-1)!;
    close(q.x[0], 2 * Math.PI, 5);
    close(q.x[1], 0, 5);
    close(Math.max(...run.points.map((p) => p.x[1])), 0.7, 2);
  });
  it('keeps speed and momentum in a spacetime', () => {
    const m = spacetime('schwarzschild');
    expect(cyclic(m)).toEqual([0, 3]);
    const g = metricAt(m, [0, 10, Math.PI / 2, 0])!;
    const w = 0.04;
    const ut = Math.sqrt((1 + g[3][3] * w * w) / -g[0][0]);
    const run = geodesic(m, [0, 10, Math.PI / 2, 0], [ut, 0, 0, w], 300, { tolerance: 1e-10 });
    expect(run.end).toBe('done');
    const [a, b] = [run.points[0], run.points.at(-1)!];
    close(inner(metricAt(m, b.x)!, b.v, b.v), -1, 7);
    for (const k of [0, 3]) close(momentum(m, a, k), momentum(m, b, k), 7);
  });
  it('stops cleanly at singular places', () => {
    const run = geodesic(surface('half-plane'), [0, 1], [0, -1], 50, { inside: (x) => x[1] > 1e-3 });
    expect(['left', 'done', 'singular']).toContain(run.end);
    expect(christoffel(makeMetric(['x', 'y'], { 'x,x': '0', 'y,y': '1' }), [0, 0])).toBeNull();
    for (const p of run.points) expect(p.x.every(Number.isFinite)).toBe(true);
  });
});

describe('the solar system', () => {
  it('gives Mercury its 43 arcseconds, two ways', () => {
    const by = Object.fromEntries(PLANETS.map((p) => [p.name, arcsecPerCentury(p)]));
    expect(by.Mercury).toBeCloseTo(42.98, 1);
    expect(by.Venus).toBeCloseTo(8.62, 1);
    expect(by.Earth).toBeCloseTo(3.84, 1);
    close(perihelionAdvance(1e-7, 1, 0.2) / einsteinAdvance(1e-7, 1, 0.2), 1, 5);
    // The general geodesic solver agrees with the exact orbit integral at strong field.
    const a = 60;
    const e = 0.3;
    const rp = a * (1 - e);
    const m = spacetime('schwarzschild');
    const ra = a * (1 + e);
    const L2 = (2 * (1 / rp - 1 / ra)) / (1 / rp ** 2 - 1 / ra ** 2 - 2 * (1 / rp ** 3 - 1 / ra ** 3));
    const E2 = (1 - 2 / rp) * (1 + L2 / rp ** 2);
    const run = geodesic(m, [0, rp, Math.PI / 2, 0], [Math.sqrt(E2) / (1 - 2 / rp), 0, 0, Math.sqrt(L2) / rp ** 2], 5000, { tolerance: 1e-11, hMax: 10, maxSteps: 20000 });
    const back = run.points.findIndex((p, i) => i > 10 && p.v[1] >= 0 && run.points[i - 1].v[1] < 0);
    const [p, q] = [run.points[back - 1], run.points[back]];
    const u = -p.v[1] / (q.v[1] - p.v[1]);
    expect(p.x[3] + u * (q.x[3] - p.x[3])).toBeCloseTo(2 * Math.PI + perihelionAdvance(1, a, e), 3);
  });
  it('simulates orbits that close for Newton and turn for Einstein', () => {
    for (const gr of [0, 1]) {
      let s = { x: 30, y: 0, vx: 0, vy: 0.21 };
      const e0 = orbitEnergy(s, 1, gr);
      for (let i = 0; i < 20000; i++) s = orbitStep(s, 1, 0.5, gr);
      close(orbitEnergy(s, 1, gr), e0, 6);
      close(s.x * s.vy - s.y * s.vx, 6.3, 8);
    }
  });
  it('bends starlight by 1.75 arcseconds, delays radar, turns gyroscopes', () => {
    expect(sunBending(1)).toBeCloseTo(1.75, 2);
    close(lightBending(1, 1e4), 4e-4 + 1e-8 * ((15 * Math.PI) / 4 - 4), 10);
    expect(lightBending(1, 3)).toBe(Infinity);
    // Half of the bending comes from each part of the metric.
    const bend = (time: number, space: number) => {
      let [x, y, vx, vy] = [-4000, 40, 1, 0];
      const M = 0.01;
      for (let i = 0; i < 80000; i++) {
        const [ax, ay] = weakAcceleration(x, y, vx, vy, M, time, space);
        vx += 0.05 * ax;
        vy += 0.05 * ay;
        const [bx, by] = weakAcceleration(x + 0.05 * vx, y + 0.05 * vy, vx, vy, M, time, space);
        x += 0.1 * vx;
        y += 0.1 * vy;
        vx += 0.05 * bx;
        vy += 0.05 * by;
      }
      return -Math.atan2(vy, vx);
    };
    expect(bend(1, 1) / 0.001).toBeCloseTo(1, 1);
    expect(bend(1, 0) / 0.0005).toBeCloseTo(1, 1);
    expect(bend(0, 1) / 0.0005).toBeCloseTo(1, 1);
    // Venus beyond the Sun, grazing: about 230 to 250 microseconds.
    expect(shapiroDelay(1, 0.723, 1) * 1e6).toBeGreaterThan(220);
    expect(shapiroDelay(1, 0.723, 1) * 1e6).toBeLessThan(260);
    const r = 6.371e6 + 642e3;
    const M = 3.986004e14 / 299792458 ** 2;
    const perYear = (geodeticTurn(M, r) / (2 * Math.PI)) * Math.sqrt(3.986004e14 / r ** 3) * 3.15576e7;
    expect((perYear * 180 * 3.6e6) / Math.PI).toBeCloseTo(6606, -2);
  });
});

describe('lenses', () => {
  const lens = (over: Partial<Lens>): Lens => ({ kind: 'point', strength: 1, flat: 0.2, gap: 1, ...over });
  it('finds two images of a point lens with Einstein’s magnification', () => {
    const im = images(lens({}), 0.5, 0);
    expect(im.length).toBe(2);
    close(im.reduce((s, q) => s + q.magnification, 0), pointMagnification(0.5), 3);
    for (const q of im) {
      const [a, b] = deflection(lens({}), q.x, q.y);
      close(q.x - a, 0.5, 6);
      close(q.y - b, 0, 6);
    }
  });
  it('makes four or more images inside an ellipse’s caustic and two outside', () => {
    expect(images(lens({ kind: 'ellipse', flat: 0.3 }), 0.02, 0.03).filter((q) => q.magnification > 0.05).length).toBe(4);
    expect(images(lens({ kind: 'ellipse', flat: 0.3 }), 0.7, 0.5).filter((q) => q.magnification > 0.05).length).toBeLessThanOrEqual(2);
  });
  it('draws the Einstein ring as its critical curve', () => {
    const { sky, source } = criticalCurves(lens({}), 2);
    expect(sky.length).toBeGreaterThan(50);
    for (const [p] of sky) expect(Math.hypot(...p)).toBeCloseTo(1, 2);
    for (const [p] of source) expect(Math.hypot(...p)).toBeLessThan(0.02);
    expect(zeroContour(() => 1, 0, 1, 0, 1, 4, 4)).toEqual([]);
  });
  it('shoots rays that agree with the formula', () => {
    const map = startRayMap(80, 1.2, 150);
    while (map.done < map.total) shootRays(map, [{ x: 0, y: 0, m: 1 }], 200);
    for (const u of [0.4, 0.8]) expect(readMap(map, u, 0, 0.05) / pointMagnification(u)).toBeCloseTo(1, 1);
    expect(readMap(map, 3, 0, 0.03)).toBeNaN();
  });
  it('recovers the 1919 result from the printed table', () => {
    const sun = sunCentre();
    for (const s of ECLIPSE_STARS) {
      const [a, b] = displaced(s.x, s.y, 1.75, sun);
      expect(Math.abs(a - s.calc[0])).toBeLessThan(0.065);
      expect(Math.abs(b - s.calc[1])).toBeLessThan(0.065);
    }
    const all = ECLIPSE_STARS.filter((s) => s.seen).map((s) => s.no);
    const best = bestLimb(sun, all);
    expect(best).toBeGreaterThan(1.85);
    expect(best).toBeLessThan(2.15);
    expect(plateMiss(1.75, sun, all)).toBeLessThan(plateMiss(0.87, sun, all));
    expect(plateMiss(1.75, sun, [])).toBeNaN();
  });
});

describe('stars and dust', () => {
  it('keeps clocks continuous at the surface and fails at Buchdahl’s limit', () => {
    close(uniformStar(0.4, 1).rate, uniformStar(0.4, 0.999999).rate, 5);
    expect(uniformStar(BUCHDAHL - 1e-6, 0).pressure).toBeGreaterThan(1e3);
    close(uniformStar(0.4, 1).pressure, 0);
    close(funnelHeight(0.4, 1.0000001), funnelHeight(0.4, 1), 5);
    expect(excessRadius(1e-6)).toBeCloseTo(1e-6 / 6, 9);
  });
  it('keeps the volume of dust in a vacuum tide, shrinks it round matter, swells it with dark energy', () => {
    const run = (f: Parameters<typeof stepBall>[1]) => {
      let b = restBall();
      for (let i = 0; i < 100; i++) b = stepBall(b, f, 0.001);
      return volume(b);
    };
    close(run({ density: 0, w: 0, tide: 1 }), 1, 3);
    expect(run({ density: 1, w: 0, tide: 0 })).toBeLessThan(0.95);
    expect(run({ density: 1, w: -1, tide: 0 })).toBeGreaterThan(1.05);
    close(ballPull({ density: 1, w: -1 / 3, tide: 0 }).reduce((a, b) => a + b, 0), 0);
  });
});
