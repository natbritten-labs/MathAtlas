import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/qft/numerics';
import { AB_DEFAULT, abSteps, makeAbSim, stepAb, totalProbability, type AbConfig } from '@/lib/yang-mills/aharonov-bohm';
import { divergence, makeWaves, scattering, stepUniform, stepWaves, uniformEnergy, waveEnergy, type Uniform } from '@/lib/yang-mills/classical';
import { connectionAt, curvature, curvatureAt, curvatureFromLoop, fluxInside, loopIntegral, rollRectangle, routesDiffer, windingNumber, type Blob, type Su2Connection } from '@/lib/yang-mills/connection';
import { bpst, densities, eta, fieldStrength, integrateInstanton, lumpCharge, lumpDensity } from '@/lib/yang-mills/instanton';
import { angleOf } from '@/lib/yang-mills/su2';
import { capFlux, CUBE_EDGES, CUBE_FACES, cubeReport, seam, sphereMismatch } from '@/lib/yang-mills/u1';

const blobs: Blob[] = [{ x: 0.4, y: 0.2, flux: 2, s: 0.35 }, { x: -0.8, y: -0.5, flux: -1.2, s: 0.5 }];
const loop = [{ x: -1.5, y: -1.2 }, { x: 1.3, y: -0.9 }, { x: 1.1, y: 1.2 }, { x: -0.9, y: 0.8 }];

describe('connections', () => {
  it('has the stated curl', () => {
    const h = 1e-4;
    for (const p of [{ x: 0.4, y: 0.2 }, { x: 0.1, y: -0.6 }]) {
      const curl = (connectionAt(blobs, { x: p.x + h, y: p.y }, 0.7).y - connectionAt(blobs, { x: p.x - h, y: p.y }, 0.7).y - connectionAt(blobs, { x: p.x, y: p.y + h }, 0.7).x + connectionAt(blobs, { x: p.x, y: p.y - h }, 0.7).x) / (2 * h);
      expect(curl).toBeCloseTo(curvatureAt(blobs, p), 5);
    }
  });
  it('satisfies Stokes, with winding, and ignores the gauge', () => {
    expect(loopIntegral(blobs, loop)).toBeCloseTo(fluxInside(blobs, loop, 2, 400), 2);
    expect(loopIntegral(blobs, loop, 3)).toBeCloseTo(loopIntegral(blobs, loop), 6);
    expect(windingNumber(loop, { x: 0, y: 0 })).toBe(1);
    expect(windingNumber([...loop, ...loop].reverse(), { x: 0, y: 0 })).toBe(-2);
    const eight = [{ x: -1, y: -1 }, { x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }];
    expect(loopIntegral(blobs, eight)).toBeCloseTo(fluxInside(blobs, eight, 2, 1200), 2);
  });
  it('recovers the non-abelian curvature from shrinking loops, bracket included', () => {
    const c: Su2Connection = { ax: [0.8, 0, 0.2], ay: [0, 1, -0.3], axY: [0.3, 0.1, 0], ayX: [0, -0.2, 0.5] };
    const p = { x: 0.2, y: 0.1 };
    const exact = curvature(c, p);
    expect(Math.hypot(...exact.bracket)).toBeGreaterThan(0.5);
    const err = (e: number) => Math.hypot(...curvatureFromLoop(c, p, e).map((x, i) => x - exact.total[i]));
    expect(err(0.01)).toBeLessThan(0.02);
    expect(err(0.05) / err(0.1)).toBeCloseTo(0.5, 1);
  });
  it('turns a rolled ball only when both sides are non-zero', () => {
    expect(angleOf(rollRectangle(1, 0))).toBeCloseTo(0, 6);
    expect(angleOf(rollRectangle(0.05, 0.05))).toBeCloseTo(0.0025, 5);
    expect(angleOf(rollRectangle(Math.PI / 2, Math.PI / 2))).toBeCloseTo((2 * Math.PI) / 3, 6);
    expect(angleOf(routesDiffer(1, 1))).toBeGreaterThan(0.5);
  });
});

describe('electromagnetism', () => {
  const small: AbConfig = { ...AB_DEFAULT, nx: 120, ny: 64, wall: 60 };
  const run = (c: AbConfig, steps: number, absorb: boolean) => {
    const s = makeAbSim(c);
    for (let i = 0; i < steps; i++) stepAb(s, absorb);
    return s;
  };
  it('conserves probability, repeats with one flux quantum, and is blind to the gauge', () => {
    expect(totalProbability(run({ ...small, flux: 0.3 }, 150, false))).toBeCloseTo(1, 10);
    const a = run({ ...small, flux: 0.3 }, 200, true).screen;
    const b = run({ ...small, flux: 1.3 }, 200, true).screen;
    const c = run({ ...small, flux: 0.3, string: 'down' }, 200, true).screen;
    const d = run({ ...small, flux: 0.8 }, 200, true).screen;
    let diff = 0;
    let scale = 0;
    for (let y = 0; y < a.length; y++) {
      expect(b[y]).toBeCloseTo(a[y], 12);
      expect(c[y]).toBeCloseTo(a[y], 12);
      diff += Math.abs(d[y] - a[y]);
      scale += a[y];
    }
    expect(scale).toBeGreaterThan(0);
    expect(diff / scale).toBeGreaterThan(0.1);
    expect(abSteps(AB_DEFAULT)).toBeLessThan(800);
  });
  it('gives symmetric fringes at zero flux, dark in the middle at half', () => {
    const full = run(AB_DEFAULT, abSteps(AB_DEFAULT), true).screen;
    const half = run({ ...AB_DEFAULT, flux: 0.5 }, abSteps(AB_DEFAULT), true).screen;
    const n = full.length;
    for (let y = 0; y < n; y++) expect(full[y]).toBeCloseTo(full[n - 1 - y], 10);
    const mid = n / 2;
    expect(full[mid]).toBeGreaterThan(8 * half[mid]);
  });
  it('has no net flux out of a cube, except in whole units mod 2π', () => {
    const rng = makeRng(5);
    expect(CUBE_EDGES).toHaveLength(12);
    expect(CUBE_FACES).toHaveLength(6);
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) {
      const r = cubeReport(CUBE_EDGES.map(() => 2 * Math.PI * (rng.uniform() - 0.5)));
      expect(r.rawTotal).toBeCloseTo(0, 10);
      const sum = r.physical.reduce((s, x) => s + x, 0) / (2 * Math.PI);
      expect(sum).toBeCloseTo(r.monopole, 9);
      seen.add(Math.abs(r.monopole));
    }
    expect(seen.has(1)).toBe(true);
    expect(cubeReport(CUBE_EDGES.map(() => 0.3 * (rng.uniform() - 0.5))).monopole).toBe(0);
  });
  it('closes the sphere only for whole fluxes', () => {
    expect(capFlux(3, Math.PI)).toBeCloseTo(3, 12);
    for (const t of [0.4, 1.2, 2.8]) expect(sphereMismatch(1.7, t).gap).toBeCloseTo(1.7, 12);
    expect(seam(2)).toBeCloseTo(0, 12);
    expect(seam(1.5)).toBeCloseTo(2, 12);
  });
});

describe('classical fields', () => {
  it('conserves energy and scatters only when the colours differ', () => {
    const s = makeWaves(1, 1.4, false);
    const same = makeWaves(1, 1.4, true);
    const e0 = waveEnergy(s).total;
    let peak = 0;
    for (let i = 0; i < 560; i++) {
      stepWaves(s);
      stepWaves(same);
      peak = Math.max(peak, waveEnergy(s).interaction);
    }
    expect(waveEnergy(s).total / e0).toBeCloseTo(1, 2);
    expect(peak / e0).toBeGreaterThan(0.02);
    expect(scattering(s, same)).toBeGreaterThan(0.1);
    expect(waveEnergy(same).interaction).toBe(0);
    const weak = makeWaves(0, 1.4, false);
    for (let i = 0; i < 560; i++) stepWaves(weak);
    expect(scattering(weak, same)).toBeCloseTo(0, 10);
  });
  it('conserves the energy of uniform fields and separates neighbours exponentially', () => {
    let s: Uniform = [1.2, 0.7, 0.3, -0.5];
    const e0 = uniformEnergy(s, 1);
    for (let i = 0; i < 20000; i++) s = stepUniform(s, 1, 0.004);
    expect(uniformEnergy(s, 1)).toBeCloseTo(e0, 3);
    const d = divergence([1.2, 0.7, 0.3, -0.5], 1, 120);
    expect(d.gap[d.gap.length - 1]).toBeGreaterThan(1e-4);
    const free = divergence([1.2, 0.7, 0.3, -0.5], 0, 120);
    expect(free.gap[free.gap.length - 1]).toBeLessThan(1e-7);
  });
});

describe('instantons', () => {
  it('is self-dual, with action 8π² and charge 1 at every size', () => {
    const F = fieldStrength(bpst(0.8), [0.3, -0.4, 0.2, 0.5]);
    for (let a = 0; a < 3; a++) {
      expect(F[a][0][1]).toBeCloseTo(F[a][2][3], 7);
      expect(F[a][1][2]).toBeCloseTo(F[a][0][3], 7);
      expect(F[a][2][0]).toBeCloseTo(F[a][1][3], 7);
    }
    for (const rho of [0.3, 1, 2.5]) {
      const { action, charge } = integrateInstanton(rho);
      expect(action / (8 * Math.PI ** 2)).toBeCloseTo(1, 3);
      expect(charge).toBeCloseTo(1, 3);
    }
    // Density of the exact solution: 48ρ⁴/(r² + ρ²)⁴ with g = 1.
    expect(densities(bpst(1), [0.5, 0, 0, 0]).action).toBeCloseTo(48 / 1.25 ** 4, 4);
    for (let a = 0; a < 3; a++) for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) expect(eta(a, m, n)).toBeCloseTo(-eta(a, n, m), 12);
  });
  it('gives each lump charge one however they overlap', () => {
    expect(lumpDensity([{ t: 0, rho: 1 }], 0.6, 0.5)).toBeCloseTo(densities(bpst(1), [0.5, 0, 0, 0.6]).charge, 5);
    expect(lumpCharge([{ t: 0, rho: 1 }])).toBeCloseTo(1, 1);
    expect(lumpCharge([{ t: -1, rho: 0.7 }, { t: 1.2, rho: 1 }])).toBeCloseTo(2, 1);
    expect(lumpCharge([{ t: -2, rho: 0.7 }, { t: 0, rho: 1 }, { t: 1.5, rho: 0.5 }])).toBeCloseTo(3, 1);
  });
});
