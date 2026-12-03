import { describe, expect, it, vi } from 'vitest';
import {
  advance,
  cloneState,
  cosineInterpolant,
  fromProfile,
  polarProfile,
  poleSlopes,
  rescaleToVolume,
  roundRadius,
  roundSphere,
  runToEnd,
  thinnestNeck,
  volume,
  type RicciState,
} from '@/lib/poincare/ricci';
import {
  advanceSurgeryRun,
  ballVolumeByMarching,
  ballVolumeByShooting,
  bergerSphere,
  capOffAt,
  cylinderRatio,
  geodesicBallVolume,
  modelExtinctionTime,
  modelFlow,
  noncollapsingRatio,
  perelmanLambda,
  rayleighQuotient,
  startSurgeryRun,
  surgeryVolumeAt,
  unitS3BallVolume,
} from '@/lib/poincare/monotone';

vi.setConfig({ testTimeout: 30_000 });

function shape(radii: number[], n: number, N: number): RicciState {
  const rho = cosineInterpolant(radii);
  const p = rho && polarProfile(rho);
  const s = p && fromProfile(n, p.s, p.r, N);
  if (!s) throw new Error('bad shape');
  return s;
}

const PEANUT = [1.45, 1.2, 0.75, 0.55, 0.75, 1.2, 1.45];
const EGG = [1.3, 1.15, 0.95, 0.85, 0.8, 0.8, 0.85];
const BUMP = [1, 1, 1, 1.05, 1.35, 1.05, 1];
const DUMBBELL = [1.7, 1.35, 0.65, 0.3, 0.65, 1.35, 1.7];

describe('Perelman’s λ', () => {
  it('equals the scalar curvature on round spheres: 6/r² on S³ and 2/r² on S²', () => {
    for (const r of [0.5, 1, 2]) {
      expect(Math.abs(perelmanLambda(roundSphere(2, r, 80)!)!.lambda / (6 / (r * r)) - 1)).toBeLessThan(2e-4);
      expect(Math.abs(perelmanLambda(roundSphere(1, r, 80)!)!.lambda / (2 / (r * r)) - 1)).toBeLessThan(2e-4);
    }
    // The minimiser of a round sphere is the constant function.
    const u = perelmanLambda(roundSphere(2, 1, 80)!)!.u;
    expect(Math.min(...u)).toBeGreaterThan(0.999);
  });

  it('converges under refinement', () => {
    const errs = [40, 80, 160].map((N) => Math.abs(perelmanLambda(roundSphere(2, 1, N)!)!.lambda - 6));
    expect(errs[1]).toBeLessThan(errs[0] / 3);
    expect(errs[2]).toBeLessThan(errs[1] / 3);
    const a = perelmanLambda(shape(PEANUT, 2, 80))!.lambda;
    const b = perelmanLambda(shape(PEANUT, 2, 160))!.lambda;
    expect(Math.abs(a - b) / b).toBeLessThan(2e-3);
  });

  it('reports the true metric when the stored one is rescaled', () => {
    const s = shape(EGG, 2, 72);
    const before = perelmanLambda(s)!.lambda;
    rescaleToVolume(s, 3 * volume(s));
    expect(perelmanLambda(s)!.lambda).toBeCloseTo(before, 8);
  });

  it('is the minimum of the Rayleigh quotient, attained by its positive minimiser', () => {
    const s = shape(PEANUT, 2, 80);
    const { lambda, u } = perelmanLambda(s)!;
    expect(Math.min(...u)).toBeGreaterThan(0);
    expect(Math.max(...u)).toBeCloseTo(1, 12);
    expect(rayleighQuotient(s, u)!).toBeCloseTo(lambda, 6);
    const N = s.len.length;
    const trials = [
      new Float64Array(N + 1).fill(1),
      Float64Array.from({ length: N + 1 }, (_, i) => 1 + 0.5 * Math.cos((Math.PI * i) / N)),
      Float64Array.from({ length: N + 1 }, (_, i) => 1 + Math.sin((Math.PI * i) / N)),
    ];
    for (const t of trials) expect(rayleighQuotient(s, t)!).toBeGreaterThanOrEqual(lambda - 1e-9);
    expect(rayleighQuotient(s, new Float64Array(N + 1))).toBeNull();
    expect(rayleighQuotient(s, [1, 2])).toBeNull();
  });

  it('never decreases along Ricci flow (Perelman’s monotonicity), on four starting shapes', () => {
    for (const radii of [EGG, PEANUT, BUMP, DUMBBELL]) {
      const s = shape(radii, 2, 72);
      let prev = perelmanLambda(s)!.lambda;
      let samples = 0;
      for (let k = 0; k < 400; k++) {
        const status = advance(s, { maxSteps: 10, extinctRatio: 0.2 });
        const now = perelmanLambda(s);
        if (!now) break;
        expect(now.lambda).toBeGreaterThanOrEqual(prev * (1 - 1e-6));
        prev = now.lambda;
        samples++;
        if (status !== 'running') break;
      }
      expect(samples).toBeGreaterThan(10);
    }
  });

  it('on a surface too: λ of a peanut 2-sphere increases', () => {
    const s = shape(PEANUT, 1, 80);
    let prev = perelmanLambda(s)!.lambda;
    for (let k = 0; k < 60; k++) {
      advance(s, { maxSteps: 20 });
      const now = perelmanLambda(s)!.lambda;
      expect(now).toBeGreaterThanOrEqual(prev * (1 - 1e-6));
      prev = now;
    }
  });

  it('returns null for a broken state', () => {
    const s = roundSphere(2, 1, 40)!;
    s.psi[10] = -1;
    expect(perelmanLambda(s)).toBeNull();
    const t = roundSphere(2, 1, 40)!;
    t.len[3] = Number.NaN;
    expect(perelmanLambda(t)).toBeNull();
  });
});

describe('geodesic balls', () => {
  it('match the exact volume π(2ρ − sin 2ρ) of balls in the unit 3-sphere', () => {
    const s = roundSphere(2, 1, 120)!;
    for (const [i, rho] of [
      [60, 1],
      [30, 0.5],
      [60, 1.4],
    ]) {
      const exact = unitS3BallVolume(rho)!;
      expect(Math.abs(ballVolumeByShooting(s, i, rho)! / exact - 1)).toBeLessThan(1e-3);
      // Fast marching is first order: a few per cent low, and closer on a finer grid.
      const coarse = ballVolumeByMarching(s, i, rho, 60)!;
      const fine = ballVolumeByMarching(s, i, rho, 240)!;
      expect(Math.abs(fine / exact - 1)).toBeLessThan(0.03);
      expect(Math.abs(fine - exact)).toBeLessThan(Math.abs(coarse - exact));
    }
    expect(unitS3BallVolume(Math.PI)).toBeCloseTo(2 * Math.PI ** 2, 12);
    expect(unitS3BallVolume(-1)).toBeNull();
  });

  it('two methods agree on a dumbbell’s neck', () => {
    const s = shape(DUMBBELL, 2, 80);
    advance(s, { untilTime: 0.09, maxSteps: 1e6 });
    const i = thinnestNeck(s)!.index;
    const r = s.psi[i];
    const a = ballVolumeByShooting(s, i, r)!;
    const b = ballVolumeByMarching(s, i, r, 240)!;
    expect(Math.abs(a - b) / a).toBeLessThan(0.04);
  });

  it('shooting gives up (and the fallback answers) when geodesics reach a pole', () => {
    const s = roundSphere(2, 1, 80)!;
    expect(ballVolumeByShooting(s, 10, 1)).toBeNull();
    expect(geodesicBallVolume(s, 10, 1)).not.toBeNull();
    expect(geodesicBallVolume(s, 0, 1)).toBeNull();
    expect(geodesicBallVolume(s, 40, 0)).toBeNull();
    expect(geodesicBallVolume(s, 40, Number.NaN)).toBeNull();
  });

  it('the cylinder ratio matches its power series', () => {
    // ∫_{−1}^{1} (1 − z²)^k dz = 2^{2k+1}(k!)²/(2k + 1)!, and 1 − cos ρ = Σ (−1)^{k+1} ρ^{2k}/(2k)!.
    let series = 0;
    const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
    for (let k = 1; k < 12; k++) series += ((-1) ** (k + 1) / fact(2 * k)) * ((2 ** (2 * k + 1) * fact(k) ** 2) / fact(2 * k + 1));
    expect(cylinderRatio()).toBeCloseTo(2 * Math.PI * series, 9);
    expect(cylinderRatio()).toBeCloseTo(3.9174, 3);
  });
});

describe('no local collapsing', () => {
  it('a pinching neck stays fat at the curvature scale', () => {
    const s = shape(DUMBBELL, 2, 80);
    const pinch = runToEnd(s, { neckRatio: 1e-3 });
    expect(pinch.status).toBe('neckPinch');
    const readings = [];
    for (let k = 1; k <= 10; k++) {
      advance(s, { untilTime: pinch.time * (1 - 2 ** -k), maxSteps: 1e6, neckRatio: 1e-3 });
      readings.push(noncollapsingRatio(s)!);
    }
    expect(readings[readings.length - 1].sliceRadius).toBeLessThan(0.02);
    for (const r of readings) {
      expect(r.ratio).toBeGreaterThan(3.5);
      expect(r.ratio).toBeLessThan(4.5);
      expect(r.scale).toBeCloseTo(1 / Math.sqrt(r.curvature), 12);
    }
    // At the curvature scale a thin neck looks like the round cylinder S² × ℝ.
    expect(Math.abs(readings[readings.length - 1].ratio / cylinderRatio() - 1)).toBeLessThan(0.06);
  });

  it('reads a round 3-sphere at its equator as π(2 − sin 2)', () => {
    const r = noncollapsingRatio(roundSphere(2, 2, 120)!, 60)!;
    expect(r.scale).toBeCloseTo(2, 3);
    expect(r.ratio).toBeCloseTo(Math.PI * (2 - Math.sin(2)), 2);
    expect(noncollapsingRatio(roundSphere(2, 1, 60)!)).toBeNull(); // no neck
    expect(noncollapsingRatio(roundSphere(1, 1, 60)!, 30)).toBeNull(); // not a 3-sphere
  });

  it('Berger spheres collapse with bounded curvature: the ratio falls linearly in ε', () => {
    const round = bergerSphere(1)!;
    expect(round.volume).toBeCloseTo(2 * Math.PI ** 2, 12);
    expect(round.kVertical).toBe(1);
    expect(round.kHorizontal).toBe(1);
    expect(round.scale).toBe(1);
    for (const e of [0.5, 0.1, 0.01]) {
      const b = bergerSphere(e)!;
      expect(b.volume).toBeCloseTo(2 * Math.PI ** 2 * e, 12);
      expect(b.kHorizontal).toBeCloseTo(4 - 3 * e * e, 12);
      expect(Math.max(b.kVertical, b.kHorizontal)).toBeLessThanOrEqual(4);
      expect(b.ratioLower).toBeLessThanOrEqual(b.ratioUpper);
      expect(b.ratioUpper).toBeLessThanOrEqual(b.volume / b.scale ** 3 + 1e-12);
    }
    // ratio/ε tends to 2π · (area of the disc of radius ½ on S²(½)) · 8 = 8π²(1 − cos 1), from both sides.
    const limit = 8 * Math.PI ** 2 * (1 - Math.cos(1));
    for (const e of [1e-3, 1e-4]) {
      const b = bergerSphere(e)!;
      expect(b.ratioUpper / e).toBeCloseTo(limit, 1);
      expect(b.ratioLower / e).toBeCloseTo(limit, 0);
    }
    const a = bergerSphere(1e-3)!;
    const c = bergerSphere(1e-4)!;
    expect(c.ratioUpper / a.ratioUpper).toBeCloseTo(0.1, 3);
    for (const bad of [0, -0.1, 1.01, Number.NaN, Infinity]) expect(bergerSphere(bad)).toBeNull();
  });
});

describe('extinction of the model spaces', () => {
  it('round S³ vanishes at r²/4, as the solver finds', () => {
    expect(modelExtinctionTime('sphere', 1)).toBe(0.25);
    expect(modelFlow('sphere', 0.25, 1)).toBeNull();
    expect(modelFlow('sphere', 0.1, 1)!.scale).toBeCloseTo(Math.sqrt(0.6), 12);
    const end = runToEnd(roundSphere(2, 1, 60)!, { extinctRatio: 0.02 });
    expect(end.status).toBe('extinct');
    expect(end.time).toBeCloseTo(0.25 * (1 - 0.02 ** 2), 3);
  });

  it('S² × S¹ vanishes when the 2-sphere does: ψ² = ψ₀² − 2t', () => {
    expect(modelExtinctionTime('sphereCircle', 0.6)).toBeCloseTo(0.18, 12);
    for (const t of [0, 0.05, 0.15]) {
      const m = modelFlow('sphereCircle', t, 0.6)!;
      expect(m.scale * 0.6).toBeCloseTo(roundRadius(1, 0.6, t)!, 12);
      expect(m.volume).toBeCloseTo(8 * Math.PI ** 2 * (0.36 - 2 * t), 12);
    }
    expect(modelFlow('sphereCircle', 0.2, 0.6)).toBeNull();
  });

  it('the flat torus is static and the hyperbolic manifold expands for ever: g = (1 + 4t)g₀', () => {
    expect(modelExtinctionTime('torus', 1)).toBeNull();
    expect(modelExtinctionTime('hyperbolic', 1)).toBeNull();
    expect(modelFlow('torus', 100, 2)).toEqual({ scale: 1, volume: 8 });
    // ∂g/∂t = −2 Ric = 4g₀/size² (Ric is scale invariant), checked by a difference quotient of scale².
    const h = 1e-6;
    for (const size of [1, 2]) {
      const sq = (t: number) => modelFlow('hyperbolic', t, size)!.scale ** 2;
      expect((sq(0.3 + h) - sq(0.3 - h)) / (2 * h)).toBeCloseTo(4 / (size * size), 6);
    }
    expect(modelFlow('hyperbolic', 1e6, 1)!.volume).toBeGreaterThan(1e9);
    expect(modelFlow('sphere', -1, 1)).toBeNull();
    expect(modelFlow('torus', 0, 0)).toBeNull();
    expect(modelExtinctionTime('sphere', Number.NaN)).toBeNull();
  });
});

describe('surgery', () => {
  it('cutting a neck and capping it gives two smooth spheres', () => {
    const s = shape(DUMBBELL, 2, 60);
    advance(s, { maxSteps: 1e6, neckRatio: 0.12 });
    const i = thinnestNeck(s)!.index;
    const halves = capOffAt(s, i)!;
    expect(halves).toHaveLength(2);
    for (const h of halves) {
      expect(h.t).toBe(s.t);
      const [a, b] = poleSlopes(h);
      expect(a).toBeCloseTo(1, 1);
      expect(b).toBeCloseTo(-1, 1);
      expect(volume(h)).toBeLessThan(volume(s));
    }
    // The caps add only a sliver: the halves hold about the whole volume.
    expect(Math.abs(volume(halves[0]) + volume(halves[1]) - volume(s)) / volume(s)).toBeLessThan(0.05);
    expect(capOffAt(s, 1)).toBeNull();
    expect(capOffAt(s, 1.5)).toBeNull();
  });

  it('a dumbbell flows, is cut once, and both pieces vanish in finite time', () => {
    const run = startSurgeryRun(shape(DUMBBELL, 2, 60), { lifetime: 0.3 })!;
    let guard = 0;
    while (advanceSurgeryRun(run, 3000) === 'running' && guard++ < 500);
    expect(run.status).toBe('extinct');
    expect(run.surgeries).toHaveLength(1);
    expect(run.extinctions).toHaveLength(2);
    expect(Math.min(...run.extinctions)).toBeGreaterThan(run.surgeries[0]);
    expect(run.t).toBeLessThan(0.3);
    expect(surgeryVolumeAt(run, run.t + 1)).toBe(0);
    expect(surgeryVolumeAt(run, -1)).toBeNull();
    expect(surgeryVolumeAt(run, 0)).toBeCloseTo(run.history[0].volume, 12);
    expect(run.history.every((h) => Number.isFinite(h.volume) && h.volume >= 0)).toBe(true);
  });

  it('refuses bad input', () => {
    expect(startSurgeryRun(roundSphere(1, 1, 40)!)).toBeNull();
    expect(startSurgeryRun(roundSphere(2, 1, 40)!, { cutRatio: 0 })).toBeNull();
    const round = startSurgeryRun(cloneState(roundSphere(2, 1, 40)!), { lifetime: 0.3 })!;
    while (advanceSurgeryRun(round, 5000) === 'running');
    expect(round.status).toBe('extinct');
    expect(round.surgeries).toHaveLength(0);
  });
});
