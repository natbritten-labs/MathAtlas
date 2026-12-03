import { describe, expect, it, vi } from 'vitest';
import {
  advance,
  cloneState,
  cosineInterpolant,
  curvatureRatio,
  embedProfile,
  equivalentRadius,
  flowStatus,
  fromProfile,
  gridSpread,
  heatRing,
  heatStableDt,
  minRicci,
  polarProfile,
  poleSlopes,
  predictedExtinction,
  profile,
  range,
  regrid,
  rescaleToVolume,
  roundExtinctionTime,
  roundRadius,
  roundSphere,
  runToEnd,
  stableTimeStep,
  step,
  thinnestNeck,
  unitSphereVolume,
  volume,
  type RicciState,
} from '@/lib/poincare/ricci';

vi.setConfig({ testTimeout: 30_000 });

/** A sphere of revolution from polar radii at equally spaced angles from the top pole. */
function shape(radii: number[], n: number, N: number): RicciState {
  const rho = cosineInterpolant(radii);
  if (!rho) throw new Error('bad radii');
  const p = polarProfile(rho);
  if (!p) throw new Error('bad profile');
  const s = fromProfile(n, p.s, p.r, N);
  if (!s) throw new Error('bad state');
  return s;
}

const PEANUT = [1.45, 1.2, 0.75, 0.55, 0.75, 1.2, 1.45];
const EGG = [1.3, 1.15, 0.95, 0.85, 0.8, 0.8, 0.85];
/** A 3-sphere dumbbell whose neck pinches (two bulbs of polar radius 1.7, a waist of 0.3). */
const DUMBBELL = [1.7, 1.35, 0.65, 0.3, 0.65, 1.35, 1.7];

function allFinite(state: RicciState): boolean {
  const p = profile(state);
  return [state.psi, state.len, p.kRad, p.kTan, p.scalar, p.psiS].every((a) => Array.from(a).every(Number.isFinite));
}

describe('sphere volumes', () => {
  it('matches the known unit-sphere volumes', () => {
    expect(unitSphereVolume(0)).toBe(2);
    expect(unitSphereVolume(1)).toBeCloseTo(2 * Math.PI, 12);
    expect(unitSphereVolume(2)).toBeCloseTo(4 * Math.PI, 12);
    expect(unitSphereVolume(3)).toBeCloseTo(2 * Math.PI ** 2, 12);
    expect(unitSphereVolume(4)).toBeCloseTo((8 * Math.PI ** 2) / 3, 12);
    expect(unitSphereVolume(-1)).toBeNaN();
  });

  it('measures a round sphere and inverts the measurement', () => {
    expect(volume(roundSphere(1, 2, 200)!)).toBeCloseTo(16 * Math.PI, 2);
    expect(volume(roundSphere(2, 1, 200)!)).toBeCloseTo(2 * Math.PI ** 2, 3);
    expect(equivalentRadius(2, 2 * Math.PI ** 2)).toBeCloseTo(1, 12);
    expect(equivalentRadius(1, 0)).toBeNull();
  });
});

describe('the warped-product equations on the round sphere', () => {
  it('has K_rad = K_tan = 1/R² and scalar curvature n(n + 1)/R²', () => {
    for (const n of [1, 2]) {
      const p = profile(roundSphere(n, 2, 120)!);
      for (const arr of [p.kRad, p.kTan]) {
        const r = range(arr)!;
        expect(r.min).toBeGreaterThan(0.25 * 0.995);
        expect(r.max).toBeLessThan(0.25 * 1.005);
      }
      const sc = range(p.scalar)!;
      expect(sc.min).toBeCloseTo((n * (n + 1)) / 4, 2);
      expect(sc.max).toBeCloseTo((n * (n + 1)) / 4, 2);
      expect(p.length).toBeCloseTo(2 * Math.PI, 6);
    }
  });

  it('shrinks S² and S³ exactly as R(t)² = R₀² − 2nt, staying round', () => {
    for (const n of [1, 2]) {
      const s = roundSphere(n, 1, 80)!;
      for (const t of [0.05, 0.1, 0.15, 0.2].map((x) => x / n)) {
        advance(s, { untilTime: t, maxSteps: 1e6 });
        expect(s.t).toBeCloseTo(t, 12);
        const R = equivalentRadius(n, volume(s))!;
        expect(Math.abs(R - roundRadius(n, 1, t)!)).toBeLessThan(2e-4);
        expect(profile(s).length / Math.PI).toBeCloseTo(roundRadius(n, 1, t)!, 3);
        expect(curvatureRatio(s)!).toBeLessThan(1.002);
        const [a, b] = poleSlopes(s);
        expect(a).toBeCloseTo(1, 9);
        expect(b).toBeCloseTo(-1, 9);
      }
    }
  });

  it('converges at second order under grid refinement', () => {
    const err = (N: number) => {
      const s = roundSphere(2, 1, N)!;
      advance(s, { untilTime: 0.1, maxSteps: 1e6 });
      return Math.abs(equivalentRadius(2, volume(s))! - roundRadius(2, 1, 0.1)!);
    };
    const ratio = err(40) / err(80);
    expect(ratio).toBeGreaterThan(3);
    expect(ratio).toBeLessThan(5.5);
  });

  it('goes extinct at R₀²/2n: t = 1/2 for the unit S², 1/4 for the unit S³', () => {
    for (const n of [1, 2]) {
      const end = runToEnd(roundSphere(n, 1, 48)!, { extinctRatio: 0.03 });
      expect(end.status).toBe('extinct');
      expect(end.time).toBeCloseTo(1 / (2 * n), 3);
      expect(roundExtinctionTime(n, volume(roundSphere(n, 1, 200)!))).toBeCloseTo(1 / (2 * n), 3);
    }
    expect(roundRadius(1, 1, 0.5)).toBeNull();
  });
});

describe('Ricci flow on a surface (n = 1)', () => {
  it('loses area at exactly 8π per unit time, whatever the shape (Gauss–Bonnet)', () => {
    const s = shape(PEANUT, 1, 80);
    const A0 = volume(s);
    expect(curvatureRatio(s)).toBeNull(); // the waist is negatively curved
    expect(range(profile(s).kRad)!.min).toBeLessThan(-3);
    for (const t of [0.05, 0.1, 0.2, 0.3]) {
      advance(s, { untilTime: t, maxSteps: 1e6 });
      expect(volume(s)).toBeCloseTo(A0 - 8 * Math.PI * t, 2);
      expect(predictedExtinction(s)!).toBeCloseTo(A0 / (8 * Math.PI), 3);
    }
  });

  it('vanishes at A/8π, and grid refinement barely moves the time', () => {
    const times = [40, 80].map((N) => {
      const s = shape(PEANUT, 1, N);
      const end = runToEnd(s, { extinctRatio: 0.05 });
      expect(end.status).toBe('extinct');
      expect(end.time / (volume(s) / (8 * Math.PI))).toBeCloseTo(1, 2);
      return end.time;
    });
    expect(Math.abs(times[0] - times[1]) / times[1]).toBeLessThan(2e-3);
  });

  it('never pinches a neck on a surface, however thin the waist starts', () => {
    const s = shape([0.3, 1.56, 0.7, 0.3, 1.11, 0.3, 0.63], 1, 60);
    const neck = thinnestNeck(s)!;
    expect(neck.radius / Math.min(...neck.bulbs)).toBeLessThan(0.05);
    expect(flowStatus(s, { neckRatio: 0.05 })).toBe('running');
    const end = runToEnd(s, { extinctRatio: 0.05, neckRatio: 0.05 });
    expect(end.status).toBe('extinct');
    expect(end.time / (volume(s) / (8 * Math.PI))).toBeCloseTo(1, 2);
  });

  it('rounds out a bumpy sphere when rescaled to fixed area', () => {
    const s = shape(EGG, 1, 60);
    const A = volume(s);
    const ratios = [curvatureRatio(s)!];
    expect(ratios[0]).toBeGreaterThan(2);
    let status = 'running';
    while (status === 'running') {
      status = advance(s, { fixedVolume: A, maxSteps: 2000, extinctRatio: 0.05 });
      ratios.push(curvatureRatio(s)!);
    }
    expect(status).toBe('extinct');
    expect(volume(s)).toBeCloseTo(A, 8);
    expect(ratios.at(-1)!).toBeLessThan(1.02);
    // It falls steadily towards 1 (allowing a little numerical wobble near the end).
    for (let i = 1; i < ratios.length; i++) expect(ratios[i]).toBeLessThan(ratios[i - 1] * 1.002);
    expect(embedProfile(s).embeddable).toBe(true);
  });

  it('rescaling changes the size but not the shape or the flow time', () => {
    const plain = shape(EGG, 1, 48);
    const scaled = cloneState(plain);
    const A = volume(plain);
    expect(rescaleToVolume(scaled, 4 * A)).toBe(true);
    expect(volume(scaled)).toBeCloseTo(4 * A, 8);
    expect(scaled.scale).toBeCloseTo(2, 10);
    expect(curvatureRatio(scaled)!).toBeCloseTo(curvatureRatio(plain)!, 8);
    advance(plain, { untilTime: 0.2, maxSteps: 1e6 });
    advance(scaled, { untilTime: 0.2, maxSteps: 1e6, fixedVolume: 4 * A });
    expect(scaled.t).toBeCloseTo(0.2, 12);
    expect(curvatureRatio(scaled)!).toBeCloseTo(curvatureRatio(plain)!, 3);
    expect(volume(scaled) / scaled.scale ** 2).toBeCloseTo(volume(plain), 3);
    expect(rescaleToVolume(scaled, 0)).toBe(false);
    expect(rescaleToVolume(scaled, NaN)).toBe(false);
  });
});

describe('Ricci flow on the 3-sphere (n = 2)', () => {
  it('rounds a positively curved egg (Hamilton 1982) and refinement agrees on extinction', () => {
    const times = [40, 80].map((N) => {
      const s = shape(EGG, 2, N);
      expect(minRicci(s)).toBeGreaterThan(1);
      expect(curvatureRatio(s)!).toBeGreaterThan(4);
      const end = runToEnd(s, { extinctRatio: 0.05 });
      expect(end.status).toBe('extinct');
      return end.time;
    });
    expect(Math.abs(times[0] - times[1]) / times[1]).toBeLessThan(2e-3);
    const s = shape(EGG, 2, 48);
    advance(s, { untilTime: 0.95 * times[1], maxSteps: 1e6 });
    expect(curvatureRatio(s)!).toBeLessThan(1.1);
    expect(minRicci(s)).toBeGreaterThan(0);
    // Near extinction the round-sphere estimate is close to the real end.
    expect(predictedExtinction(s)!).toBeCloseTo(times[1], 2);
  });

  it('pinches a thin neck, finitely, at a time that refinement agrees on', () => {
    const times = [60, 120].map((N) => {
      const s = shape(DUMBBELL, 2, N);
      expect(thinnestNeck(s)!.index).toBe(N / 2);
      const status = advance(s, { maxSteps: 1e6 });
      expect(status).toBe('neckPinch');
      expect(allFinite(s)).toBe(true);
      const neck = thinnestNeck(s)!;
      expect(neck.radius / Math.min(...neck.bulbs)).toBeLessThan(0.03);
      return s.t;
    });
    expect(Math.abs(times[0] - times[1]) / times[1]).toBeLessThan(0.01);
  });

  it('stays finite far into the pinch when asked to keep going', () => {
    const s = shape(DUMBBELL, 2, 80);
    expect(advance(s, { maxSteps: 1e6, neckRatio: 1e-4 })).toBe('neckPinch');
    expect(allFinite(s)).toBe(true);
    expect(range(profile(s).kTan)!.max).toBeGreaterThan(1e6);
  });

  it('a mild waist does not pinch: the whole sphere shrinks first', () => {
    const s = shape([1.3, 1.15, 0.85, 0.7, 0.85, 1.15, 1.3], 2, 60);
    expect(thinnestNeck(s)).not.toBeNull();
    expect(advance(s, { maxSteps: 1e6, extinctRatio: 0.05 })).toBe('extinct');
  });
});

describe('profiles, grids and embeddings', () => {
  it('interpolates radii by an even cosine series', () => {
    const vals = [1.2, 0.9, 1.1, 0.7, 1.3];
    const f = cosineInterpolant(vals)!;
    vals.forEach((v, j) => expect(f((Math.PI * j) / 4)).toBeCloseTo(v, 12));
    expect(f(-0.3)).toBeCloseTo(f(0.3), 12);
    expect((f(1e-5) - f(0)) / 1e-5).toBeCloseTo(0, 3);
    expect(cosineInterpolant([1])).toBeNull();
    expect(cosineInterpolant([1, NaN])).toBeNull();
  });

  it('builds the unit circle’s meridian from ρ = 1', () => {
    const p = polarProfile(() => 1)!;
    expect(p.s.at(-1)!).toBeCloseTo(Math.PI, 5);
    expect(Math.max(...p.r)).toBeCloseTo(1, 5);
    expect(polarProfile(() => -1)).toBeNull();
    expect(polarProfile(() => NaN)).toBeNull();
  });

  it('lays a round sphere out as a circle, and flags a profile steeper than 1', () => {
    const e = embedProfile(roundSphere(1, 1.5, 100)!);
    expect(e.embeddable).toBe(true);
    for (let i = 0; i < e.r.length; i += 10) expect(Math.hypot(e.r[i], e.z[i])).toBeCloseTo(1.5, 3);
    const steep = fromProfile(1, [0, 0.1, 0.2], [0, 0.5, 0], 20)!;
    const f = embedProfile(steep);
    expect(f.embeddable).toBe(false);
    expect(f.worstSlope).toBeGreaterThan(4);
  });

  it('regridding keeps the geometry', () => {
    const s = shape(PEANUT, 1, 120);
    advance(s, { untilTime: 0.1, maxSteps: 1e6, regridRatio: Infinity });
    expect(gridSpread(s)).toBeGreaterThan(1.2);
    const before = { v: volume(s), L: profile(s).length, k: range(profile(s).kRad)! };
    expect(regrid(s, 1)).toBe(true);
    expect(gridSpread(s)).toBeLessThan(1.1);
    expect(volume(s)).toBeCloseTo(before.v, 4);
    expect(profile(s).length).toBeCloseTo(before.L, 4);
    const after = range(profile(s).kRad)!;
    expect(after.min).toBeCloseTo(before.k.min, 1);
    expect(after.max).toBeCloseTo(before.k.max, 1);
    expect(regrid(s, -1)).toBe(false);
  });

  it('finds the neck of a peanut and none on a round sphere', () => {
    expect(thinnestNeck(roundSphere(2, 1)!)).toBeNull();
    const neck = thinnestNeck(shape(PEANUT, 2, 80))!;
    expect(neck.index).toBe(40);
    expect(neck.radius).toBeCloseTo(0.55, 2);
  });
});

describe('degenerate input', () => {
  it('refuses bad metrics with null', () => {
    expect(roundSphere(0, 1)).toBeNull();
    expect(roundSphere(1, 0)).toBeNull();
    expect(roundSphere(1, NaN)).toBeNull();
    expect(roundSphere(1, 1, 3)).toBeNull();
    expect(fromProfile(1, [0, 1], [0, 0])).toBeNull();
    expect(fromProfile(1, [0, 1, 2], [0, 0, 0])).toBeNull();
    expect(fromProfile(1, [0, 1, 1], [0, 1, 0])).toBeNull();
    expect(fromProfile(1, [0, 1, 2], [0, -1, 0])).toBeNull();
    expect(fromProfile(1, [0, 1, 2], [0, 1, 0], 4)).toBeNull();
  });

  it('will not step a broken state, and reports it', () => {
    const s = roundSphere(2, 1, 40)!;
    s.psi[10] = NaN;
    expect(flowStatus(s)).toBe('failed');
    expect(step(s)).toBe(0);
    expect(stableTimeStep(s)).toBe(0);
    expect(advance(s)).toBe('failed');
    const t = roundSphere(1, 1, 40)!;
    t.len[3] = 0;
    expect(step(t)).toBe(0);
    expect(regrid(t)).toBe(false);
  });

  it('works at any scale, exactly as parabolic scaling says', () => {
    const unit = roundSphere(2, 1, 24)!;
    advance(unit, { maxSteps: 50 });
    for (const R of [1e-6, 1e6]) {
      const s = roundSphere(2, R, 24)!;
      expect(advance(s, { maxSteps: 50 })).toBe('running');
      expect(allFinite(s)).toBe(true);
      expect(s.t / (R * R)).toBeCloseTo(unit.t, 10);
      expect(s.psi[7] / R).toBeCloseTo(unit.psi[7], 10);
    }
  });
});

describe('the heat equation on a ring', () => {
  const M = 128;
  const L = 2 * Math.PI;
  const xs = Array.from({ length: M }, (_, i) => (L * i) / M);

  it('damps the mode cos kx by e^{−k²t}', () => {
    for (const k of [1, 3]) {
      const out = heatRing(
        xs.map((x) => Math.cos(k * x)),
        L,
        0.2
      )!;
      expect(out[0]).toBeCloseTo(Math.exp(-k * k * 0.2), 2);
    }
  });

  it('keeps the total heat, never raises the maximum and flattens out', () => {
    const u = xs.map((x) => (x < 1 ? 3 : 0) + 0.5 * Math.sin(5 * x));
    const mean = u.reduce((a, b) => a + b) / M;
    let prev = Math.max(...u);
    let cur: Float64Array = Float64Array.from(u);
    for (let i = 0; i < 10; i++) {
      cur = heatRing(cur, L, 0.05)!;
      expect(cur.reduce((a, b) => a + b) / M).toBeCloseTo(mean, 10);
      expect(Math.max(...cur)).toBeLessThanOrEqual(prev + 1e-12);
      prev = Math.max(...cur);
    }
    const r = range(heatRing(cur, L, 5)!)!;
    expect(r.max - r.min).toBeLessThan(1e-2);
  });

  it('refuses bad input', () => {
    expect(heatRing([1, 2], 1, 1)).toBeNull();
    expect(heatRing([1, 2, 3], 1, -1)).toBeNull();
    expect(heatRing([1, NaN, 3], 1, 1)).toBeNull();
    expect(heatRing([1, 2, 3], 0, 1)).toBeNull();
    expect(Array.from(heatRing([1, 2, 3], 1, 0)!)).toEqual([1, 2, 3]);
    expect(heatStableDt(0.1)).toBeCloseTo(0.005, 12);
  });
});
