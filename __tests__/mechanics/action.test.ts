import { describe, expect, it, vi } from 'vitest';
import {
  Jet,
  type Lagrangian,
  type PathProblem,
  type WorkedSystem,
  actionGradient,
  actionIndex,
  bowlBelow,
  bowlWire,
  cartSystem,
  circularWire,
  crossingSines,
  crossingTime,
  cycloidPoint,
  cycloidThrough,
  cycloidTime,
  cycloidWire,
  descendAction,
  descentTime,
  doublePendulumLagrangian,
  doubleWellPotential,
  dropThenFlat,
  exactPath,
  freePotential,
  gravityPotential,
  handleBumps,
  hoopCriticalRate,
  hoopEffectivePotential,
  hoopRestAngle,
  hoopSmallFrequency,
  hoopSystem,
  lagrangeCharges,
  lagrangeEquations,
  lagrangianOf,
  layeredPath,
  newBead,
  orbitSystem,
  pathAction,
  pendulumSystem,
  quickenWire,
  quickestCrossing,
  shapedWire,
  slideStep,
  springPendulumSystem,
  springPotential,
  stationaryPath,
  straightTime,
  straightWire,
  systemEnergies,
  tautochroneTime,
  twoToOneStiffness,
  wiggleChange,
  wigglePath,
  wireLengths,
  wirePoint,
  worstMismatch,
} from '@/lib/mechanics/action';
import { G_EARTH, integrateAdaptive, rk4, rk4Step } from '@/lib/mechanics/integrators';
import { findRoot, makeRng } from '@/lib/mechanics/numerics';
import { vec2 } from '@/lib/mechanics/vec';

vi.setConfig({ testTimeout: 30_000 });

const g = G_EARTH;

const problem = (potential: PathProblem['potential'], T: number, n: number, m = 1): PathProblem => ({ m, dt: T / n, potential });

const worst = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let max = 0;
  for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - b[i]));
  return max;
};

/** A random path with pinned ends: the exact one plus a few random wiggles. */
function perturbed(path: number[], seed: number, size: number): number[] {
  const rng = makeRng(seed);
  let out = path;
  for (let humps = 1; humps <= 6; humps++) out = wigglePath(out, humps, (size * rng.gaussian()) / humps);
  return out;
}

describe('the action of a path', () => {
  const n = 200;

  it('matches the integrals for a ball thrown up and caught', () => {
    // ∫½mv² = m g²T³/24, ∫mgx = m g²T³/12 for A = B = 0.
    const T = 2;
    const path = exactPath('gravity', 0, 0, T, 2000, { g });
    const parts = pathAction(path, problem(gravityPotential(1, g), T, 2000));
    expect(parts.kinetic).toBeCloseTo((g * g * T ** 3) / 24, 4);
    expect(parts.potential).toBeCloseTo((g * g * T ** 3) / 12, 4);
    expect(parts.action).toBeCloseTo((-g * g * T ** 3) / 24, 4);
  });

  it('is proportional to the mass under gravity', () => {
    const path = perturbed(exactPath('gravity', 1, 2, 1.5, n, { g }), 4, 1);
    const one = pathAction(path, problem(gravityPotential(1, g), 1.5, n, 1)).action;
    const three = pathAction(path, problem(gravityPotential(3, g), 1.5, n, 3)).action;
    expect(three).toBeCloseTo(3 * one, 9);
  });

  it('is lower for the parabola than for 200 random perturbations of it', () => {
    const p = problem(gravityPotential(1, g), 1.5, n);
    const truth = exactPath('gravity', 0, 2, 1.5, n, { g });
    const best = pathAction(truth, p).action;
    for (let seed = 1; seed <= 200; seed++) {
      expect(pathAction(perturbed(truth, seed, 0.02 * (1 + (seed % 20))), p).action).toBeGreaterThan(best);
    }
  });

  it('is lowest for constant velocity when there is no force', () => {
    const p = problem(freePotential, 2, n);
    const truth = exactPath('free', 1, 5, 2, n);
    const best = pathAction(truth, p).action;
    expect(best).toBeCloseTo(0.5 * 4 * 4 / 2, 10);
    for (let seed = 1; seed <= 50; seed++) expect(pathAction(perturbed(truth, seed, 0.3), p).action).toBeGreaterThan(best);
  });

  it('has a gradient that agrees with differences of the action', () => {
    const p = problem(doubleWellPotential(2, 1), 1.5, 30);
    const path = perturbed(exactPath('free', -1, 1, 1.5, 30), 8, 0.4);
    const gradient = actionGradient(path, p);
    for (const i of [1, 7, 15, 29]) {
      const up = path.slice();
      const down = path.slice();
      up[i] += 1e-5;
      down[i] -= 1e-5;
      expect((pathAction(up, p).action - pathAction(down, p).action) / 2e-5).toBeCloseTo(gradient[i], 6);
    }
    expect(gradient[0]).toBe(0);
    expect(gradient[30]).toBe(0);
  });

  it('has zero gradient at the true path and not at a perturbed one', () => {
    const p = problem(gravityPotential(1, g), 1.5, n);
    const truth = exactPath('gravity', 0, 2, 1.5, n, { g });
    expect(Math.max(...actionGradient(truth, p).map(Math.abs))).toBeLessThan(1e-8);
    expect(Math.max(...actionGradient(wigglePath(truth, 1, 0.1), p).map(Math.abs))).toBeGreaterThan(1e-4);
    expect(worstMismatch(truth, p)).toBeLessThan(1e-7);
    // The mismatch of a wiggle is m times its acceleration, (π/T)² × 0.1.
    expect(worstMismatch(wigglePath(truth, 1, 0.1), p)).toBeCloseTo(0.1 * (Math.PI / 1.5) ** 2, 3);
  });

  it('changes at second order in a wiggle about the true path, first order elsewhere', () => {
    const p = problem(gravityPotential(1, g), 1.5, n);
    const truth = exactPath('gravity', 0, 2, 1.5, n, { g });
    for (const humps of [1, 2, 3]) {
      expect(wiggleChange(truth, p, humps, 0.2) / wiggleChange(truth, p, humps, 0.1)).toBeCloseTo(4, 5);
    }
    const bent = wigglePath(truth, 1, 2);
    expect(wiggleChange(bent, p, 1, 0.002) / wiggleChange(bent, p, 1, 0.001)).toBeCloseTo(2, 2);
  });
});

describe('finding the stationary path', () => {
  const n = 240;

  it('converges from a random path to the analytic solution (free, gravity, spring)', () => {
    const cases = [
      { potential: freePotential, T: 2, truth: exactPath('free', 1, 5, 2, n) },
      { potential: gravityPotential(1, g), T: 1.8, truth: exactPath('gravity', 1, 2, 1.8, n, { g }) },
      { potential: springPotential(4), T: 1, truth: exactPath('spring', 1, 0.5, 1, n, { omega: 2 }) },
      { potential: springPotential(4), T: 2.2, truth: exactPath('spring', 1, 0.5, 2.2, n, { omega: 2 }) },
    ];
    cases.forEach(({ potential, T, truth }, i) => {
      const p = problem(potential, T, n);
      const found = stationaryPath(perturbed(truth, 31 + i, 0.5), p);
      expect(found.converged).toBe(true);
      expect(worst(found.path, truth)).toBeLessThan(1e-4);
      expect(found.index).toBe(T === 2.2 ? 1 : 0);
    });
  });

  it('gets there by plain descent too when the true path is a minimum, never raising the action', () => {
    const p = problem(springPotential(4), 1, n);
    const truth = exactPath('spring', 1, 0.5, 1, n, { omega: 2 });
    let path = perturbed(truth, 9, 0.5);
    for (let i = 0; i < 150; i++) {
      const next = descendAction(path, p, 0.2);
      expect(pathAction(next, p).action).toBeLessThanOrEqual(pathAction(path, p).action + 1e-12);
      path = next;
    }
    expect(worst(path, truth)).toBeLessThan(1e-4);
  });

  it('falls without limit by descent when the true path is a saddle', () => {
    const p = problem(springPotential(4), 2.2, n);
    let path = wigglePath(exactPath('spring', 1, 0.5, 2.2, n, { omega: 2 }), 1, 0.05);
    for (let i = 0; i < 200; i++) path = descendAction(path, p, 0.2);
    expect(Math.max(...path.map(Math.abs))).toBeGreaterThan(10);
  });

  it('is a minimum for a spring up to half a period and a saddle after it', () => {
    const half = Math.PI / 2;
    for (const [T, index] of [
      [0.5 * half, 0],
      [0.98 * half, 0],
      [1.02 * half, 1],
      [1.9 * half, 1],
      [2.1 * half, 2],
    ]) {
      const p = problem(springPotential(4), T, n);
      const truth = exactPath('spring', 1, 0.3, T, n, { omega: 2 });
      expect(actionIndex(truth, p)).toBe(index);
      if (index === 0) {
        for (const humps of [1, 2, 3]) expect(wiggleChange(truth, p, humps, 0.1)).toBeGreaterThan(0);
      } else {
        expect(wiggleChange(truth, p, 1, 0.1)).toBeLessThan(0);
        expect(wiggleChange(truth, p, 3, 0.1)).toBeGreaterThan(0);
      }
    }
  });

  it('crosses a double well along a path that obeys Newton and conserves energy', () => {
    const T = 1.5;
    const p = problem(doubleWellPotential(2, 1), T, n);
    const { path, converged, index } = stationaryPath(exactPath('free', -1, 1, T, n), p);
    expect(converged).toBe(true);
    expect(index).toBe(0);
    expect(worstMismatch(path, p)).toBeLessThan(1e-6);
    // Shoot from the same start with the speed read off the energy at the middle.
    const speed0 = Math.sqrt(((path[121] - path[119]) / (2 * p.dt)) ** 2 + 2 * p.potential.V(path[120]));
    const y = rk4((_, s, out) => {
      out[0] = s[1];
      out[1] = -p.potential.slope(s[0]);
    }, 0, [-1, speed0], T, 2000);
    expect(y[0]).toBeCloseTo(1, 2);
  });

  it('has handle bumps that are 1 at their own handle and 0 at the rest, and can make a parabola', () => {
    const knots = [1, 2, 3, 4, 5].map((k) => k / 6);
    const samples = Array.from({ length: 61 }, (_, i) => i / 60);
    const bumps = handleBumps(knots, samples);
    bumps.forEach((bump, j) => {
      knots.forEach((__, k) => expect(bump[10 * (k + 1)]).toBeCloseTo(j === k ? 1 : 0, 10));
      expect(bump[0]).toBeCloseTo(0, 10);
      expect(bump[60]).toBeCloseTo(0, 10);
    });
    samples.forEach((s, i) => {
      const sum = bumps.reduce((acc, bump, j) => acc + bump[i] * knots[j] * (1 - knots[j]), 0);
      expect(sum).toBeCloseTo(s * (1 - s), 10);
    });
  });
});

describe('automatic differentiation', () => {
  it('gives exact first and second derivatives', () => {
    const x = Jet.variable(0.7, 0, 2);
    const y = Jet.variable(1.3, 1, 2);
    // f = x sin(xy) / √y + cos(x)²
    const f = x.times(x.times(y).sin()).over(y.pow(0.5)).plus(x.cos().squared());
    const F = (a: number, b: number) => (a * Math.sin(a * b)) / Math.sqrt(b) + Math.cos(a) ** 2;
    const h = 1e-4;
    expect(f.value).toBeCloseTo(F(0.7, 1.3), 14);
    expect(f.grad[0]).toBeCloseTo((F(0.7 + h, 1.3) - F(0.7 - h, 1.3)) / (2 * h), 6);
    expect(f.grad[1]).toBeCloseTo((F(0.7, 1.3 + h) - F(0.7, 1.3 - h)) / (2 * h), 6);
    expect(f.hess[0]).toBeCloseTo((F(0.7 + h, 1.3) - 2 * F(0.7, 1.3) + F(0.7 - h, 1.3)) / (h * h), 5);
    expect(f.hess[3]).toBeCloseTo((F(0.7, 1.3 + h) - 2 * F(0.7, 1.3) + F(0.7, 1.3 - h)) / (h * h), 5);
    const mixed = (F(0.7 + h, 1.3 + h) - F(0.7 + h, 1.3 - h) - F(0.7 - h, 1.3 + h) + F(0.7 - h, 1.3 - h)) / (4 * h * h);
    expect(f.hess[1]).toBeCloseTo(mixed, 5);
    expect(f.hess[2]).toBe(f.hess[1]);
    expect(f.minus(f).value).toBe(0);
  });
});

/** Run the engine and the Newtonian check side by side; return the largest gap between positions. */
function compare(system: WorkedSystem, q: number[], v: number[], T: number, steps: number): number {
  const derivative = lagrangeEquations(lagrangianOf(system), system.dof);
  let a = [...q, ...v];
  let b = system.newton.start(q, v);
  const h = T / steps;
  let gap = 0;
  for (let i = 0; i < steps; i++) {
    a = rk4Step(derivative, i * h, a, h);
    b = rk4Step(system.newton.derivative, i * h, b, h);
    const p = system.place(a);
    const r = system.newton.positions(b, (i + 1) * h);
    p.forEach((point, k) => {
      gap = Math.max(gap, Math.hypot(point.x - r[k].x, point.y - r[k].y));
    });
  }
  return gap;
}

describe('the Lagrangian engine', () => {
  it('turns ½mv² − mgx into free fall and the pendulum Lagrangian into −(g/l) sin θ', () => {
    const out = [0, 0];
    const fall: Lagrangian = ([x], [v]) => v.squared().times(1.5).minus(x.times(3 * g));
    lagrangeEquations(fall, 1)(0, [4, 2], out);
    expect(out[0]).toBe(2);
    expect(out[1]).toBeCloseTo(-g, 12);
    const l = 1.7;
    const derivative = lagrangeEquations(lagrangianOf(pendulumSystem({ m: 2, l, g })), 1);
    for (const theta of [-2.5, -0.3, 0, 1, 3]) {
      derivative(0, [theta, 0.8], out);
      expect(out[1]).toBeCloseTo((-g / l) * Math.sin(theta), 11);
    }
  });

  it('handles Lagrangians that mention the time', () => {
    // A driven mass: ẍ = cos 3t. A pendulum whose pivot moves as x = ½ sin t
    // hangs in the horizontal direction with θ̈ = −(g/l) sin θ + ½ sin t cos θ / l.
    const out = [0, 0];
    const driven: Lagrangian = ([x], [v], t) => v.squared().times(0.5).plus(x.times(t.times(3).cos()));
    lagrangeEquations(driven, 1)(0.4, [1, 1], out);
    expect(out[1]).toBeCloseTo(Math.cos(1.2), 12);
    const l = 1.4;
    const pivot: Lagrangian = ([a], [w], t) => {
      const u = t.cos().times(0.5).plus(a.cos().times(w).times(l));
      const z = a.sin().times(w).times(l);
      return u.squared().plus(z.squared()).times(0.5).plus(a.cos().times(g * l));
    };
    lagrangeEquations(pivot, 1)(0.9, [0.6, 1.1], out);
    expect(out[1]).toBeCloseTo((-g * Math.sin(0.6) + 0.5 * Math.sin(0.9) * Math.cos(0.6)) / l, 11);
  });

  it('agrees with a Newtonian simulation to 1e-6 for every system in the gallery', () => {
    expect(compare(pendulumSystem({ m: 1, l: 2, g }), [2.2], [0], 10, 10000)).toBeLessThan(1e-6);
    expect(compare(hoopSystem({ m: 1, R: 1, g, omega: 4 }), [0.3], [0], 8, 10000)).toBeLessThan(1e-6);
    expect(compare(cartSystem({ M: 2, m: 1, l: 1.5, g }), [0, 1.4], [0, 0], 8, 8000)).toBeLessThan(1e-6);
    expect(compare(springPendulumSystem({ m: 1, k: 30, l0: 1, g }), [1.6, 0.4], [0, 0], 8, 8000)).toBeLessThan(1e-6);
    expect(compare(orbitSystem({ gm: 4 * Math.PI ** 2, m: 1 }), [1, 0], [0, 5.2], 2, 8000)).toBeLessThan(1e-6);
  });

  it('conserves r²θ̇ to 1e-8 for a planet in polar coordinates', () => {
    const system = orbitSystem({ gm: 4 * Math.PI ** 2, m: 1 });
    const derivative = lagrangeEquations(lagrangianOf(system), 2);
    let y = [1, 0, 0, 5.2];
    const { momenta, energy } = lagrangeCharges(lagrangianOf(system), 2, y);
    expect(momenta[1]).toBeCloseTo(5.2, 12);
    for (let i = 0; i < 3; i++) {
      y = integrateAdaptive(derivative, 0, y, 1, { tolerance: 1e-12 }).y;
      expect(Math.abs(y[0] * y[0] * y[3] - 5.2)).toBeLessThan(1e-8);
      expect(Math.abs(lagrangeCharges(lagrangianOf(system), 2, y).energy - energy)).toBeLessThan(1e-7);
    }
  });

  it('keeps the total horizontal momentum of cart and pendulum to 1e-9 and the energy to 1e-7', () => {
    const p = { M: 2, m: 1, l: 1.5, g };
    const system = cartSystem(p);
    const L = lagrangianOf(system);
    const derivative = lagrangeEquations(L, 2);
    let y = [0, 1.2, 0, 0];
    const first = lagrangeCharges(L, 2, y);
    const centre = (s: number[]) => (p.M * s[0] + p.m * (s[0] + p.l * Math.sin(s[1]))) / (p.M + p.m);
    const start = centre(y);
    for (let i = 0; i < 10000; i++) {
      y = rk4Step(derivative, 0, y, 1e-3);
      if (i % 500) continue;
      const now = lagrangeCharges(L, 2, y);
      const byHand = p.M * y[2] + p.m * (y[2] + p.l * y[3] * Math.cos(y[1]));
      expect(Math.abs(now.momenta[0])).toBeLessThan(1e-9);
      expect(now.momenta[0]).toBeCloseTo(byHand, 12);
      expect(Math.abs(now.energy - first.energy)).toBeLessThan(1e-7);
      expect(Math.abs(centre(y) - start)).toBeLessThan(1e-9);
    }
    const e = systemEnergies(system, y);
    expect(e.kinetic + e.potential).toBeCloseTo(first.energy, 7);
  });

  it('conserves the energy function but not T + V for the motor-driven hoop', () => {
    const hoop = { m: 1, R: 1, g, omega: 4.5 };
    const system = hoopSystem(hoop);
    const L = lagrangianOf(system);
    const derivative = lagrangeEquations(L, 1);
    let y = [0.3, 0];
    const h0 = lagrangeCharges(L, 1, y).energy;
    expect(h0).toBeCloseTo(hoopEffectivePotential(hoop, 0.3), 12);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 4000; i++) {
      y = rk4Step(derivative, 0, y, 1e-3);
      const e = systemEnergies(system, y);
      lo = Math.min(lo, e.kinetic + e.potential);
      hi = Math.max(hi, e.kinetic + e.potential);
    }
    expect(Math.abs(lagrangeCharges(L, 1, y).energy - h0)).toBeLessThan(1e-8);
    expect(hi - lo).toBeGreaterThan(5);
  });

  it('conserves energy for the double pendulum and matches its textbook equations', () => {
    const p = { m1: 1.2, m2: 0.8, l1: 1, l2: 0.7, g };
    const L = doublePendulumLagrangian(p);
    const derivative = lagrangeEquations(L, 2);
    const out = [0, 0, 0, 0];
    const [a, b, u, w] = [0.9, -0.4, 1.1, 2.3];
    derivative(0, [a, b, u, w], out);
    // m₂-weighted second equation: l₁ü cos(a−b) + l₂ẅ − l₁u² sin(a−b) + g sin b = 0.
    expect(p.l1 * out[2] * Math.cos(a - b) + p.l2 * out[3] - p.l1 * u * u * Math.sin(a - b) + g * Math.sin(b)).toBeCloseTo(0, 10);
    expect(
      (p.m1 + p.m2) * p.l1 * out[2] +
        p.m2 * p.l2 * out[3] * Math.cos(a - b) +
        p.m2 * p.l2 * w * w * Math.sin(a - b) +
        (p.m1 + p.m2) * g * Math.sin(a),
    ).toBeCloseTo(0, 10);
    let y = [2, 1, 0, 0];
    const e0 = lagrangeCharges(L, 2, y).energy;
    for (let i = 0; i < 5000; i++) y = rk4Step(derivative, 0, y, 1e-3);
    expect(Math.abs(lagrangeCharges(L, 2, y).energy - e0)).toBeLessThan(1e-6);
  });

  it('finds forces along the rod or hoop that keep the length fixed', () => {
    const swing = pendulumSystem({ m: 2, l: 1.5, g });
    const bottom = swing.newton.start([0], [2]);
    // Tension at the bottom: m(g + lω²).
    expect(swing.newton.hiddenForce(bottom, 0).y).toBeCloseTo(2 * (g + 1.5 * 4), 10);
    const hoop = hoopSystem({ m: 1, R: 1, g, omega: 5 });
    const rest = hoopRestAngle({ m: 1, R: 1, g, omega: 5 });
    const push = hoop.newton.hiddenForce(hoop.newton.start([rest], [0]), 0);
    // At rest in the turning frame: the vertical part carries the weight, the rest turns the bead.
    expect(push.y).toBeCloseTo(g, 10);
    expect(push.x).toBeCloseTo(-25 * Math.sin(rest), 10);
    const planet = orbitSystem({ gm: 10, m: 2 });
    expect(planet.newton.hiddenForce(planet.newton.start([2, 0], [0, 1]), 0).x).toBeCloseTo(-5, 12);
    const spring = springPendulumSystem({ m: 1, k: 30, l0: 1, g });
    expect(spring.newton.hiddenForce(spring.newton.start([1.5, 0], [0, 0]), 0).y).toBeCloseTo(15, 12);
    const cart = cartSystem({ M: 1e9, m: 1, l: 1, g });
    expect(cart.newton.hiddenForce(cart.newton.start([0, 0], [0, 0]), 0).y).toBeCloseTo(g, 9);
  });
});

describe('the bead on a spinning hoop', () => {
  const hoop = (omega: number) => ({ m: 1, R: 0.8, g, omega });
  const critical = hoopCriticalRate(hoop(0));

  it('rests at the bottom below the critical rate and at arccos(g/Rω²) above it', () => {
    expect(critical).toBeCloseTo(Math.sqrt(g / 0.8), 12);
    expect(hoopRestAngle(hoop(0.9 * critical))).toBe(0);
    for (const factor of [1.05, 1.3, 2]) {
      const p = hoop(factor * critical);
      const rest = hoopRestAngle(p);
      expect(Math.cos(rest)).toBeCloseTo(1 / (factor * factor), 12);
      const out = [0, 0];
      lagrangeEquations(lagrangianOf(hoopSystem(p)), 1)(0, [rest, 0], out);
      expect(Math.abs(out[1])).toBeLessThan(1e-11);
      // A minimum of the effective potential.
      expect(hoopEffectivePotential(p, rest)).toBeLessThan(hoopEffectivePotential(p, rest + 0.05));
      expect(hoopEffectivePotential(p, rest)).toBeLessThan(hoopEffectivePotential(p, rest - 0.05));
    }
  });

  it('oscillates about rest at the analytic frequency on both sides', () => {
    for (const factor of [0, 0.5, 0.9, 1.2, 1.8]) {
      const p = hoop(factor * critical);
      const rest = hoopRestAngle(p);
      const derivative = lagrangeEquations(lagrangianOf(hoopSystem(p)), 1);
      let y = [rest + 1e-4, 0];
      const h = 1e-3;
      const crossings: number[] = [];
      for (let i = 0; crossings.length < 3 && i < 60000; i++) {
        const next = rk4Step(derivative, 0, y, h);
        if ((y[0] - rest) * (next[0] - rest) < 0) crossings.push((i + (y[0] - rest) / (y[0] - next[0])) * h);
        y = next;
      }
      const measured = (2 * Math.PI) / (crossings[2] - crossings[0]);
      expect(Math.abs(measured / hoopSmallFrequency(p) - 1)).toBeLessThan(1e-3);
    }
  });
});

describe('the spring pendulum', () => {
  it('trades bouncing for swinging at the two-to-one stiffness', () => {
    const p = { m: 1, l0: 1, g };
    const k = twoToOneStiffness(p);
    const l = p.l0 + (p.m * g) / k;
    expect(Math.sqrt(k / p.m) / Math.sqrt(g / l)).toBeCloseTo(2, 12);
    const swingOf = (stiffness: number) => {
      const derivative = lagrangeEquations(lagrangianOf(springPendulumSystem({ ...p, k: stiffness })), 2);
      let y = [p.l0 + (p.m * g) / stiffness + 0.25, 0.02, 0, 0];
      let largest = 0;
      for (let i = 0; i < 20000; i++) {
        y = rk4Step(derivative, 0, y, 2e-3);
        largest = Math.max(largest, Math.abs(y[1]));
      }
      return largest;
    };
    expect(swingOf(k)).toBeGreaterThan(0.3);
    expect(swingOf(2.2 * k)).toBeLessThan(0.1);
  });
});

describe('sliding down a wire', () => {
  const ends = [vec2(5, 1), vec2(3, 2), vec2(2, 2), vec2(4, 0.6)];

  /** Follow a bead down a wire step by step, and time it. */
  function simulate(wire: ReturnType<typeof straightWire>): number {
    const lengths = wireLengths(wire);
    const bead = newBead();
    for (let i = 0; Number.isNaN(bead.arrived) && i < 200000; i++) slideStep(wire, lengths, bead, g, 1 / 8000);
    return bead.arrived;
  }

  it('matches the formula on a straight slope', () => {
    for (const end of ends) {
      expect(descentTime(straightWire(end), g)).toBeCloseTo(straightTime(end, g), 12);
      // Free fall: t = √(2h/g).
      expect(descentTime(straightWire(vec2(0, 2)), g)).toBeCloseTo(Math.sqrt(4 / g), 12);
    }
  });

  it('times the cycloid at θ_end √(r/g)', () => {
    for (const end of ends) {
      const c = cycloidThrough(end);
      const last = cycloidPoint(c, c.turn);
      expect(last.x).toBeCloseTo(end.x, 9);
      expect(last.y).toBeCloseTo(end.y, 9);
      expect(Math.abs(descentTime(cycloidWire(c, 20000), g) - cycloidTime(c, g))).toBeLessThan(1e-7);
    }
  });

  it('is quicker on the cycloid than on the line, the arc, the drop and 100 random smooth curves', () => {
    for (const end of ends) {
      const best = cycloidTime(cycloidThrough(end), g);
      const arc = descentTime(circularWire(end), g);
      expect(best).toBeLessThan(arc);
      expect(arc).toBeLessThan(straightTime(end, g));
      expect(best).toBeLessThan(descentTime(dropThenFlat(end), g));
      const rng = makeRng(17);
      const c = cycloidThrough(end);
      for (let trial = 0; trial < 100; trial++) {
        const size = 0.02 + 0.3 * rng.uniform();
        const k = [1, 2, 3, 4].map((humps) => (size * rng.gaussian()) / humps);
        // A smooth wiggle of the cycloid, or of the straight line on odd trials.
        const n = 400;
        const w = Array.from({ length: n + 1 }, (_, i) => {
          const u = i / n;
          const base =
            trial % 2
              ? end.y * u ** 3
              : cycloidPoint(c, findRoot((t) => c.r * (t - Math.sin(t)) - end.x * u ** 3, 0, 2 * Math.PI, 1e-12)).y;
          const wiggle = k.reduce((s, a, j) => s + a * Math.sin((j + 1) * Math.PI * u), 0);
          return Math.max(i === 0 ? 0 : 1e-3, Math.sqrt(base) * (1 + wiggle));
        });
        expect(descentTime(shapedWire(end, w), g)).toBeGreaterThan(best);
      }
    }
  });

  it('dips below the finish exactly when it is more than π/2 times as far across as down', () => {
    expect(cycloidThrough(vec2(1.5, 1)).turn).toBeLessThan(Math.PI);
    expect(cycloidThrough(vec2(Math.PI / 2, 1)).turn).toBeCloseTo(Math.PI, 8);
    expect(cycloidThrough(vec2(1.65, 1)).turn).toBeGreaterThan(Math.PI);
  });

  it('starts the circular arc at the start and lands it level at the end', () => {
    const wire = circularWire(vec2(5, 1));
    const R = 13;
    expect(wire[0]).toEqual(vec2(0, 0));
    for (const p of wire) expect(Math.hypot(p.x - 5, p.y - (1 - R))).toBeCloseTo(R, 10);
    expect(wire[400].x).toBeCloseTo(5, 12);
    expect(wire[400].y).toBeCloseTo(1, 12);
  });

  it('never arrives if the wire climbs above the start', () => {
    expect(descentTime([vec2(0, 0), vec2(1, 1), vec2(2, -0.1), vec2(3, 1)], g)).toBe(Infinity);
    expect(descentTime([vec2(0, 0), vec2(1, 0), vec2(2, 1)], g)).toBe(Infinity);
  });

  it('agrees with a bead followed step by step', () => {
    const end = vec2(5, 1);
    const c = cycloidThrough(end);
    expect(Math.abs(simulate(straightWire(end)) - straightTime(end, g))).toBeLessThan(1e-4);
    expect(Math.abs(simulate(circularWire(end)) - descentTime(circularWire(end), g))).toBeLessThan(5e-4);
    expect(Math.abs(simulate(dropThenFlat(end)) - descentTime(dropThenFlat(end), g))).toBeLessThan(5e-4);
    expect(Math.abs(simulate(cycloidWire(c)) - cycloidTime(c, g))).toBeLessThan(1e-3);
  });

  it('improves any curve step by step to the cycloid, never making it slower', () => {
    for (const end of ends) {
      const n = 90;
      let w = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n;
        return i === n ? Math.sqrt(end.y) : u * Math.sqrt(end.y) * (1 + 0.5 * Math.sin(3 * Math.PI * u));
      });
      let last = descentTime(shapedWire(end, w), g);
      for (let i = 0; i < 60; i++) {
        w = quickenWire(end, w, g, 0.3);
        const now = descentTime(shapedWire(end, w), g);
        expect(now).toBeLessThanOrEqual(last + 1e-12);
        last = now;
      }
      const best = cycloidTime(cycloidThrough(end), g);
      expect(last / best - 1).toBeGreaterThan(-1e-12);
      expect(last / best - 1).toBeLessThan(5e-4);
      // Its shape is the cycloid too.
      const c = cycloidThrough(end);
      const wire = shapedWire(end, w);
      const lengths = wireLengths(cycloidWire(c, 2000));
      const middle = wire[60];
      const theta = findRoot((t) => cycloidPoint(c, t).x - middle.x, 0, 2 * Math.PI, 1e-12);
      expect(Math.abs(cycloidPoint(c, theta).y - middle.y)).toBeLessThan(0.02);
      expect(wirePoint(cycloidWire(c, 2000), lengths, lengths[2000]).x).toBeCloseTo(end.x, 9);
    }
  });
});

describe('the tautochrone', () => {
  it('takes π√(r/g) from five different heights, and a circle does not', () => {
    const r = 0.8;
    const bowl = bowlWire('cycloid', r, 40000);
    const circle = bowlWire('circle', r, 40000);
    const times = [0.2, 0.5, 0.9, 1.2, 1.59].map((height) => descentTime(bowlBelow(bowl, height), g));
    for (const t of times) expect(Math.abs(t - tautochroneTime(r, g))).toBeLessThan(1e-4);
    const round = [0.02, 1.59].map((height) => descentTime(bowlBelow(circle, height), g));
    expect(round[0]).toBeCloseTo(tautochroneTime(r, g), 2);
    expect(round[1]).toBeGreaterThan(round[0] + 0.05);
  });

  it('keeps time when followed step by step', () => {
    const r = 0.8;
    for (const height of [0.3, 0.8, 1.5]) {
      const wire = bowlBelow(bowlWire('cycloid', r), height);
      const lengths = wireLengths(wire);
      const bead = newBead();
      while (Number.isNaN(bead.arrived) && bead.t < 5) slideStep(wire, lengths, bead, g, 1 / 4000);
      expect(Math.abs(bead.arrived - tautochroneTime(r, g))).toBeLessThan(1e-3);
    }
  });
});

describe("Fermat's principle", () => {
  it("makes the quickest crossing satisfy Snell's law to 1e-8", () => {
    for (const c of [
      { a: 20, b: 15, d: 50, v1: 7, v2: 1.5 },
      { a: 5, b: 30, d: 20, v1: 2, v2: 5 },
      { a: 10, b: 10, d: 30, v1: 3, v2: 3 },
    ]) {
      const x = quickestCrossing(c);
      const [s1, s2] = crossingSines(c, x);
      expect(Math.abs(s1 / s2 - c.v1 / c.v2)).toBeLessThan(1e-8);
      for (const dx of [-1, -0.1, 0.1, 1]) expect(crossingTime(c, x + dx)).toBeGreaterThan(crossingTime(c, x));
    }
    // Equal speeds: a straight line.
    expect(quickestCrossing({ a: 10, b: 10, d: 30, v1: 3, v2: 3 })).toBeCloseTo(15, 9);
  });

  it('bends light through thin layers along the cycloid', () => {
    const r = 1;
    const depth = 1.8;
    const theta = Math.acos(1 - depth / r);
    const exact = cycloidPoint({ r, turn: theta }, theta).x;
    const error = (n: number) => {
      const path = layeredPath(r, depth, n);
      return Math.abs(path[n].x - exact);
    };
    expect(error(10)).toBeLessThan(0.1);
    expect(error(400)).toBeLessThan(2e-3);
    expect(error(400)).toBeLessThan(error(40));
  });
});
