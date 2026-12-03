import { describe, expect, it, vi } from 'vitest';
import {
  type Method,
  FORCE_EVALUATIONS,
  METHODS,
  advance,
  advanceBlob,
  advanceMeasuring,
  ballSystem,
  blobOutline,
  blobReturnError,
  catMap,
  catMapPeriod,
  cellsTouched,
  doubleWellSystem,
  fixedPointType,
  fixedPoints,
  flow,
  gradient,
  hamiltonEquations,
  hamiltonianOf,
  hillSystem,
  levelCurves,
  makeBlob,
  mismatch,
  newLapTimer,
  orbitPeriod,
  pendulumPeriodAtEnergy,
  pendulumSystem,
  perihelionTurn,
  place,
  planeJacobian,
  planetOrbit,
  planetProblem,
  polygonArea,
  polygonLength,
  problemEnergy,
  problemOf,
  refineBlob,
  separatrixEnergy,
  shadowEnergy,
  springSystem,
  stepState,
  stepVolumeRatio,
  tickLapTimer,
} from '@/lib/mechanics/hamiltonian';
import { G_EARTH, eulerStep, rk4, rk4Step, secondOrder, symplecticEulerStep, verletStep } from '@/lib/mechanics/integrators';
import { harmonicState, pendulumPeriod } from '@/lib/mechanics/oscillators';

vi.setConfig({ testTimeout: 30_000 });

const M = 1;
const L = 2;
const pendulum = pendulumSystem(M, L);
const omega0 = Math.sqrt(G_EARTH / L);
const unitP = pendulum.inertia * omega0;
const H = hamiltonianOf(pendulum);

describe('Hamilton’s equations', () => {
  it('differencing H gives the exact gradient', () => {
    const [hq, hp] = gradient(H, 0.7, 3);
    expect(hq).toBeCloseTo(M * G_EARTH * L * Math.sin(0.7), 9);
    expect(hp).toBeCloseTo(3 / (M * L * L), 9);
  });

  it('reproduce the oscillator’s exact motion', () => {
    const spring = springSystem(4, 1.5);
    const end = rk4(hamiltonEquations(hamiltonianOf(spring)), 0, [0.8, 1.2], 5, 4000);
    const exact = harmonicState(0.8, 1.2 / 1.5, Math.sqrt(4 / 1.5), 5);
    expect(Math.abs(end[0] - exact.x)).toBeLessThan(1e-8);
    expect(Math.abs(end[1] - 1.5 * exact.v)).toBeLessThan(1e-8);
  });

  it('reproduce Newton’s pendulum', () => {
    const newton = secondOrder((q, _v, _t, out) => {
      out[0] = -(G_EARTH / L) * Math.sin(q[0]);
    }, 1);
    const a = rk4(hamiltonEquations(H), 0, [2, 1], 6, 6000);
    const b = rk4(newton, 0, [2, 1 / pendulum.inertia], 6, 6000);
    expect(Math.abs(a[0] - b[0])).toBeLessThan(1e-8);
    expect(Math.abs(a[1] - pendulum.inertia * b[1])).toBeLessThan(1e-8);
  });

  it('keep H constant along the flow', () => {
    const f = hamiltonEquations(H);
    let y = [1.5, 4];
    const e0 = H(y[0], y[1]);
    for (let i = 0; i < 20000; i++) {
      y = rk4Step(f, 0, y, 5e-4);
      if (i % 500 === 0) expect(Math.abs(H(y[0], y[1]) - e0)).toBeLessThan(1e-9);
    }
  });

  it('flow at right angles to the gradient, at a speed equal to its length', () => {
    const out = [0, 0];
    hamiltonEquations(H)(0, [1.1, -2], out);
    const [hq, hp] = gradient(H, 1.1, -2);
    expect(Math.abs(out[0] * hq + out[1] * hp)).toBeLessThan(1e-9);
    expect(Math.hypot(...out)).toBeCloseTo(Math.hypot(hq, hp), 10);
  });
});

describe('one-dimensional systems', () => {
  const systems = {
    spring: springSystem(4, 1),
    pendulum,
    well: doubleWellSystem(2, 1, 1),
    hill: hillSystem(10, 1, 1),
  };

  it('force and curvature are the derivatives of the potential', () => {
    for (const s of Object.values(systems)) {
      for (const q of [-1.3, -0.4, 0.2, 0.9, 2.1]) {
        const d = 1e-4;
        expect((s.potential(q - d) - s.potential(q + d)) / (2 * d)).toBeCloseTo(s.force(q), 5);
        expect((s.force(q - d) - s.force(q + d)) / (2 * d)).toBeCloseTo(s.curvature(q), 5);
      }
    }
  });

  it('leapfrog and Runge–Kutta steps are the module’s own', () => {
    const s = { q: 1, p: 2 };
    stepState(pendulum, s, 0.05);
    const q = [1];
    const v = [2 / pendulum.inertia];
    verletStep((x, out) => {
      out[0] = -(G_EARTH / L) * Math.sin(x[0]);
    }, q, v, 0.05);
    expect(s.q).toBeCloseTo(q[0], 13);
    expect(s.p).toBeCloseTo(pendulum.inertia * v[0], 13);
    const d = { q: 1, p: 2 };
    stepState(pendulum, d, 0.05, 0.3);
    const y = rk4Step(hamiltonEquations(H, 0.3), 0, [1, 2], 0.05);
    expect(d.q).toBeCloseTo(y[0], 10);
    expect(d.p).toBeCloseTo(y[1], 10);
  });

  it('fixed points: the pendulum has a centre at the bottom and a saddle at the top', () => {
    expect(fixedPointType(H, 0).type).toBe('centre');
    expect(fixedPointType(H, Math.PI).type).toBe('saddle');
    const bottom = fixedPointType(H, 0).eigenvalues[0];
    expect(bottom.im).toBeCloseTo(omega0, 6);
    expect(Math.abs(bottom.re)).toBeLessThan(1e-7);
    const top = fixedPointType(H, Math.PI).eigenvalues;
    expect(top[0].re).toBeCloseTo(omega0, 6);
    expect(top[1].re).toBeCloseTo(-omega0, 6);
    expect(fixedPointType(H, 0, 0, 0.4).type).toBe('spiral');
    expect(fixedPointType(H, 0, 0, 6).type).toBe('node');
    expect(fixedPointType(H, Math.PI, 0, 0.4).type).toBe('saddle');
  });

  it('finds every fixed point and the separatrix energy', () => {
    expect(fixedPoints(pendulum, -3.5, 3.5).map((q) => Number(q.toFixed(9)))).toEqual([
      -Number(Math.PI.toFixed(9)),
      0,
      Number(Math.PI.toFixed(9)),
    ]);
    expect(fixedPoints(systems.well, -2, 2)).toHaveLength(3);
    expect(fixedPoints(systems.hill, -3, 3)).toEqual([0]);
    expect(separatrixEnergy(pendulum, -3.5, 3.5)).toBeCloseTo(2 * M * G_EARTH * L, 9);
    expect(separatrixEnergy(systems.well, -2, 2)).toBeCloseTo(2, 9);
    expect(separatrixEnergy(systems.spring, -2, 2)).toBeNaN();
  });

  it('a pendulum exactly upside down stays; a hair off it leaves', () => {
    const [q, p] = flow(pendulum, Math.PI, 0, 1 / 960, 960 * 60);
    expect(Math.abs(q - Math.PI)).toBeLessThan(1e-6);
    expect(Math.abs(p)).toBeLessThan(1e-6);
    const [q2] = flow(pendulum, Math.PI - 0.002, 0, 1 / 960, 960 * 4);
    expect(Math.abs(q2)).toBeLessThan(2);
  });

  it('angles are brought back into one turn', () => {
    expect(place(pendulum, 7)).toBeCloseTo(7 - 2 * Math.PI, 12);
    expect(place(pendulum, -Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(place(systems.spring, 7)).toBe(7);
  });

  it('a bouncing ball keeps its energy exactly and its period is 2p/mg', () => {
    const ball = ballSystem(2);
    const s = { q: 3, p: 1 };
    const e = hamiltonianOf(ball)(s.q, s.p);
    const timer = newLapTimer();
    let lap = NaN;
    for (let i = 0; i < 20000; i++) {
      stepState(ball, s, 0.001);
      if (tickLapTimer(timer, ball, i * 0.001, s)) lap = timer.lap;
      expect(s.q).toBeGreaterThanOrEqual(0);
    }
    expect(Math.abs(hamiltonianOf(ball)(s.q, s.p) / e - 1)).toBeLessThan(1e-9);
    const exact = (2 * Math.sqrt(2 * 2 * e)) / (2 * G_EARTH);
    expect(lap).toBeCloseTo(exact, 6);
    expect(orbitPeriod(ball, 3, 1, 10)).toBeCloseTo(exact, 4);
  });

  it('with drag a bouncing ball settles on the floor', () => {
    const ball = ballSystem(1);
    const s = { q: 2, p: 0 };
    for (let i = 0; i < 60000; i++) stepState(ball, s, 0.002, 1);
    expect(s.q).toBeLessThan(1e-3);
    expect(Number.isFinite(s.p)).toBe(true);
  });

  it('level curves lie on the level, and join into one closed loop', () => {
    const [curves] = levelCurves(H, [-3, 3], [-15, 15], 200, 200, [20]);
    expect(curves).toHaveLength(1);
    const [c] = curves;
    expect(c.length).toBeGreaterThan(400);
    for (let i = 0; i < c.length; i += 2) expect(Math.abs(H(c[i], c[i + 1]) - 20)).toBeLessThan(0.05);
    expect(c[0]).toBeCloseTo(c[c.length - 2], 6);
    expect(c[1]).toBeCloseTo(c[c.length - 1], 6);
    // Above the separatrix: two open waves.
    expect(levelCurves(H, [-3, 3], [-27, 27], 200, 200, [60])[0]).toHaveLength(2);
  });
});

describe('periods', () => {
  it('a spring’s period ignores the amplitude', () => {
    const spring = springSystem(4, 1);
    for (const q of [0.3, 1, 1.9]) expect(orbitPeriod(spring, q, 0)).toBeCloseTo(Math.PI, 8);
  });

  it('the pendulum’s matches the elliptic integral, below and above the separatrix', () => {
    for (const theta0 of [1, 2.8]) {
      const E = pendulum.potential(theta0);
      expect(pendulumPeriodAtEnergy(M, L, G_EARTH, E)).toBeCloseTo(pendulumPeriod(L, G_EARTH, theta0), 10);
      expect(orbitPeriod(pendulum, theta0, 0)).toBeCloseTo(pendulumPeriod(L, G_EARTH, theta0), 6);
    }
    const E = 1.3 * 2 * M * G_EARTH * L;
    const p = Math.sqrt(2 * pendulum.inertia * E);
    expect(orbitPeriod(pendulum, 0, p)).toBeCloseTo(pendulumPeriodAtEnergy(M, L, G_EARTH, E), 8);
  });

  it('grows without limit towards the separatrix from both sides', () => {
    const top = 2 * M * G_EARTH * L;
    for (const side of [-1, 1]) {
      let last = 0;
      for (let k = 1; k <= 12; k++) {
        const T = pendulumPeriodAtEnergy(M, L, G_EARTH, top * (1 + side * 10 ** -k));
        expect(T).toBeGreaterThan(last);
        last = T;
      }
      expect(last).toBeGreaterThan(10);
    }
    expect(pendulumPeriodAtEnergy(M, L, G_EARTH, top)).toBe(Infinity);
  });

  it('the stopwatch agrees for a swing and for going over the top', () => {
    const run = (q: number, p: number) => {
      const s = { q, p };
      const timer = newLapTimer();
      const h = 1 / 960;
      for (let i = 1; i < 40000; i++) {
        stepState(pendulum, s, h);
        tickLapTimer(timer, pendulum, i * h, s, Math.cos(s.q) < Math.cos((150 * Math.PI) / 180));
      }
      return timer;
    };
    const swing = run(2.9, 0);
    expect(swing.lap).toBeCloseTo(pendulumPeriod(L, G_EARTH, 2.9), 4);
    expect(swing.lapInside).toBeGreaterThan(0.2 * swing.lap);
    const over = run(0, 20);
    expect(over.lap).toBeCloseTo(pendulumPeriodAtEnergy(M, L, G_EARTH, H(0, 20)), 4);
    expect(run(0.3, 0).lapInside).toBe(0);
  });

  it('a particle that clears the hill never comes back', () => {
    const hill = hillSystem(10, 1, 1);
    expect(orbitPeriod(hill, -3, 5, 8)).toBe(Infinity);
    expect(orbitPeriod(doubleWellSystem(2, 1, 1), 1.2, 0)).toBeGreaterThan(0);
  });
});

describe('Liouville’s theorem', () => {
  const h = 1 / 240;
  it('a heavily sheared blob keeps its area', () => {
    const blob = makeBlob(blobOutline('disc', 1.3, 0, 0.45, 0.45 * unitP));
    const length0 = polygonLength(blob.q, blob.p, 1, unitP);
    for (let i = 0; i < 30; i++) {
      advanceBlob(blob, pendulum, h, 240);
      for (let k = 0; k < 8; k++) if (!refineBlob(blob, pendulum, h, 1, unitP, 0.04).more) break;
    }
    expect(polygonLength(blob.q, blob.p, 1, unitP) / length0).toBeGreaterThan(5);
    expect(Math.abs(polygonArea(blob.q, blob.p) / blob.area0 - 1)).toBeLessThan(1e-4);
  });

  it('a blob torn by the separatrix keeps its area', () => {
    const blob = makeBlob(blobOutline('square', 0, 2 * unitP, 0.3, 0.3 * unitP));
    for (let i = 0; i < 28; i++) {
      advanceBlob(blob, pendulum, h, 60);
      for (let k = 0; k < 30; k++) if (!refineBlob(blob, pendulum, h, 1, unitP, 0.04).more) break;
    }
    expect(Math.abs(polygonArea(blob.q, blob.p) / blob.area0 - 1)).toBeLessThan(1e-3);
  });

  it('the oscillator turns a blob rigidly', () => {
    const spring = springSystem(4, 1);
    const unit = 2; // mω
    const start = blobOutline('square', 1, 0, 0.4, 0.4 * unit, 80);
    const blob = makeBlob(start);
    advanceBlob(blob, spring, 1 / 4000, 4700);
    expect(Math.abs(blob.q[0] - blob.q0[0])).toBeGreaterThan(0.1);
    for (let i = 0; i < blob.q.length; i++) {
      for (const j of [0, 17, 40]) {
        const before = Math.hypot(blob.q0[i] - blob.q0[j], (blob.p0[i] - blob.p0[j]) / unit);
        const after = Math.hypot(blob.q[i] - blob.q[j], (blob.p[i] - blob.p[j]) / unit);
        expect(Math.abs(after - before)).toBeLessThan(1e-7);
      }
    }
    expect(polygonArea(blob.q, blob.p)).toBeCloseTo(blob.area0, 10);
  });

  it('friction shrinks the area as e^(−γt)', () => {
    for (const gamma of [0.1, 0.4]) {
      const blob = makeBlob(blobOutline('disc', 1.3, 0, 0.45, 0.45 * unitP));
      for (let i = 1; i <= 6; i++) {
        advanceBlob(blob, pendulum, h, 240, gamma);
        refineBlob(blob, pendulum, h, 1, unitP, 0.04, { gamma });
        const predicted = blob.area0 * Math.exp(-gamma * i);
        expect(Math.abs(polygonArea(blob.q, blob.p) / predicted - 1)).toBeLessThan(0.01);
      }
    }
  });

  it('reversing time brings every vertex back', () => {
    const blob = makeBlob(blobOutline('strip', 1.2, 0, 0.5, 0.5 * unitP));
    for (let i = 0; i < 20; i++) {
      advanceBlob(blob, pendulum, h, 240);
      refineBlob(blob, pendulum, h, 1, unitP, 0.04);
    }
    expect(blob.q.length).toBeGreaterThan(300);
    expect(blobReturnError(blob)).toBeGreaterThan(0.5);
    advanceBlob(blob, pendulum, h, -4800);
    expect(blob.steps).toBe(0);
    expect(blobReturnError(blob)).toBeLessThan(1e-6);
  });

  it('refinement respects its limits', () => {
    const blob = makeBlob(blobOutline('disc', 1.3, 0, 0.45, 0.45 * unitP, 24));
    const r = refineBlob(blob, pendulum, h, 1, unitP, 0.01, { budget: 5 });
    expect(r).toMatchObject({ added: 5, more: true });
    expect(refineBlob(blob, pendulum, h, 1, unitP, 0.001, { limit: 40 }).more).toBe(true);
    expect(blob.q.length).toBeLessThanOrEqual(40);
    const point = makeBlob([
      [0, 0],
      [1e-15, 0],
      [0, 1e-15],
    ]);
    point.q[1] = 1;
    expect(refineBlob(point, pendulum, h, 1, unitP, 0.1).exhausted).toBe(true);
  });

  it('the flow map has unit Jacobian determinant, and e^(−γt) with friction', () => {
    const run = (n: number, gamma = 0) => (q: number, p: number) => flow(pendulum, q, p, 1 / 480, n, gamma);
    const det = (j: [number, number, number, number]) => j[0] * j[3] - j[1] * j[2];
    for (const [q, p] of [
      [0.5, 1],
      [2, -3],
      [-1, 12],
    ]) {
      expect(Math.abs(det(planeJacobian(run(1440), q, p)) - 1)).toBeLessThan(1e-8);
      expect(Math.abs(det(planeJacobian(run(1440, 0.2), q, p)) - Math.exp(-0.6))).toBeLessThan(1e-7);
    }
  });

  it('coarse-graining: the touched area only looks as if it grows', () => {
    const grid = { qLo: -Math.PI, qHi: Math.PI, nq: 60, pLo: -3 * unitP, pHi: 3 * unitP, np: 48 };
    const cell = ((2 * Math.PI) / 60) * ((6 * unitP) / 48);
    const blob = makeBlob(blobOutline('disc', 1.3, 0, 0.45, 0.45 * unitP));
    const before = cellsTouched(blob.q, blob.p, grid, 2 * Math.PI);
    expect(before.count * cell).toBeGreaterThanOrEqual(blob.area0);
    expect(before.cells.reduce((a, b) => a + b, 0)).toBe(before.count);
    for (let i = 0; i < 40; i++) {
      advanceBlob(blob, pendulum, h, 240);
      refineBlob(blob, pendulum, h, 1, unitP, 0.04);
    }
    const after = cellsTouched(blob.q, blob.p, grid, 2 * Math.PI);
    expect(after.count).toBeGreaterThan(2.5 * before.count);
    expect(Math.abs(polygonArea(blob.q, blob.p) / blob.area0 - 1)).toBeLessThan(1e-4);
  });

  it('a filled square touches the cells it covers, wherever it is wrapped to', () => {
    const grid = { qLo: 0, qHi: 8, nq: 8, pLo: 0, pHi: 4, np: 4 };
    const q = [1.5, 4.5, 4.5, 1.5];
    const p = [0.5, 0.5, 2.5, 2.5];
    expect(cellsTouched(q, p, grid).count).toBe(12);
    expect(cellsTouched(q.map((x) => x + 5 + 16), p, grid, 8).count).toBe(12);
  });
});

describe('recurrence', () => {
  it('the cat map returns to the identity after its known period', () => {
    expect(catMapPeriod(50)).toBe(150);
    expect(catMapPeriod(100)).toBe(150);
    expect(catMapPeriod(101)).toBe(25);
    for (const n of [50, 100, 101]) {
      const start = Uint32Array.from({ length: n * n }, (_, i) => (i * 2654435761) >>> 0);
      let image = start;
      let returned = 0;
      for (let k = 1; k <= catMapPeriod(n); k++) {
        image = catMap(image, n);
        if (mismatch(image, start) === 0 && !returned) returned = k;
      }
      expect(returned).toBe(catMapPeriod(n));
      expect(mismatch(catMap(start, n), start)).toBeGreaterThan(0.9);
    }
  });

  it('moves every cell to a different place, so nothing is lost', () => {
    const n = 64;
    const start = Uint32Array.from({ length: n * n }, (_, i) => i);
    const sorted = catMap(start, n).sort();
    expect(sorted).toEqual(start);
  });
});

describe('integrators', () => {
  const spring = springSystem(1, 1);
  const oscillator = problemOf(spring);
  const start = () => Float64Array.from([1, 0]);

  it('agree with the module’s shared steppers', () => {
    const problem = problemOf(pendulum);
    const acc = (q: ArrayLike<number>, out: number[]) => {
      out[0] = -(G_EARTH / L) * Math.sin(q[0]);
    };
    const f = secondOrder((q, _v, _t, out) => acc(q, out), 1);
    const I = pendulum.inertia;
    for (const method of METHODS) {
      const y = Float64Array.from([1.7, 2]);
      advance(problem, method, y, 0.1, 7);
      let z = [1.7, 2 / I];
      const q = [1.7];
      const v = [2 / I];
      for (let k = 0; k < 7; k++) {
        if (method === 'euler') z = eulerStep(f, 0, z, 0.1);
        else if (method === 'rk4') z = rk4Step(f, 0, z, 0.1);
        else if (method === 'symplectic') symplecticEulerStep(acc, q, v, 0.1);
        else verletStep(acc, q, v, 0.1);
      }
      if (method === 'symplectic' || method === 'leapfrog') z = [q[0], v[0]];
      expect(y[0]).toBeCloseTo(z[0], 12);
      expect(y[1]).toBeCloseTo(I * z[1], 11);
    }
    expect(FORCE_EVALUATIONS.rk4).toBe(4);
  });

  it('Euler multiplies the oscillator’s energy by 1 + h² every step', () => {
    const y = start();
    let e = problemEnergy(oscillator, y);
    for (let i = 0; i < 50; i++) {
      advance(oscillator, 'euler', y, 0.2, 1);
      const next = problemEnergy(oscillator, y);
      expect(next / e).toBeCloseTo(1.04, 12);
      e = next;
    }
  });

  it('RK4’s energy falls steadily, by h⁶/72 a step to leading order', () => {
    const y = start();
    const e0 = problemEnergy(oscillator, y);
    let e = e0;
    for (let i = 0; i < 1000; i++) {
      advance(oscillator, 'rk4', y, 0.2, 1);
      const next = problemEnergy(oscillator, y);
      expect(next).toBeLessThan(e);
      e = next;
    }
    expect(1 - e / e0).toBeCloseTo(1 - (1 - 0.2 ** 6 / 72 + 0.2 ** 8 / 576) ** 1000, 9);
  });

  it('the symplectic methods keep the energy error inside a fixed band for 10⁵ periods', () => {
    for (const h of [0.1, 0.2]) {
      const perPeriod = Math.round((2 * Math.PI) / h);
      for (const [method, bound] of [
        ['symplectic', 0.6 * h],
        ['leapfrog', 0.3 * h * h],
      ] as [Method, number][]) {
        const y = start();
        const early = advanceMeasuring(oscillator, method, y, h, perPeriod, 0.5);
        advance(oscillator, method, y, h, perPeriod * 100_000);
        const late = advanceMeasuring(oscillator, method, y, h, perPeriod, 0.5);
        expect(early).toBeLessThan(bound);
        expect(late).toBeLessThan(bound);
        expect(late).toBeGreaterThan(0.1 * early);
      }
    }
  });

  it('one-step area ratios: 1 + h² for Euler, 1 for the symplectic pair, not quite 1 for RK4', () => {
    const scale = [1, 1];
    for (const h of [0.1, 0.3]) {
      const ratio = (m: Method) => stepVolumeRatio(oscillator, m, start(), h, scale);
      expect(ratio('euler')).toBeCloseTo(1 + h * h, 11);
      expect(Math.abs(ratio('symplectic') - 1)).toBeLessThan(1e-11);
      expect(Math.abs(ratio('leapfrog') - 1)).toBeLessThan(1e-11);
      expect(ratio('rk4') - 1).toBeCloseTo(-(h ** 6) / 72 + h ** 8 / 576, 11);
    }
    const rk = Math.abs(stepVolumeRatio(oscillator, 'rk4', start(), 0.1, scale) - 1);
    expect(rk).toBeLessThan(1e-6);
    expect(rk).toBeGreaterThan(1e-9);
  });

  it('the symplectic pair preserve volume for the pendulum and the planet too', () => {
    const planet = planetProblem(4 * Math.PI ** 2);
    const y = [0.6, 0, 0, 2 * Math.PI * Math.sqrt(1.4 / 0.6)];
    for (const m of ['symplectic', 'leapfrog'] as Method[]) {
      expect(Math.abs(stepVolumeRatio(problemOf(pendulum), m, [1.5, 3], 0.1, [1, unitP]) - 1)).toBeLessThan(1e-9);
      expect(Math.abs(stepVolumeRatio(planet, m, y, 0.01, [0.2, 0.2, 2, 2]) - 1)).toBeLessThan(1e-6);
    }
    expect(stepVolumeRatio(planet, 'euler', y, 0.02, [0.2, 0.2, 2, 2])).not.toBeCloseTo(1, 2);
  });

  it('for the oscillator each symplectic method conserves its shadow energy to rounding', () => {
    for (const h of [0.1, 0.5, 1]) {
      for (const method of ['symplectic', 'leapfrog'] as const) {
        const y = start();
        const s0 = shadowEnergy(spring, method, h, y[0], y[1], true);
        // Written out: ½(p² + q²) − (h/2)pq, and ½(p² + (1 − h²/4)q²).
        const byHand = method === 'symplectic' ? 0.5 * (y[0] ** 2 + y[1] ** 2) - (h / 2) * y[0] * y[1] : 0.5 * (y[1] ** 2 + (1 - (h * h) / 4) * y[0] ** 2);
        expect(s0).toBeCloseTo(byHand, 14);
        for (let i = 0; i < 2000; i++) {
          advance(oscillator, method, y, h, 1);
          expect(Math.abs(shadowEnergy(spring, method, h, y[0], y[1], true) - s0)).toBeLessThan(1e-12);
        }
      }
    }
  });

  it('for the pendulum the shadow energy is kept far better than the energy', () => {
    const problem = problemOf(pendulum);
    for (const method of ['symplectic', 'leapfrog'] as const) {
      const h = 0.1 / omega0;
      const y = Float64Array.from([1.7, 0]);
      const e0 = H(1.7, 0);
      const s0 = shadowEnergy(pendulum, method, h, 1.7, 0);
      let worstE = 0;
      let worstS = 0;
      for (let i = 0; i < 3000; i++) {
        advance(problem, method, y, h, 1);
        worstE = Math.max(worstE, Math.abs(problemEnergy(problem, y) - e0));
        worstS = Math.max(worstS, Math.abs(shadowEnergy(pendulum, method, h, y[0], y[1]) - s0));
      }
      expect(worstS).toBeLessThan(worstE / 50);
    }
  });

  it('a leapfrog planet keeps its orbit’s size and shape while its perihelion turns, as h²', () => {
    const gm = 4 * Math.PI ** 2;
    const planet = planetProblem(gm);
    const y0 = [0.6, 0, 0, 2 * Math.PI * Math.sqrt(1.4 / 0.6)];
    expect(planetOrbit(gm, y0).a).toBeCloseTo(1, 12);
    expect(planetOrbit(gm, y0).eccentricity).toBeCloseTo(0.4, 12);
    const h = 0.1 / (2 * Math.PI);
    const y = Float64Array.from(y0);
    const e0 = problemEnergy(planet, y);
    advance(planet, 'leapfrog', y, h, 63 * 2000);
    expect(advanceMeasuring(planet, 'leapfrog', y, h, 63, e0)).toBeLessThan(0.02);
    expect(planetOrbit(gm, y).a).toBeGreaterThan(0.97);
    const turn = perihelionTurn(gm, 'leapfrog', y0, h, 1);
    const half = perihelionTurn(gm, 'leapfrog', y0, h / 2, 1);
    expect(Math.abs(turn)).toBeGreaterThan(1e-3);
    expect(turn / half).toBeGreaterThan(3.5);
    expect(turn / half).toBeLessThan(4.5);
    expect(Math.abs(perihelionTurn(gm, 'rk4', y0, h / 4, 1))).toBeLessThan(1e-4);
    const z = Float64Array.from(y0);
    advance(planet, 'euler', z, h, 63 * 10);
    expect(planetOrbit(gm, z).a > 2 || !planetOrbit(gm, z).bound).toBe(true);
  });
});
