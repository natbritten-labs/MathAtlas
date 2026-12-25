import { describe, expect, it } from 'vitest';
import { MU0 } from '@/lib/electromagnetism/constants';
import { ellipticKE, loopField, mutualInductance, segmentField, traceLine3, wireField } from '@/lib/electromagnetism/biot';
import { runningCirculation, winding, wiresField } from '@/lib/electromagnetism/circulation';
import { ionRadius, ionSpeed, massAt, throughSlit, U } from '@/lib/electromagnetism/spectrometer';
import { type Block, blockField, blocksField, dipoleField, needlesEnergy, stepNeedles, strengthAlong } from '@/lib/electromagnetism/magnets';
import { demag, filmEnergy, makeFilm, meanM, stepFilm } from '@/lib/electromagnetism/domains';
import { mulberry } from '@/lib/electromagnetism/random';
import type { V3 } from '@/lib/electromagnetism/vec';
import type { Vec } from '@/lib/electromagnetism/charges';

const ring = (a: number, n: number): V3[] => Array.from({ length: n }, (_, i) => [a * Math.cos((2 * Math.PI * i) / n), a * Math.sin((2 * Math.PI * i) / n), 0]);

describe('fields of currents', () => {
  it('gives μ₀I/2πd beside a long wire', () => {
    const B = segmentField([0, 0, -1000], [0, 0, 1000], 3, [0.05, 0, 0]);
    expect(B[1] / ((MU0 * 3) / (2 * Math.PI * 0.05))).toBeCloseTo(1, 6);
    expect(B[0]).toBeCloseTo(0, 15);
  });
  it('agrees with itself: loop by elliptic integrals, loop by pieces, loop on the axis', () => {
    expect(ellipticKE(0.5)[0]).toBeCloseTo(1.8540746773, 9);
    expect(ellipticKE(0.5)[1]).toBeCloseTo(1.3506438810, 9);
    for (const [rho, z] of [[0, 0.03], [0.04, 0.02], [0.15, -0.05]]) {
      const b = wireField(ring(0.1, 4000), true, 2, [rho, 0, z]);
      const e = loopField(0.1, 2, rho, z);
      expect(b[0] / 1e-6).toBeCloseTo(e[0] / 1e-6, 4);
      expect(b[2] / 1e-6).toBeCloseTo(e[1] / 1e-6, 4);
    }
  });
  it('gives a mutual inductance equal to the flux through the second loop', () => {
    let flux = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const r = ((i + 0.5) / n) * 0.06;
      flux += loopField(0.1, 1, r, 0.04)[1] * 2 * Math.PI * r * (0.06 / n);
    }
    expect(mutualInductance(0.1, 0.06, 0.04) / flux).toBeCloseTo(1, 5);
    expect(mutualInductance(0.1, 0.06, 0.04)).toBeCloseTo(mutualInductance(0.06, 0.1, 0.04), 15);
  });
  it('closes field lines round a loop', () => {
    const f = (p: V3): V3 => {
      const rho = Math.hypot(p[0], p[1]);
      const [r, z] = loopField(0.1, 1, rho, p[2]);
      return rho > 0 ? [(r * p[0]) / rho, (r * p[1]) / rho, z] : [0, 0, z];
    };
    const l = traceLine3(f, [0.06, 0, 0], 0.002, 2000, (p, i) => i > 10 && Math.hypot(p[0] - 0.06, p[2]) < 0.0015);
    const end = l[l.length - 1];
    expect(l.length).toBeLessThan(400);
    expect(Math.hypot(end[0] - 0.06, end[2])).toBeLessThan(0.002);
  });
});

describe('Ampère’s law', () => {
  const wires = [{ x: 0, y: 0, I: 4 }, { x: 0.1, y: 0.02, I: -1.5 }];
  it('counts μ₀I once for each time round', () => {
    const twice: Vec[] = Array.from({ length: 200 }, (_, i) => [0.05 * Math.cos((4 * Math.PI * i) / 200), 0.03 * Math.sin((4 * Math.PI * i) / 200)]);
    expect(winding(twice, 0, 0)).toBe(2);
    const c = runningCirculation([...twice, twice[0]], wires);
    expect(c[c.length - 1] / (MU0 * 8)).toBeCloseTo(1, 9);
  });
  it('matches B·dl summed along the path', () => {
    let s = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) s += (wiresField(wires, 0.05, -0.1 + (0.2 * (i + 0.5)) / n)[1] * 0.2) / n;
    expect(runningCirculation([[0.05, -0.1], [0.05, 0.1]], wires)[1] / s).toBeCloseTo(1, 6);
  });
});

describe('mass spectrometer', () => {
  it('keeps energy and finds each mass where it should', () => {
    expect(0.5 * 20 * U * ionSpeed(20, 3000) ** 2).toBeCloseTo(3000 * 1.602176634e-19, 25);
    expect(massAt(2 * ionRadius(22, 3000, 0.2), 3000, 0.2)).toBeCloseTo(22, 9);
    const d = 0.3;
    const B = (2 * ionRadius(19.9924, 3000, 1)) / d;
    expect(throughSlit('neon', 3000, B, d, 0.01, 0.0005)).toBeCloseTo(0.9048, 3);
  });
});

describe('magnets', () => {
  const bar: Block = { x: 0, y: 0, a: 0.01, b: 0.01, angle: 0.3, Br: 1.2 };
  it('matches a sheet of dipoles far away, and has no divergence', () => {
    const [bx, by] = blockField(bar, 0.4, 0.3);
    // A two-dimensional dipole: B = (Br·area/2π r²)(2(m·r)r − m).
    const k = (1.2 * 4e-4) / (2 * Math.PI * 0.25);
    const d = 2 * (Math.cos(0.3) * 0.8 + Math.sin(0.3) * 0.6);
    expect(bx / (k * (d * 0.8 - Math.cos(0.3)))).toBeCloseTo(1, 2);
    expect(by / (k * (d * 0.6 - Math.sin(0.3)))).toBeCloseTo(1, 2);
    const h = 1e-6;
    for (const [x, y] of [[0.013, 0.004], [-0.02, 0.011], [0.003, 0.002]]) {
      const div = (blockField(bar, x + h, y)[0] - blockField(bar, x - h, y)[0] + blockField(bar, x, y + h)[1] - blockField(bar, x, y - h)[1]) / (2 * h);
      expect(Math.abs(div)).toBeLessThan(1e-3);
    }
  });
  it('puts a Halbach row’s field on one side', () => {
    const row = Array.from({ length: 12 }, (_, i): Block => ({ x: i * 0.02, y: 0, a: 0.01, b: 0.01, angle: (-i * Math.PI) / 2, Br: 1 }));
    const up = strengthAlong(row, 0.04, 0.2, 0.02);
    const down = strengthAlong(row, 0.04, 0.2, -0.02);
    expect(Math.max(up, down) / Math.min(up, down)).toBeGreaterThan(5);
    expect(Math.hypot(...blocksField(row, 0.1, 0.5))).toBeLessThan(0.02);
  });
  it('lets needles settle to a lower energy, nose to tail', () => {
    const n = 6;
    const needles = { x: Float64Array.from({ length: n }, (_, i) => i * 0.03), y: new Float64Array(n), angle: Float64Array.from({ length: n }, (_, i) => 0.4 + i), spin: new Float64Array(n), m: 0.05, inertia: 2e-8, damping: 3 };
    const before = needlesEnergy(needles);
    for (let i = 0; i < 20000; i++) stepNeedles(needles, () => [0, 0], 1e-3);
    expect(needlesEnergy(needles)).toBeLessThan(before);
    for (const a of needles.angle) expect(Math.abs(Math.sin(a))).toBeLessThan(0.05);
    expect(dipoleField(1, 0, 1, 0)[0]).toBeCloseTo(2e-7, 12);
  });
});

describe('domains', () => {
  it('lowers its energy, and splits up only when there is a stray field', () => {
    const f = makeFilm(32, mulberry(3), { pinning: 0 });
    let last = filmEnergy(f, 0);
    for (let i = 0; i < 200; i++) {
      stepFilm(f, 0);
      const e = filmEnergy(f, 0);
      expect(e).toBeLessThan(last + 1e-9);
      last = e;
    }
    expect(Math.abs(meanM(f))).toBeLessThan(0.15);
    expect(Math.max(...f.m)).toBeGreaterThan(0.4);
    expect(Math.min(...f.m)).toBeLessThan(-0.4);
    expect(demag(0, 5)).toBe(1);
    expect(demag(10, 5)).toBeCloseTo(0.02, 6);
  });
  it('remembers the field it was in when cold, and forgets when hot', () => {
    const loop = (T: number) => {
      const f = makeFilm(32, mulberry(5), { T, pinning: 0.25, stray: 0.5 });
      for (let i = 0; i < 150; i++) stepFilm(f, 1.5);
      for (let i = 0; i < 150; i++) stepFilm(f, 1.5 * (1 - i / 150));
      for (let i = 0; i < 100; i++) stepFilm(f, 0);
      return meanM(f);
    };
    expect(loop(0)).toBeGreaterThan(0.1);
    expect(Math.abs(loop(1.6))).toBeLessThan(0.03);
  });
});
