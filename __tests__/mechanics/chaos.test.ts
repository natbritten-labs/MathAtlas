import { describe, expect, it, vi } from 'vitest';
import { doublePendulumLagrangian, lagrangeEquations } from '@/lib/mechanics/action';
import {
  BURRAU,
  EQUAL_PENDULUM,
  FIGURE_EIGHT,
  FIGURE_EIGHT_PERIOD,
  GASCHEAU_RATIO,
  GREENE_K,
  MU_EARTH_MOON,
  MU_SUN_EARTH,
  MU_SUN_JUPITER,
  PENDULUM_STEP,
  SPEED_UNIT_KM_S,
  advanceThreeBody,
  angleAhead,
  coOrbital,
  configurationSeparation,
  doublePendulumDerivative,
  escaping,
  eulerLine,
  finish,
  flipEnergy,
  flipForbidden,
  flipTime,
  forecastTime,
  gascheau,
  growthFit,
  hierarchy,
  jacobi,
  kick,
  kickedExponent,
  lagrangePoints,
  lagrangeTriangle,
  lyapunovRun,
  momentumSpread,
  newKickedOrbit,
  newSectionOrbit,
  nextCrossing,
  normalModes,
  pendulumEnergy,
  pendulumMomenta,
  pendulumStepper,
  restrictedDerivative,
  restrictedGradient,
  restrictedU,
  reversalRun,
  rk8Stepper,
  sectionLimit,
  sectionState,
  standardMap,
  standardMapJacobian,
  stateSeparation,
  sunEarthL2,
  threeBodyDerivative,
  threeBodyInvariants,
  toCentreOfMass,
  trustRun,
  turn,
  wrapAngle,
} from '@/lib/mechanics/chaos';
import { G_EARTH, integrateAdaptive } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';

vi.setConfig({ testTimeout: 30_000 });

const DEG = Math.PI / 180;
const P = EQUAL_PENDULUM;
const ODD = { m1: 1.3, m2: 0.6, l1: 0.9, l2: 1.2, g: G_EARTH };
type Masses = readonly [number, number, number];

describe('the stepper', () => {
  it('is of order eight', () => {
    const errors = [8, 16].map((n) => {
      const step = rk8Stepper((_, y, out) => {
        out[0] = y[1];
        out[1] = -Math.sin(y[0]);
      }, 2);
      const run = (m: number) => {
        const y = [2, 0.3];
        for (let i = 0; i < m; i++) step(y, 4 / m);
        return y[0];
      };
      return Math.abs(run(n) - run(400));
    });
    expect(Math.log2(errors[0] / errors[1])).toBeGreaterThan(7.3);
  });
});

describe('the double pendulum', () => {
  it('agrees with the equations produced from its Lagrangian', () => {
    const reference = lagrangeEquations(doublePendulumLagrangian(ODD), 2);
    const own = doublePendulumDerivative(ODD);
    const rng = makeRng(4);
    for (let k = 0; k < 20; k++) {
      const y = [0, 1, 2, 3].map((i) => (i < 2 ? 3 : 6) * (2 * rng.uniform() - 1));
      const a = [0, 0, 0, 0];
      const b = [0, 0, 0, 0];
      reference(0, y, a);
      own(0, y, b);
      for (let i = 0; i < 4; i++) expect(b[i]).toBeCloseTo(a[i], 8);
    }
  });

  it('conserves energy to 1e-8 J over 60 s at large amplitude', () => {
    for (const p of [P, ODD]) {
      const step = pendulumStepper(p);
      const y = [120 * DEG, 140 * DEG, 0, 0];
      const e0 = pendulumEnergy(p, y).total;
      let worst = 0;
      for (let i = 0; i < 60 / PENDULUM_STEP; i++) {
        step(y, PENDULUM_STEP);
        worst = Math.max(worst, Math.abs(pendulumEnergy(p, y).total - e0));
      }
      expect(worst).toBeLessThan(1e-8);
    }
  });

  it('swings at its two normal-mode frequencies when the swing is small', () => {
    const [slow, fast] = normalModes(P);
    expect(slow ** 2).toBeCloseTo((2 - Math.SQRT2) * G_EARTH, 10);
    expect(fast ** 2).toBeCloseTo((2 + Math.SQRT2) * G_EARTH, 10);
    for (const [omega, ratio] of [
      [slow, Math.SQRT2],
      [fast, -Math.SQRT2],
    ]) {
      const step = pendulumStepper(P);
      const y = [0.005, 0.005 * ratio, 0, 0];
      // Time ten full periods by the upward zero crossings of θ₁.
      const times: number[] = [];
      for (let t = 0; times.length < 11; t += PENDULUM_STEP) {
        const before = y[0];
        step(y, PENDULUM_STEP);
        if (before < 0 && y[0] >= 0) times.push(t + (PENDULUM_STEP * before) / (before - y[0]));
      }
      const measured = (2 * Math.PI * 10) / (times[10] - times[0]);
      expect(Math.abs(measured / omega - 1)).toBeLessThan(1e-3);
    }
  });

  it('has unequal-arm normal modes that solve the linearised equations', () => {
    const { m1, m2, l1, l2, g } = ODD;
    for (const w of normalModes(ODD)) {
      const w2 = w * w;
      const det = ((m1 + m2) * g * l1 - w2 * (m1 + m2) * l1 * l1) * (m2 * g * l2 - w2 * m2 * l2 * l2) - (w2 * m2 * l1 * l2) ** 2;
      expect(Math.abs(det)).toBeLessThan(1e-9);
    }
  });

  it('keeps two copies together for small swings and parts them for large ones', () => {
    const run = (a: number, b: number) => {
      const step = pendulumStepper(P);
      const x = [a, b, 0, 0];
      const y = [a + 1e-9, b, 0, 0];
      let worst = 0;
      for (let i = 0; i < 30 / PENDULUM_STEP; i++) {
        step(x, PENDULUM_STEP);
        step(y, PENDULUM_STEP);
        worst = Math.max(worst, stateSeparation(P, x, y));
      }
      return worst;
    };
    expect(run(10 * DEG, 10 * DEG)).toBeLessThan(1e-6);
    expect(run(120 * DEG, 120 * DEG)).toBeGreaterThan(1);
  });

  it('has a positive Lyapunov exponent for a large start, zero for a small one, stable under halving the step', () => {
    const big = finish(lyapunovRun(P, [120 * DEG, 120 * DEG, 0, 0], 400))!.lambda;
    const half = finish(lyapunovRun(P, [120 * DEG, 120 * DEG, 0, 0], 400, PENDULUM_STEP / 2))!.lambda;
    const small = finish(lyapunovRun(P, [10 * DEG, 10 * DEG, 0, 0], 400))!.lambda;
    expect(big).toBeGreaterThan(1);
    expect(big).toBeLessThan(2);
    expect(Math.abs(half / big - 1)).toBeLessThan(0.2);
    expect(Math.abs(small)).toBeLessThan(0.03);
  });

  it('has an exponent of √(g/l)-like size at the upside-down fixed point', () => {
    // Near both arms up the linear growth rate is the larger normal-mode frequency with g reversed.
    const [, fast] = normalModes(P);
    const step = pendulumStepper(P);
    const y = [Math.PI + 1e-6, Math.PI - Math.SQRT2 * 1e-6, 0, 0];
    const ts: number[] = [];
    const ds: number[] = [];
    for (let i = 1; i <= 600; i++) {
      step(y, PENDULUM_STEP);
      ts.push(i * PENDULUM_STEP);
      ds.push(stateSeparation(P, y, [Math.PI, Math.PI, 0, 0]));
    }
    expect(Math.abs(growthFit(ts.slice(400), ds.slice(400)).rate / fast - 1)).toBeLessThan(0.02);
  });

  it('comes back when reversed after a short time and fails after a long one', () => {
    const start = [120 * DEG, 120 * DEG, 0, 0];
    const checks = [...reversalRun(P, start, [4, 8, 35])].filter((c) => c !== null);
    expect(checks.map((c) => c.T)).toEqual([4, 8, 35]);
    expect(checks[0].error).toBeLessThan(1e-6);
    expect(checks[1].error).toBeLessThan(1e-6);
    expect(checks[2].error).toBeGreaterThan(0.1);
    expect(finish(reversalRun(P, [10 * DEG, 10 * DEG, 0, 0], [60]))!.error).toBeLessThan(1e-10);
  });

  it('can be trusted for some tens of seconds at most', () => {
    const start = [120 * DEG, 120 * DEG, 0, 0];
    let parted = Infinity;
    for (const c of trustRun(P, start, 60)) {
      if (c.error > 10 * DEG) {
        parted = c.t;
        break;
      }
    }
    expect(parted).toBeGreaterThan(12);
    expect(parted).toBeLessThan(40);
    expect(finish(trustRun(P, [10 * DEG, 10 * DEG, 0, 0], 60))!.error).toBeLessThan(1e-10);
  });

  it('turns precision into forecast time', () => {
    expect(forecastTime(1.5, 1e-6, 1) - forecastTime(1.5, 1e-5, 1)).toBeCloseTo(Math.LN10 / 1.5, 12);
    expect(forecastTime(1.5, 1e-10, 1)).toBeCloseTo(2 * forecastTime(1.5, 1e-5, 1), 12);
    expect(forecastTime(0, 1e-3, 1)).toBe(Infinity);
  });

  it('fits an exponential and wraps angles', () => {
    const ts = Array.from({ length: 40 }, (_, i) => i * 0.1);
    const fit = growthFit(ts, ts.map((t) => 3e-7 * Math.exp(1.7 * t)));
    expect(fit.rate).toBeCloseTo(1.7, 10);
    expect(fit.start).toBeCloseTo(3e-7, 12);
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(wrapAngle(-0.1 - 2 * Math.PI)).toBeCloseTo(-0.1, 12);
    expect(turn(-0.1)).toBeCloseTo(2 * Math.PI - 0.1, 12);
  });
});

describe('the standard map', () => {
  it('preserves area', () => {
    for (const [t, K] of [
      [0.3, 0.5],
      [2, 1],
      [5, 8],
    ]) {
      const [[a, b], [c, d]] = standardMapJacobian(t, K);
      expect(a * d - b * c).toBeCloseTo(1, 12);
      const e = 1e-6;
      const [t1, p1] = standardMap(t + e, 1, K);
      const [t0, p0] = standardMap(t - e, 1, K);
      expect((t1 - t0) / (2 * e)).toBeCloseTo(a, 6);
      expect((p1 - p0) / (2 * e)).toBeCloseTo(c, 6);
    }
  });

  it('keeps the momentum with no kick, confines it for a weak one and spreads it for a strong one', () => {
    const still = newKickedOrbit(1, 2);
    const weak = newKickedOrbit(1, 2);
    const strong = newKickedOrbit(1, 2);
    for (let i = 0; i < 5000; i++) {
      kick(still, 0);
      kick(weak, 0.5);
      kick(strong, 5);
    }
    expect(still.p).toBe(2);
    expect(weak.pMax - weak.pMin).toBeLessThan(1);
    expect(kickedExponent(weak)).toBeLessThan(0.01);
    expect(strong.pMax - strong.pMin).toBeGreaterThan(50);
    expect(kickedExponent(strong)).toBeCloseTo(Math.log(5 / 2), 0);
  });

  it('diffuses at K²/2 per kick within a factor of two, and not at all below the last curve', () => {
    const K = 5;
    const spread = momentumSpread(K, 1000, 300);
    const ratio = spread[300] / 300 / ((K * K) / 2);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(2);
    const confined = momentumSpread(0.9, 1000, 2000);
    expect(Math.sqrt(confined[2000])).toBeLessThan(Math.PI);
  });

  it('lets an orbit cross the whole range of momentum only above Greene’s value', () => {
    const range = (K: number) => {
      const o = newKickedOrbit(0.01, 0.01);
      for (let i = 0; i < 100_000; i++) kick(o, K);
      return o.pMax - o.pMin;
    };
    expect(range(GREENE_K - 0.07)).toBeLessThan(2 * Math.PI);
    expect(range(1.3)).toBeGreaterThan(2 * Math.PI);
  });
});

describe('the double pendulum’s section', () => {
  it('builds states of the right energy on the section, crossing the right way', () => {
    for (const p of [P, ODD]) {
      for (const [E, a, p1] of [
        [5, 0.2, 0.7],
        [20, -1, 2],
        [40, 2, -1.5],
      ]) {
        const y = sectionState(p, E, a, p1);
        if (!y) throw new Error('no state');
        expect(pendulumEnergy(p, y).total).toBeCloseTo(E, 10);
        expect(pendulumMomenta(p, y)[0]).toBeCloseTo(p1, 10);
        expect(y[3]).toBeGreaterThan(0);
        const edge = sectionLimit(p, E, a);
        expect(sectionState(p, E, a, edge * 1.001)).toBeNull();
        expect(sectionState(p, E, a, edge * 0.999)).not.toBeNull();
      }
    }
    expect(sectionLimit(P, 5, 2)).toBeNaN();
  });

  it('keeps the energy from crossing to crossing and lands on θ₂ = 0', () => {
    const step = pendulumStepper(P);
    const o = newSectionOrbit(P, sectionState(P, 30, 0.1, 1)!);
    for (let i = 0; i < 100; i++) expect(nextCrossing(P, step, o)).toBe(true);
    expect(o.points.length).toBe(202);
    expect(Math.abs(pendulumEnergy(P, o.y).total - 30)).toBeLessThan(1e-6);
    for (let i = 0; i < o.points.length; i += 2) expect(Math.abs(o.points[i + 1])).toBeLessThanOrEqual(sectionLimit(P, 30, o.points[i]) + 1e-6);
  });

  it('preserves area', () => {
    const step = pendulumStepper(P);
    const next = (a: number, p1: number) => {
      const o = newSectionOrbit(P, sectionState(P, 20, a, p1)!);
      nextCrossing(P, step, o);
      return [o.points[2], o.points[3]];
    };
    const e = 1e-4;
    const [a1, b1] = next(0.3 + e, 1);
    const [a0, b0] = next(0.3 - e, 1);
    const [c1, d1] = next(0.3, 1 + e);
    const [c0, d0] = next(0.3, 1 - e);
    const det = ((a1 - a0) * (d1 - d0) - (b1 - b0) * (c1 - c0)) / (4 * e * e);
    expect(det).toBeCloseTo(1, 5);
  });
});

describe('the flip map', () => {
  it('is symmetric under reversing both angles', () => {
    const rng = makeRng(9);
    for (let i = 0; i < 30; i++) {
      const a = Math.PI * (2 * rng.uniform() - 1);
      const b = Math.PI * (2 * rng.uniform() - 1);
      expect(flipTime(P, a, b, 10)).toBe(flipTime(P, -a, -b, 10));
    }
  });

  it('has no flip where energy forbids it, which for equal arms is 2 cos θ₁ + cos θ₂ > 1', () => {
    expect(flipEnergy(P)).toBeCloseTo(2 * G_EARTH, 12);
    const rng = makeRng(3);
    let forbidden = 0;
    for (let i = 0; i < 400; i++) {
      const a = Math.PI * (2 * rng.uniform() - 1);
      const b = Math.PI * (2 * rng.uniform() - 1);
      const rule = 2 * Math.cos(a) + Math.cos(b) > 1;
      expect(flipForbidden(P, a, b)).toBe(rule);
      if (!rule) continue;
      forbidden++;
      if (forbidden > 25) continue;
      // Follow it anyway with the accurate stepper: it never flips.
      const step = pendulumStepper(P);
      const y = [a, b, 0, 0];
      for (let k = 0; k < 800; k++) {
        step(y, 1 / 80);
        expect(Math.max(Math.abs(y[0]), Math.abs(y[1]))).toBeLessThan(Math.PI);
      }
    }
    expect(forbidden).toBeGreaterThan(60);
  });

  it('agrees with the accurate stepper for quick flips', () => {
    for (const [a, b] of [
      [2.5, 1],
      [3, 3],
      [-2, 2.6],
    ]) {
      const step = pendulumStepper(P);
      const y = [a, b, 0, 0];
      let t = 0;
      while (Math.max(Math.abs(y[0]), Math.abs(y[1])) <= Math.PI && t < 10) {
        step(y, 1 / 400);
        t += 1 / 400;
      }
      expect(Math.abs(flipTime(P, a, b, 10) - t)).toBeLessThan(0.02);
    }
  });
});

function follow(masses: Masses, y0: readonly number[], T: number, each?: (t: number, y: number[]) => void) {
  const watch = { closest: Infinity };
  const d = threeBodyDerivative(masses, watch);
  let y = y0.slice();
  let h = 0.01;
  const n = Math.ceil(T / 0.5);
  for (let i = 0; i < n; i++) {
    const r = advanceThreeBody(d, (T * i) / n, y, (T * (i + 1)) / n, h);
    y = r.y;
    h = r.h;
    each?.((T * (i + 1)) / n, y);
  }
  return { y, closest: watch.closest };
}

describe('three bodies', () => {
  it('conserves energy, momentum and angular momentum over a long run', () => {
    const masses: Masses = [1, 0.8, 0.3];
    const y0 = toCentreOfMass(masses, [0, 0, 1, 0, 4, 0, 0, 0, 0, 1.3, 0, 1.25]);
    const a = threeBodyInvariants(masses, y0);
    const { y, closest } = follow(masses, y0, 120);
    const b = threeBodyInvariants(masses, y);
    expect(closest).toBeGreaterThan(0.1);
    expect(Math.abs(b.energy / a.energy - 1)).toBeLessThan(1e-6);
    expect(Math.hypot(b.px, b.py)).toBeLessThan(1e-10);
    expect(Math.abs(b.L / a.L - 1)).toBeLessThan(1e-6);
  });

  it('moves to the centre of mass without changing the internal motion', () => {
    const masses: Masses = [2, 1, 3];
    const y = toCentreOfMass(masses, [1, 2, 3, 4, 5, 7, 1, 0, 0, 2, -1, 1]);
    const inv = threeBodyInvariants(masses, y);
    expect(Math.hypot(inv.px, inv.py)).toBeLessThan(1e-12);
    expect(y[2] - y[0]).toBeCloseTo(2, 12);
    expect(2 * y[0] + y[2] + 3 * y[4]).toBeCloseTo(0, 12);
  });

  it('returns the figure-eight to its start after one period, and keeps it after a nudge', () => {
    const masses: Masses = [1, 1, 1];
    expect(configurationSeparation(follow(masses, FIGURE_EIGHT, FIGURE_EIGHT_PERIOD).y, FIGURE_EIGHT)).toBeLessThan(1e-4);
    const nudged = FIGURE_EIGHT.slice();
    nudged[0] += 1e-3;
    let farthest = 0;
    const { closest } = follow(masses, toCentreOfMass(masses, nudged), 10 * FIGURE_EIGHT_PERIOD, (_, y) => {
      for (let i = 0; i < 3; i++) farthest = Math.max(farthest, Math.hypot(y[2 * i], y[2 * i + 1]));
    });
    expect(farthest).toBeLessThan(1.2);
    expect(closest).toBeGreaterThan(0.6);
  });

  const worstSides = (masses: Masses, nudge: number, turns: number) => {
    const { y, omega } = lagrangeTriangle(masses, 2);
    y[0] += nudge;
    let worst = 0;
    follow(masses, toCentreOfMass(masses, y), (turns * 2 * Math.PI) / omega, (_, s) => {
      for (const [i, j] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        worst = Math.max(worst, Math.abs(Math.hypot(s[2 * i] - s[2 * j], s[2 * i + 1] - s[2 * j + 1]) / 2 - 1));
    });
    return worst;
  };

  it('turns Lagrange’s triangle rigidly for unequal masses', () => {
    expect(worstSides([3, 2, 1], 0, 1)).toBeLessThan(1e-7);
    const { y, omega } = lagrangeTriangle([3, 2, 1], 2);
    expect(configurationSeparation(follow([3, 2, 1], y, (2 * Math.PI) / omega).y, y)).toBeLessThan(1e-7);
  });

  it('is unstable for equal masses and stable when one dominates, as Gascheau found', () => {
    expect(gascheau([1, 1, 1])).toBeCloseTo(1 / 3, 12);
    expect(gascheau([GASCHEAU_RATIO, 1, 0])).toBeCloseTo(1 / 27, 12);
    expect(GASCHEAU_RATIO).toBeCloseTo(24.96, 2);
    expect(worstSides([1, 1, 1], 1e-3, 8)).toBeGreaterThan(0.5);
    expect(worstSides([50, 1, 0.1], 1e-3, 30)).toBeLessThan(0.05);
  });

  it('turns Euler’s line rigidly, and loses it after a nudge', () => {
    const equal = eulerLine([1, 1, 1], 1);
    expect(equal.omega ** 2).toBeCloseTo(5 / 4, 10);
    const { y, omega } = eulerLine([3, 1, 2], 1.5);
    expect(configurationSeparation(follow([3, 1, 2], y, (2 * Math.PI) / omega).y, y)).toBeLessThan(1e-6);
    const nudged = equal.y.slice();
    nudged[3] += 1e-4;
    let worst = 0;
    follow([1, 1, 1], toCentreOfMass([1, 1, 1], nudged), (6 * 2 * Math.PI) / equal.omega, (_, s) => {
      worst = Math.max(worst, Math.abs(Math.hypot(s[0] - s[4], s[1] - s[5]) / 2 - 1));
    });
    expect(worst).toBeGreaterThan(0.1);
  });

  it('throws the lightest body out of Burrau’s 3-4-5 problem, leaving a tight pair', () => {
    const d = threeBodyDerivative(BURRAU.masses);
    const e0 = threeBodyInvariants(BURRAU.masses, BURRAU.y).energy;
    expect(e0).toBeCloseTo(-(12 / 5 + 15 / 4 + 20 / 3), 12);
    let y = BURRAU.y.slice();
    let h = 0.01;
    let t = 0;
    while (t < 80 && !escaping(BURRAU.masses, y)) {
      const r = advanceThreeBody(d, t, y, t + 1, h);
      [t, y, h] = [r.t, r.y, r.h];
    }
    const out = escaping(BURRAU.masses, y);
    expect(out?.body).toBe(0);
    expect(out!.pairAxis).toBeLessThan(1);
    expect(Math.abs(threeBodyInvariants(BURRAU.masses, y).energy / e0 - 1)).toBeLessThan(1e-6);
  });

  it('keeps a moon with its planet and a Trojan near L4', () => {
    const masses: Masses = [1, 0.02, 1e-4];
    let far = 0;
    follow(masses, hierarchy(masses, 1, 0.06), 60, (_, y) => {
      far = Math.max(far, Math.hypot(y[4] - y[2], y[5] - y[3]));
    });
    expect(far).toBeLessThan(0.09);
    const sj: Masses = [1, 1 / 1047.35, 0];
    let lo = Infinity;
    let hi = -Infinity;
    follow(sj, coOrbital(sj, 5.2, 75 * DEG), 2 * Math.PI * 300, (_, y) => {
      lo = Math.min(lo, angleAhead(y) / DEG);
      hi = Math.max(hi, angleAhead(y) / DEG);
    });
    expect(lo).toBeGreaterThan(40);
    expect(lo).toBeLessThan(55);
    expect(hi).toBeGreaterThan(74);
    expect(hi).toBeLessThan(90);
  });

  it('doubles the momentum when a mass doubles, and has a familiar unit of speed', () => {
    const y = [0, 0, 1, 0, 0, 2, 0.3, 0.1, 0, 0, 0, 0];
    expect(threeBodyInvariants([2, 1, 1], y).px).toBeCloseTo(2 * threeBodyInvariants([1, 1, 1], y).px, 12);
    expect(SPEED_UNIT_KM_S).toBeCloseTo(29.78, 1);
  });
});

describe('the restricted problem', () => {
  it('conserves the Jacobi constant to 1e-8', () => {
    for (const s of [
      [0.5, 0, 0, 1.2],
      [0.487849, 0.87, 0.02, 0],
      [-0.6, 0.1, 0.1, -0.9],
    ]) {
      const c = jacobi(MU_EARTH_MOON, s);
      const r = integrateAdaptive(restrictedDerivative(MU_EARTH_MOON), 0, s, 30, { tolerance: 1e-11 });
      expect(r.t).toBeCloseTo(30, 9);
      expect(Math.abs(jacobi(MU_EARTH_MOON, r.y) - c)).toBeLessThan(1e-8);
    }
  });

  it('balances at all five Lagrange points', () => {
    for (const mu of [MU_SUN_EARTH, MU_SUN_JUPITER, MU_EARTH_MOON, 0.2, 0.5]) {
      for (const [x, y] of lagrangePoints(mu)) {
        // Judge the pull against how fast it changes near the lighter body.
        expect(Math.hypot(...restrictedGradient(mu, x, y))).toBeLessThan(1e-9);
      }
    }
    const [l1, l2, l3] = lagrangePoints(MU_EARTH_MOON);
    expect(l1[0]).toBeCloseTo(0.83692, 4);
    expect(l2[0]).toBeCloseTo(1.15568, 4);
    expect(l3[0]).toBeCloseTo(-1.00506, 4);
  });

  it('has the gradient of its own effective potential', () => {
    const e = 1e-6;
    const [gx, gy] = restrictedGradient(0.1, 0.4, 0.5);
    expect((restrictedU(0.1, 0.4 + e, 0.5) - restrictedU(0.1, 0.4 - e, 0.5)) / (2 * e)).toBeCloseTo(gx, 7);
    expect((restrictedU(0.1, 0.4, 0.5 + e) - restrictedU(0.1, 0.4, 0.5 - e)) / (2 * e)).toBeCloseTo(gy, 7);
  });

  it('puts the Sun–Earth L2 point 1.50 million km away', () => {
    const { computed, hill } = sunEarthL2();
    expect(Math.abs(computed / 1.5e6 - 1)).toBeLessThan(0.02);
    expect(Math.abs(hill / computed - 1)).toBeLessThan(0.01);
  });
});
