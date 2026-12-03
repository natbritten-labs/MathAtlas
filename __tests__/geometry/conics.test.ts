import { describe, expect, it, vi } from 'vitest';
import { type Vec, DEG, angleAt, dist, distanceToLine, sub, vec } from '@/lib/geometry/core';
import {
  type Mirror,
  type Slice,
  advanceOrbit,
  bestMeetingPoint,
  circleConic,
  clampPolarAngle,
  conicDiscriminant,
  conicValue,
  coneGap,
  dandelinSpheres,
  directionSpread,
  directrixX,
  distance3,
  ellipseConic,
  ellipsePoint,
  ellipsePointToward,
  focusDirectrixCurves,
  gardenerEllipse,
  hitMirror,
  hyperbolaConic,
  orbitPeriod,
  parabolaConic,
  planeGap,
  planeToSpace,
  polarRadius,
  rulingContact,
  section,
  sectionCurves,
  traceRay,
} from '@/lib/geometry/conics';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

vi.setConfig({ testTimeout: 30_000 });

const Z = 2.4;

/** Random non-degenerate slices: α in 12°–65°, τ in 0°–90°, d in ±(0.2…2). */
function randomSlices(count: number, seed: number): Slice[] {
  const rand = rng(seed);
  const out: Slice[] = [];
  for (let i = 0; i < count; i++) {
    const halfAngle = (12 + rand() * 53) * DEG;
    const tilt = rand() * 90 * DEG;
    const offset = (rand() < 0.5 ? -1 : 1) * (0.2 + rand() * 1.8);
    out.push({ halfAngle, tilt, offset });
  }
  return out;
}

describe('slicing a double cone', () => {
  it('every sampled point lies on both the cone and the plane', () => {
    for (const slice of randomSlices(300, 1)) {
      for (const curve of sectionCurves(slice, Z, 400)) {
        for (const p of curve) {
          const P = planeToSpace(slice, p);
          expect(Math.abs(planeGap(slice, P))).toBeLessThan(1e-9);
          expect(Math.abs(coneGap(slice.halfAngle, P))).toBeLessThan(1e-8);
          expect(Math.abs(P.z)).toBeLessThanOrEqual(Z + 1e-9);
        }
      }
    }
  });

  it('classifies by comparing the tilt with the side, and e = sin τ / cos α matches the fitted curve', () => {
    for (const slice of randomSlices(500, 2)) {
      const sec = section(slice);
      const side = 90 * DEG - slice.halfAngle;
      if (slice.tilt < 1e-12) expect(sec.kind).toBe('circle');
      else if (slice.tilt < side) expect(sec.kind).toBe('ellipse');
      else expect(sec.kind).toBe('hyperbola');
      const predicted = Math.sin(slice.tilt) / Math.cos(slice.halfAngle);
      if (sec.kind === 'circle') continue;
      const { a, b } = sec as { a: number; b: number };
      const fitted = sec.kind === 'ellipse' ? Math.sqrt(1 - (b * b) / (a * a)) : Math.sqrt(1 + (b * b) / (a * a));
      expect(Math.abs(fitted - predicted)).toBeLessThan(1e-9);
      expect(Math.abs(sec.e - predicted)).toBeLessThan(1e-12);
    }
  });

  it('a plane parallel to a side gives a parabola, level gives a circle', () => {
    for (const alpha of [15, 30, 45, 60]) {
      const par = section({ halfAngle: alpha * DEG, tilt: (90 - alpha) * DEG, offset: 1 });
      expect(par.kind).toBe('parabola');
      expect(par.e).toBe(1);
      const circ = section({ halfAngle: alpha * DEG, tilt: 0, offset: 1.5 });
      expect(circ.kind).toBe('circle');
      expect(circ.a).toBeCloseTo(1.5 * Math.tan(alpha * DEG), 12);
    }
  });

  it('a plane through the apex gives a point, one line or two crossing lines', () => {
    expect(section({ halfAngle: 30 * DEG, tilt: 20 * DEG, offset: 0 }).kind).toBe('point');
    expect(section({ halfAngle: 30 * DEG, tilt: 60 * DEG, offset: 0 }).kind).toBe('line');
    const two = section({ halfAngle: 30 * DEG, tilt: 75 * DEG, offset: 0 });
    expect(two.kind).toBe('two lines');
    for (const slice of [
      { halfAngle: 30 * DEG, tilt: 60 * DEG, offset: 0 },
      { halfAngle: 30 * DEG, tilt: 75 * DEG, offset: 0 },
      { halfAngle: 40 * DEG, tilt: 90 * DEG, offset: 0 },
    ]) {
      const curves = sectionCurves(slice, Z, 200);
      expect(curves.length).toBeGreaterThan(0);
      for (const c of curves) for (const p of c) expect(Math.abs(coneGap(slice.halfAngle, planeToSpace(slice, p)))).toBeLessThan(1e-9);
    }
    expect(sectionCurves({ halfAngle: 30 * DEG, tilt: 10 * DEG, offset: 0 }, Z)).toEqual([[vec(0, 0)]]);
    expect(dandelinSpheres({ halfAngle: 30 * DEG, tilt: 10 * DEG, offset: 0 })).toEqual([]);
  });

  it('every number is finite over a grid of extreme settings', () => {
    const bad: string[] = [];
    const finite = (...xs: (number | null)[]) => xs.every((x) => x === null || Number.isFinite(x));
    for (let alpha = 15; alpha <= 60; alpha += 3)
      for (let tau = 0; tau <= 90; tau += 1)
        for (const d of [-2, -0.05, 0, 0.05, 2]) {
          const slice = { halfAngle: alpha * DEG, tilt: tau * DEG, offset: d };
          const sec = section(slice);
          let ok = finite(sec.e, sec.a, sec.b, sec.c, sec.focal, ...sec.directrices);
          for (const c of sectionCurves(slice, Z, 120)) for (const p of c) ok &&= finite(p.x, p.y);
          for (const s of dandelinSpheres(slice)) ok &&= finite(s.centreZ, s.radius, s.focus.x, s.directrix);
          if (!ok) bad.push(`${alpha} ${tau} ${d}`);
        }
    expect(bad).toEqual([]);
  });
});

describe('Dandelin spheres', () => {
  it('touch the cone along a circle and the plane at the foci', () => {
    for (const slice of randomSlices(300, 3)) {
      const sec = section(slice);
      const spheres = dandelinSpheres(slice);
      expect(spheres.length).toBe(sec.kind === 'parabola' ? 1 : 2);
      for (const s of spheres) {
        const centre = { x: 0, y: 0, z: s.centreZ };
        // distance from the centre to the plane is the radius, and the foot is the focus
        expect(Math.abs(Math.abs(planeGap(slice, centre)) - s.radius)).toBeLessThan(1e-9);
        const F = planeToSpace(slice, s.focus);
        expect(Math.abs(distance3(F, centre) - s.radius)).toBeLessThan(1e-9);
        // contact circle points are on the cone and on the sphere
        for (let k = 0; k < 8; k++) {
          const phi = (k * Math.PI) / 4;
          const q = { x: s.contactRadius * Math.cos(phi), y: s.contactRadius * Math.sin(phi), z: s.contactZ };
          expect(Math.abs(coneGap(slice.halfAngle, q))).toBeLessThan(1e-9);
          expect(Math.abs(distance3(q, centre) - s.radius)).toBeLessThan(1e-9);
        }
      }
      // the touching points are the foci of the equation
      const fromSpheres = spheres.map((s) => s.focus.x).sort((p, q) => p - q);
      const fromEquation = sec.foci.map((f) => f.x).sort((p, q) => p - q);
      fromSpheres.forEach((x, i) => expect(Math.abs(x - fromEquation[i])).toBeLessThan(1e-8 * Math.max(1, Math.abs(x))));
    }
  });

  it('give a constant sum of focal distances on an ellipse and a constant difference on a hyperbola', () => {
    for (const slice of randomSlices(200, 4)) {
      const sec = section(slice);
      if (sec.kind !== 'ellipse' && sec.kind !== 'hyperbola') continue;
      const [S1, S2] = dandelinSpheres(slice);
      const twoA = 2 * (sec.a as number);
      for (const curve of sectionCurves(slice, Z, 120)) {
        for (const p of curve) {
          const d1 = dist(p, S1.focus);
          const d2 = dist(p, S2.focus);
          const value = sec.kind === 'ellipse' ? d1 + d2 : Math.abs(d1 - d2);
          expect(Math.abs(value - twoA)).toBeLessThan(1e-8 * Math.max(1, twoA));
          // the proof: PF equals the tangent length PQ along the ruling
          const P = planeToSpace(slice, p);
          for (const s of [S1, S2]) {
            const Q = rulingContact(P, s);
            if (!Q) continue;
            expect(Math.abs(distance3(P, Q) - dist(p, s.focus))).toBeLessThan(1e-8 * Math.max(1, dist(p, s.focus)));
          }
        }
      }
    }
  });

  it('give directrices with PF = e · PD', () => {
    for (const slice of randomSlices(200, 5)) {
      const sec = section(slice);
      if (sec.kind === 'circle') continue;
      for (const s of dandelinSpheres(slice)) {
        if (s.directrix === null) continue;
        for (const curve of sectionCurves(slice, Z, 80)) {
          for (const p of curve) {
            const pf = dist(p, s.focus);
            const pd = Math.abs(p.x - (s.directrix as number));
            expect(Math.abs(pf - sec.e * pd)).toBeLessThan(1e-8 * Math.max(1, pf));
          }
        }
      }
    }
  });
});

describe("the gardener's ellipse", () => {
  it('keeps PF1 + PF2 constant and a² = b² + c²', () => {
    const rand = rng(6);
    for (let k = 0; k < 300; k++) {
      const F1 = vec(rand() * 6 - 3, rand() * 4 - 2);
      const F2 = vec(rand() * 6 - 3, rand() * 4 - 2);
      const loop = 2 * dist(F1, F2) + 0.01 + rand() * 6;
      const E = gardenerEllipse(F1, F2, loop);
      expect(E).not.toBeNull();
      if (!E) continue;
      expect(Math.abs(E.a * E.a - (E.b * E.b + E.c * E.c))).toBeLessThan(1e-9);
      for (let i = 0; i < 24; i++) {
        const P = ellipsePoint(E, (i * Math.PI) / 12);
        expect(Math.abs(dist(P, F1) + dist(P, F2) + dist(F1, F2) - loop)).toBeLessThan(1e-9);
        const toward = ellipsePointToward(E, vec(rand() * 10 - 5, rand() * 10 - 5));
        if (toward) expect(Math.abs(dist(toward, F1) + dist(toward, F2) - 2 * E.a)).toBeLessThan(1e-9);
      }
    }
  });

  it('is a circle when the pins coincide and does not exist when the loop is too short', () => {
    const E = gardenerEllipse(vec(1, 1), vec(1, 1), 6);
    expect(E?.a).toBeCloseTo(3, 12);
    expect(E?.b).toBeCloseTo(3, 12);
    expect(E?.e).toBe(0);
    expect(gardenerEllipse(vec(0, 0), vec(2, 0), 4)).toBeNull();
    expect(gardenerEllipse(vec(0, 0), vec(2, 0), 3)).toBeNull();
    expect(ellipsePointToward(E!, vec(1, 1))).toBeNull();
  });
});

describe('focus and directrix', () => {
  it('PF = e · PD for e in {0.3, 1, 1.8}, on both branches', () => {
    const ell = 1.2;
    for (const e of [0.3, 1, 1.8]) {
      const k = directrixX(ell, e) as number;
      const curves = focusDirectrixCurves(ell, e, 20, 720);
      expect(curves.length).toBe(e > 1 ? 2 : 1);
      for (const curve of curves)
        for (const p of curve) {
          const pf = Math.hypot(p.x, p.y);
          const pd = Math.abs(p.x - k);
          expect(Math.abs(pf - e * pd)).toBeLessThan(1e-9 * Math.max(1, pf));
          expect(pf).toBeLessThanOrEqual(20);
        }
    }
  });

  it('is a circle at e = 0, with no directrix', () => {
    expect(directrixX(1.5, 0)).toBeNull();
    for (let i = 0; i < 12; i++) expect(polarRadius(1.5, 0, i)).toBeCloseTo(1.5, 12);
    const [c] = focusDirectrixCurves(1.5, 0, 10, 360);
    expect(dist(c[0], c[c.length - 1])).toBeLessThan(1e-12);
  });

  it('never returns a point beyond the allowed radius when the angle is clamped', () => {
    for (const e of [0, 0.5, 0.9, 1, 1.5, 2.5]) {
      for (let th = -3.2; th <= 3.2; th += 0.05) {
        const t = clampPolarAngle(1.2, e, th, 6);
        const r = polarRadius(1.2, e, t);
        expect(r).not.toBeNull();
        expect(r as number).toBeLessThanOrEqual(6 + 1e-9);
      }
    }
  });
});

describe('orbits', () => {
  it("follow Kepler's third law: a full turn takes a^1.5 years", () => {
    for (const [a, e] of [
      [1, 0.0167],
      [1.524, 0.0934],
      [17.8, 0.967],
    ]) {
      const ell = a * (1 - e * e);
      const T = orbitPeriod(ell, e) as number;
      const th = advanceOrbit(ell, e, Math.PI, T);
      expect(Math.abs(th - 3 * Math.PI)).toBeLessThan(1e-6);
    }
    expect(orbitPeriod(1, 1.5)).toBeNull();
  });
});

describe('conic mirrors', () => {
  const parabola: Mirror = { conic: parabolaConic(1, 0, -2), accept: (p) => Math.abs(p.x) <= 3 };
  const ellipse: Mirror = { conic: ellipseConic(3, 2), accept: () => true };
  const hyperbola: Mirror = { conic: hyperbolaConic(1, Math.sqrt(3)), accept: (p) => p.x > 0 };

  it('have the expected discriminants', () => {
    expect(conicDiscriminant(parabola.conic)).toBe(0);
    expect(conicDiscriminant(ellipse.conic)).toBeLessThan(0);
    expect(conicDiscriminant(hyperbola.conic)).toBeGreaterThan(0);
    expect(conicDiscriminant(circleConic(2))).toBeLessThan(0);
    expect(conicValue(parabola.conic, vec(2, -1))).toBe(0);
  });

  it('send parallel rays into a parabola through its focus', () => {
    const focus = vec(0, -1);
    for (let x = -2.9; x <= 2.9; x += 0.1) {
      const path = traceRay(parabola, vec(x, 5), vec(0, -1), 1)!;
      expect(path.bounces.length).toBe(1);
      const { point, dirOut } = path.bounces[0];
      expect(distanceToLine(focus, point, { x: point.x + dirOut.x, y: point.y + dirOut.y })).toBeLessThan(1e-9);
    }
  });

  it('send rays from the focus of a parabola out parallel to its axis', () => {
    const dirs: Vec[] = [];
    for (let x = -2.9; x <= 2.9; x += 0.2) {
      const path = traceRay(parabola, vec(0, -1), sub(vec(x, (x * x) / 4 - 2), vec(0, -1)), 1)!;
      dirs.push(path.bounces[0].dirOut);
    }
    expect(directionSpread(dirs)).toBeLessThan(1e-9);
    expect(bestMeetingPoint(dirs.map((dir, i) => ({ point: vec(i, 0), dir })))).toBeNull();
  });

  it('send rays from one focus of an ellipse through the other', () => {
    const c = Math.sqrt(5);
    const lines: { point: Vec; dir: Vec }[] = [];
    for (let k = 0; k < 72; k++) {
      const th = (k + 0.5) * 5 * DEG;
      const path = traceRay(ellipse, vec(-c, 0), vec(Math.cos(th), Math.sin(th)), 1)!;
      const { point, dirOut } = path.bounces[0];
      expect(distanceToLine(vec(c, 0), point, { x: point.x + dirOut.x, y: point.y + dirOut.y })).toBeLessThan(1e-9);
      lines.push({ point, dir: dirOut });
    }
    const meet = bestMeetingPoint(lines)!;
    expect(dist(meet.point, vec(c, 0))).toBeLessThan(1e-9);
    expect(meet.rms).toBeLessThan(1e-9);
    expect(meet.behind).toBe(false);
  });

  it('turn rays aimed at one focus of a hyperbola towards the other', () => {
    const F2 = vec(2, 0);
    const F1 = vec(-2, 0);
    for (let deg = -50; deg <= 50; deg += 5) {
      const start = vec(F2.x - 6 * Math.cos(deg * DEG), -6 * Math.sin(deg * DEG));
      const hit = hitMirror(hyperbola, start, sub(F2, start));
      expect(hit).not.toBeNull();
      const path = traceRay(hyperbola, start, sub(F2, start), 1)!;
      const { point, dirOut } = path.bounces[0];
      // the reflected ray heads straight for F1
      const toF1 = sub(F1, point);
      const cos = (dirOut.x * toF1.x + dirOut.y * toF1.y) / Math.hypot(toF1.x, toF1.y);
      expect(cos).toBeGreaterThan(1 - 1e-12);
    }
  });

  it('make the angle of incidence equal the angle of reflection', () => {
    const rand = rng(7);
    for (const mirror of [parabola, ellipse, hyperbola, { conic: circleConic(2), accept: () => true }]) {
      for (let k = 0; k < 200; k++) {
        const start = vec(rand() * 1.2 - 0.6 + (mirror === hyperbola ? -3 : 0), rand() * 1.2 - 0.6);
        const path = traceRay(mirror, start, vec(rand() - 0.5, rand() - 0.5), 1);
        if (!path || !path.bounces.length) continue;
        const { point, dirIn, dirOut, normal } = path.bounces[0];
        const o = vec(0, 0);
        const incidence = angleAt({ x: -dirIn.x, y: -dirIn.y }, o, normal);
        const reflection = angleAt(dirOut, o, normal);
        expect(Math.abs(incidence - reflection)).toBeLessThan(1e-9);
        expect(Math.abs(conicValue(mirror.conic, point))).toBeLessThan(1e-9);
      }
    }
  });

  it('blur parallel rays in a circular mirror', () => {
    const circle: Mirror = { conic: circleConic(2), accept: (p) => p.y <= -0.35 };
    const lines: { point: Vec; dir: Vec }[] = [];
    for (let x = -1.8; x <= 1.8; x += 0.2) {
      const path = traceRay(circle, vec(x, 5), vec(0, -1), 1)!;
      lines.push({ point: path.bounces[0].point, dir: path.bounces[0].dirOut });
    }
    const meet = bestMeetingPoint(lines)!;
    expect(meet.rms).toBeGreaterThan(0.05);
  });
});
