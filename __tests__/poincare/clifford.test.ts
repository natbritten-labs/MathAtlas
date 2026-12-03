import { describe, expect, it, vi } from 'vitest';
import {
  flight,
  greatCirclePoints,
  linkingInS3,
  linkingNumber,
  pictureScale,
  project,
  rotationQuat,
  slicePoints,
  sliceImage,
  torusCurve,
  torusImage,
  torusPoint,
  torusShares,
} from '@/lib/poincare/clifford';
import { qmul, qnorm, sphereAngle, stereographic, type Quat } from '@/lib/poincare/s3';
import { seededRng } from '@/lib/crypto/random';

vi.setConfig({ testTimeout: 30_000 });

const TAU = 2 * Math.PI;
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((c, i) => c - b[i]));

describe('stereographic projection', () => {
  it('agrees with s3.stereographic and sends −1 nowhere', () => {
    const q: Quat = [0.3, -0.5, 0.7, Math.sqrt(1 - 0.09 - 0.25 - 0.49)];
    expect(project(q)).toEqual(stereographic(q));
    expect(project([-1, 0, 0, 0])).toBeNull();
    expect(project([NaN, 0, 0])).toBeNull();
  });

  it('stretches lengths by (1 + |X|²)/2', () => {
    // A short step along a great circle, measured in S³ and in the picture.
    for (const t0 of [0, 1, 2.5, 3]) {
      const h = 1e-6;
      const a = project(flight([1, 0, 0, 0], [0.2, 1, -0.4], t0))!;
      const b = project(flight([1, 0, 0, 0], [0.2, 1, -0.4], t0 + h))!;
      expect(dist(a, b) / h / pictureScale(a)).toBeCloseTo(1, 4);
    }
    expect(pictureScale([0, 0, 0])).toBe(0.5);
    expect(pictureScale([1, 0, 0])).toBe(1);
  });
});

describe('slices', () => {
  it('slices by w = h are concentric spheres of radius √((1 − h)/(1 + h))', () => {
    for (const h of [-0.9, -0.3, 0, 0.5, 0.99]) {
      const s = sliceImage([1, 0, 0, 0], h);
      expect(s?.kind).toBe('sphere');
      if (s?.kind !== 'sphere') continue;
      expect(s.centre.every((c) => Math.abs(c) < 1e-12)).toBe(true);
      expect(s.radius).toBeCloseTo(Math.sqrt((1 - h) / (1 + h)), 12);
      expect(s.sliceRadius).toBeCloseTo(Math.sqrt(1 - h * h), 12);
      expect(s.capOutside).toBe(false);
    }
    expect(sliceImage([1, 0, 0, 0], 0)).toMatchObject({ radius: 1 });
  });

  it('agrees with projecting sampled points of the slice, in S³ and in S²', () => {
    const cases: [number[], number][] = [
      [[1, 0, 0, 0], 0.4],
      [[Math.cos(0.7), Math.sin(0.7), 0, 0], -0.2],
      [[0.2, -0.5, 0.4, 0.7], 0.6],
      [[-0.8, 0.1, 0.3, 0.2], 0.1], // cap containing −1: turned inside out
      [[Math.cos(1.1), Math.sin(1.1), 0], 0.3],
      [[-0.4, 0.9, 0.2], -0.5],
    ];
    for (const [n, h] of cases) {
      const s = sliceImage(n, h);
      expect(s?.kind).toBe('sphere');
      if (s?.kind !== 'sphere') continue;
      const pts = slicePoints(n, h, 12);
      expect(pts.length).toBeGreaterThan(0);
      for (const p of pts) {
        expect(Math.hypot(...p)).toBeCloseTo(1, 12);
        const X = project(p)!;
        expect(dist(X, s.centre)).toBeCloseTo(s.radius, 9);
      }
    }
  });

  it('knows which side the cap lands on', () => {
    // The cap {n·p > h} holds −1 exactly when −n₀ > h; then its image is outside the sphere.
    const n = [-0.8, 0.6, 0, 0];
    const s = sliceImage(n, 0.1);
    expect(s?.kind === 'sphere' && s.capOutside).toBe(true);
    // A point of the cap: p = n itself (n·n = 1 > 0.1). Its image lies outside the sphere.
    const X = project(n)!;
    if (s?.kind === 'sphere') expect(dist(X, s.centre)).toBeGreaterThan(s.radius);
    const t = sliceImage([0.8, 0.6, 0, 0], 0.1);
    if (t?.kind === 'sphere') {
      expect(t.capOutside).toBe(false);
      expect(dist(project([0.8, 0.6, 0, 0])!, t.centre)).toBeLessThan(t.radius);
    }
  });

  it('gives a plane through −1, points at the ends, and null when the hyperplane misses', () => {
    const plane = sliceImage([0, 0, 0, 1], 0);
    expect(plane).toMatchObject({ kind: 'plane', offset: -0 });
    expect(sliceImage([1, 0, 0, 0], 1)).toMatchObject({ kind: 'point', at: [0, 0, 0] });
    expect(sliceImage([1, 0, 0, 0], -1)).toEqual({ kind: 'infinity', sliceRadius: 0 });
    expect(sliceImage([0, 1, 0, 0], 1)).toMatchObject({ kind: 'point', at: [1, 0, 0] });
    expect(sliceImage([1, 0, 0, 0], 1.5)).toBeNull();
    expect(sliceImage([0, 0, 0, 0], 0.5)).toBeNull();
    expect(sliceImage([1, 0, 0, 0], NaN)).toBeNull();
    // A tilted plane through −1: n₀ + h = 0.
    const tilt = sliceImage([Math.cos(1), Math.sin(1), 0, 0], -Math.cos(1));
    expect(tilt?.kind).toBe('plane');
  });

  it('draws a ball of radius ρ as the cap n = centre, h = cos ρ', () => {
    // A ball about 1 of radius ρ projects to a sphere of radius tan(ρ/2) about the origin;
    // a ball about −1 is turned inside out, everything outside radius cot(ρ/2).
    const rho = 0.35;
    const a = sliceImage([1, 0, 0, 0], Math.cos(rho));
    const b = sliceImage([-1, 0, 0, 0], Math.cos(rho));
    expect(a).toMatchObject({ kind: 'sphere', capOutside: false });
    expect(b).toMatchObject({ kind: 'sphere', capOutside: true });
    if (a?.kind === 'sphere') expect(a.radius).toBeCloseTo(Math.tan(rho / 2), 12);
    if (b?.kind === 'sphere') expect(b.radius).toBeCloseTo(1 / Math.tan(rho / 2), 12);
  });
});

describe('moving round S³', () => {
  it('rotations are unit quaternions, and a = π sends 1 to −1', () => {
    expect(rotationQuat(0, 0, 0)).toEqual([1, 0, 0, 0]);
    for (const [a, b, c] of [
      [1, 2, 3],
      [-3, 0.5, 2.2],
      [Math.PI, -Math.PI, 0.1],
    ])
      expect(qnorm(rotationQuat(a, b, c))).toBeCloseTo(1, 14);
    const g = rotationQuat(Math.PI, 0, 0);
    expect(qmul(g, [1, 0, 0, 0])[0]).toBeCloseTo(-1, 14);
  });

  it('flights stay on S³, travel at unit speed and close after 2π', () => {
    const start: Quat = [Math.cos(0.9), 0, 0, Math.sin(0.9)];
    for (let k = 0; k <= 64; k++) {
      const t = (TAU * k) / 64;
      const q = flight(start, [1, 0.35, 0.25], t);
      expect(qnorm(q)).toBeCloseTo(1, 14);
      if (t <= Math.PI) expect(sphereAngle(q, start)).toBeCloseTo(t, 9);
    }
    const back = flight(start, [1, 0.35, 0.25], TAU);
    expect(sphereAngle(back, start)).toBeLessThan(1e-7);
    expect(qnorm(flight(start, [0, 0, 0], 1))).toBeCloseTo(1, 14);
  });

  it('a great circle through 1 and −1 projects to a straight line through the origin', () => {
    const pts = Array.from({ length: 40 }, (_, k) => project(flight([1, 0, 0, 0], [1, 0.35, 0.25], -3 + (6 * k) / 39))!);
    for (const p of pts) {
      // Parallel to the axis (1, 0.35, 0.25).
      const c = [p[1] * 0.25 - p[2] * 0.35, p[2] * 1 - p[0] * 0.25, p[0] * 0.35 - p[1] * 1];
      expect(Math.hypot(...c)).toBeLessThan(1e-9 * (1 + Math.hypot(...p)));
    }
  });
});

describe('the tori |z₁| = cos η', () => {
  it('lie on S³, and project to tori of revolution with R = 1/sin η and r = cot η', () => {
    for (const eta of [0.2, Math.PI / 4, 1.2, 1.5]) {
      const img = torusImage(eta)!;
      expect(img.R * img.R - img.r * img.r).toBeCloseTo(1, 10);
      expect(img.R - img.r).toBeCloseTo(Math.tan(eta / 2), 12);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 12; j++) {
          const q = torusPoint(eta, (TAU * i) / 12 + 0.1, (TAU * j) / 12);
          expect(qnorm(q)).toBeCloseTo(1, 14);
          const X = project(q);
          if (!X) continue;
          const rho = Math.hypot(X[0], X[1]);
          expect((rho - img.R) ** 2 + X[2] ** 2).toBeCloseTo(img.r * img.r, 8);
        }
    }
    // The Clifford torus: R = √2, r = 1.
    expect(torusImage(Math.PI / 4)!.R).toBeCloseTo(Math.SQRT2, 12);
    expect(torusImage(Math.PI / 4)!.r).toBeCloseTo(1, 12);
    expect(torusImage(0)).toBeNull();
    expect(torusImage(2)).toBeNull();
    expect(torusImage(Math.PI / 2)).toMatchObject({ R: 1 });
    expect(torusImage(Math.PI / 2)!.r).toBeLessThan(1e-12);
  });

  it('split S³ in the ratio cos²η : sin²η, half and half for the Clifford torus', () => {
    expect(torusShares(Math.PI / 4)!.inside).toBeCloseTo(0.5, 14);
    expect(torusShares(Math.PI / 4)!.area).toBeCloseTo(2 * Math.PI * Math.PI, 12);
    expect(torusShares(0)).toMatchObject({ inside: 1, outside: 0, area: 0 });
    expect(torusShares(-1)).toBeNull();
    // Monte Carlo: uniform points on S³ (normalised Gaussian 4-vectors, seeded).
    const rng = seededRng(2026);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(TAU * rng());
    const eta = 0.6;
    let outside = 0;
    const N = 40_000;
    for (let k = 0; k < N; k++) {
      const v = [gauss(), gauss(), gauss(), gauss()];
      const n = Math.hypot(...v);
      if (Math.hypot(v[1], v[2]) / n <= Math.sin(eta)) outside++;
    }
    expect(outside / N).toBeCloseTo(torusShares(eta)!.outside, 1);
    expect(Math.abs(outside / N - Math.sin(eta) ** 2)).toBeLessThan(0.01);
  });
});

describe('linking numbers', () => {
  const circle = (c: number[], r: number, plane: 'xy' | 'xz' | 'yz', n = 120) =>
    Array.from({ length: n }, (_, i) => {
      const t = (TAU * i) / n;
      const a = r * Math.cos(t);
      const b = r * Math.sin(t);
      return plane === 'xy' ? [c[0] + a, c[1] + b, c[2]] : plane === 'xz' ? [c[0] + a, c[1], c[2] + b] : [c[0], c[1] + a, c[2] + b];
    });

  it('the Hopf link in ℝ³ links once; far-apart circles link 0; symmetric and sign-flipping', () => {
    const A = circle([0, 0, 0], 1, 'xy');
    const B = circle([1, 0, 0], 1, 'xz');
    const lk = linkingNumber(A, B)!;
    expect(Math.abs(lk)).toBeCloseTo(1, 6);
    expect(linkingNumber(B, A)!).toBeCloseTo(lk, 6);
    expect(linkingNumber(A, [...B].reverse())!).toBeCloseTo(-lk, 6);
    expect(linkingNumber(A, circle([5, 0, 0], 1, 'xz'))!).toBeCloseTo(0, 6);
    expect(linkingNumber(A, circle([0, 0, 3], 1, 'yz'))!).toBeCloseTo(0, 6);
    expect(linkingNumber(A, [[0, 0, 0]])).toBeNull();
    expect(linkingNumber(A, [[0, 0, 0], [1, NaN, 0], [2, 0, 0]])).toBeNull();
  });

  it('two Hopf fibres link once in S³', () => {
    // Fibres of the Hopf map are the circles q·exp(it): left cosets of the circle subgroup.
    const fibre = (q: Quat) => Array.from({ length: 160 }, (_, k) => qmul(q, [Math.cos((TAU * k) / 160), Math.sin((TAU * k) / 160), 0, 0]) as Quat);
    const a = fibre([1, 0, 0, 0]);
    const b = fibre([Math.cos(0.8), 0, Math.sin(0.8), 0]);
    const c = fibre([Math.cos(1.3), 0, Math.sin(1.3) * 0.6, Math.sin(1.3) * 0.8]);
    expect(Math.abs(linkingInS3(a, b)!.value)).toBe(1);
    expect(Math.abs(linkingInS3(a, c)!.value)).toBe(1);
    expect(Math.abs(linkingInS3(a, b)!.raw)).toBeCloseTo(1, 3);
  });

  it('the two core circles link once, and a (p, q) curve on the torus links them p and q times', () => {
    const xyCore = greatCirclePoints([0, 1, 0, 0], [0, 0, 1, 0]);
    const wzCore = greatCirclePoints([1, 0, 0, 0], [0, 0, 0, 1]);
    const cores = linkingInS3(xyCore, wzCore)!;
    expect(Math.abs(cores.value)).toBe(1);
    for (const [p, q] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 3],
      [3, 1],
    ]) {
      for (const eta of [Math.PI / 4, 0.4, 1.2]) {
        const curve = torusCurve(eta, p, q, 300);
        expect(Math.abs(linkingInS3(curve, xyCore)!.value)).toBe(p);
        expect(Math.abs(linkingInS3(curve, wzCore)!.value)).toBe(q);
      }
    }
  });

  it('refuses curves that meet', () => {
    const xyCore = greatCirclePoints([0, 1, 0, 0], [0, 0, 1, 0]);
    expect(linkingInS3(xyCore, torusCurve(Math.PI / 2, 1, 1))).toBeNull();
    expect(linkingInS3(xyCore, xyCore.slice(0, 2))).toBeNull();
  });
});
