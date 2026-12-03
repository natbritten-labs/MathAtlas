import { describe, expect, it, vi } from 'vitest';
import { rk4Step } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';
import {
  BREAKERS,
  type Breaker,
  HELIX,
  MOVES,
  type MutualForce,
  NEGLIGIBLE,
  PUCK_MASSES,
  PUCK_START,
  SYSTEMS,
  SYSTEM_IDS,
  TABLE_DURATION,
  TILT_G,
  TRANSFORM_IDS,
  type SystemId,
  type Tabletop,
  type TransformId,
  apsidalAdvance,
  areal,
  boundaryRate,
  chargeAlong,
  chargeParts,
  classify,
  cubeAdvance,
  ellipseFromFradkin,
  examine,
  fradkin,
  lagrangian,
  lagrangianChange,
  lawDerivative,
  massMoment,
  measurePendulumPeriod,
  measureRadialPeriod,
  measureScaling,
  moveState,
  noetherCharge,
  perihelionBetween,
  pulseFactor,
  record,
  runSystem,
  rungeLenz,
  scalingExponent,
  sharedStep,
  similarStart,
  springsDerivative,
  stateAt,
  systemDerivative,
  tabletopDerivative,
  tabletopForces,
  tabletopPotential,
  tabletopTotals,
  transformationOf,
} from '@/lib/mechanics/noether';

vi.setConfig({ testTimeout: 30_000 });

const MASSES = PUCK_MASSES;
const START = PUCK_START;
const MUTUALS: MutualForce[] = ['springs', 'inverse-square'];
const world = (mutual: MutualForce, ...breakers: Breaker[]): Tabletop => ({ masses: MASSES, mutual, breakers });
const report = (w: Tabletop) => {
  const exam = examine(w, START);
  return { exam, by: Object.fromEntries(exam.reports.map((r) => [r.quantity, r])) };
};

describe('the tabletop universe', () => {
  it('has forces equal to minus the slope of its potential energy', () => {
    const rng = makeRng(5);
    for (const mutual of MUTUALS) {
      const w = world(mutual, ...BREAKERS);
      for (let trial = 0; trial < 5; trial++) {
        const q = Array.from({ length: 8 }, () => 1.5 * rng.gaussian());
        const f = new Array<number>(8);
        tabletopForces(w, q, 0.7, f);
        for (let i = 0; i < 8; i++) {
          const up = q.slice();
          const down = q.slice();
          up[i] += 1e-5;
          down[i] -= 1e-5;
          const slope = (tabletopPotential(w, up, 0.7) - tabletopPotential(w, down, 0.7)) / 2e-5;
          expect(f[i]).toBeCloseTo(-slope, 6);
        }
      }
    }
  });

  it('conserves P, L and E to 1e-8 when only the mutual forces act', () => {
    for (const mutual of MUTUALS) {
      const { by } = report(world(mutual));
      for (const { quantity } of MOVES) {
        expect(by[quantity].drift).toBeLessThan(1e-8);
        expect(by[quantity].symmetric).toBe(true);
      }
    }
  });

  it('gives double momentum, and double the rest of the totals, for double masses at the same motion', () => {
    const w = world('inverse-square');
    const heavy = { ...w, masses: MASSES.map((m) => 2 * m) };
    expect(tabletopTotals(heavy, START, 0).px).toBeCloseTo(2 * tabletopTotals(w, START, 0).px, 12);
    expect(tabletopTotals(heavy, START, 0).l).toBeCloseTo(2 * tabletopTotals(w, START, 0).l, 12);
  });

  it('agrees, for every set of extras, on whether a symmetry is present and whether its quantity is conserved', () => {
    const sets: Breaker[][] = [[]];
    for (const b of BREAKERS) sets.push(...sets.map((s) => [...s, b]));
    expect(sets).toHaveLength(32);
    for (const mutual of MUTUALS) {
      for (const breakers of sets) {
        for (const r of examine(world(mutual, ...breakers), START).reports) {
          expect([mutual, breakers.join('+'), r.move, r.conserved]).toEqual([mutual, breakers.join('+'), r.move, r.symmetric]);
          // No borderline verdicts: what is broken is broken by far more than the threshold.
          if (r.conserved) expect(r.drift).toBeLessThan(NEGLIGIBLE / 20);
          else {
            expect(r.drift).toBeGreaterThan(1e3 * NEGLIGIBLE);
            expect(r.potentialGap).toBeGreaterThan(1e3 * NEGLIGIBLE);
          }
        }
      }
    }
  });

  it('breaks the expected laws for each extra on its own', () => {
    const survivors: Record<Breaker, string[]> = {
      tilt: ['px', 'e'],
      wall: ['py', 'e'],
      peg: ['l', 'e'],
      bowl: ['e'],
      pulse: ['px', 'py', 'l'],
    };
    for (const b of BREAKERS) {
      const { exam } = report(world('springs', b));
      expect(exam.reports.filter((r) => r.conserved).map((r) => r.quantity)).toEqual(survivors[b]);
    }
  });

  it('loses vertical momentum at the rate Mg on a tilted table', () => {
    const { exam } = report(world('springs', 'tilt'));
    const M = MASSES.reduce((a, b) => a + b, 0);
    exam.totals.forEach((s, i) => {
      const t = i * exam.run.dt;
      expect(s.py + M * TILT_G * t).toBeCloseTo(exam.totals[0].py, 9);
    });
  });

  it('replays the shifted experiment identically on a tilted table, although its energy differs by Mg × 1 m', () => {
    const { by } = report(world('springs', 'tilt'));
    const M = MASSES.reduce((a, b) => a + b, 0);
    expect(by.py.motionGap).toBeLessThan(1e-8);
    expect(by.py.potentialGap).toBeCloseTo(M * TILT_G, 9);
    expect(by.py.symmetric).toBe(false);
  });

  it('replays the motion itself exactly when the symmetry is present, and not otherwise (the tilt aside)', () => {
    for (const b of BREAKERS) {
      for (const r of report(world('springs', b)).exam.reports) {
        if (r.symmetric) expect(r.motionGap).toBeLessThan(1e-7);
        else if (b !== 'tilt') expect(r.motionGap).toBeGreaterThan(0.01);
      }
    }
  });

  it('pulses only when asked, and turns a state without changing any distance', () => {
    expect(pulseFactor(world('springs'), 0.4)).toBe(1);
    expect(pulseFactor(world('springs', 'pulse'), 0.4)).toBeGreaterThan(1.3);
    const turned = moveState('turn', START);
    expect(tabletopPotential(world('springs'), turned, 0)).toBeCloseTo(tabletopPotential(world('springs'), START, 0), 12);
    expect(moveState('later', START)).toEqual(START);
  });

  it('interpolates a stored run', () => {
    const run = record(tabletopDerivative(world('springs')), 0, START, TABLE_DURATION, 1 / 250, 5);
    expect(run.states).toHaveLength(401);
    expect(stateAt(run, 0)).toEqual(START);
    expect(stateAt(run, 99)).toEqual(run.states[400]);
    expect(stateAt(run, 0.01)[0]).toBeCloseTo((run.states[0][0] + run.states[1][0]) / 2, 12);
  });
});

const SYMMETRIES: Record<SystemId, TransformId[]> = {
  free: ['x', 'y', 'z', 'rotate', 'screw', 'time'],
  gravity: ['x', 'z', 'time'],
  orbit: ['rotate', 'time'],
  pair: ['x', 'y', 'z', 'rotate', 'screw', 'time'],
  cart: ['x', 'time'],
  helix: ['screw', 'time'],
  pulsing: ['rotate'],
};
const UP_TO_DERIVATIVE: Record<SystemId, TransformId[]> = {
  free: ['boost'],
  gravity: ['y', 'boost'],
  orbit: [],
  pair: ['boost'],
  cart: ['boost'],
  helix: [],
  pulsing: [],
};

describe('the Noether machine', () => {
  it('has momenta and accelerations that follow from the Lagrangian', () => {
    const rng = makeRng(11);
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      const n = s.n;
      for (let trial = 0; trial < 4; trial++) {
        const q = Array.from({ length: n }, () => 0.6 + 0.4 * rng.gaussian());
        const v = Array.from({ length: n }, () => rng.gaussian());
        const t = rng.uniform();
        const L = (qq: number[], vv: number[]) => lagrangian(s, qq, vv, t);
        const bump = (a: number[], i: number, d: number) => a.map((x, k) => (k === i ? x + d : x));
        const p = s.momenta(q, v);
        const a = new Array<number>(n);
        s.acceleration(q, v, t, a);
        const d = 1e-5;
        // d/dt ∂L/∂v along the motion, by moving the state forwards and backwards in time.
        const ahead = s.momenta(q.map((x, i) => x + d * v[i] + 0.5 * d * d * a[i]), v.map((x, i) => x + d * a[i]));
        const behind = s.momenta(q.map((x, i) => x - d * v[i] + 0.5 * d * d * a[i]), v.map((x, i) => x - d * a[i]));
        for (let i = 0; i < n; i++) {
          expect(p[i]).toBeCloseTo((L(q, bump(v, i, d)) - L(q, bump(v, i, -d))) / (2 * d), 5);
          const force = (L(bump(q, i, d), v) - L(bump(q, i, -d), v)) / (2 * d);
          expect((ahead[i] - behind[i]) / (2 * d)).toBeCloseTo(force, 4);
        }
      }
    }
  });

  it('classifies every transformation of every system', () => {
    for (const id of SYSTEM_IDS) {
      for (const tr of TRANSFORM_IDS) {
        const verdict = classify(SYSTEMS[id], tr);
        const expected = SYMMETRIES[id].includes(tr)
          ? 'symmetry'
          : UP_TO_DERIVATIVE[id].includes(tr)
            ? 'derivative'
            : id === 'cart' && ['y', 'z', 'screw'].includes(tr)
              ? 'impossible'
              : 'none';
        expect([id, tr, verdict.kind]).toEqual([id, tr, expected]);
        if (expected === 'none') expect(verdict.leftOver).toBeGreaterThan(0.01);
        if (expected === 'symmetry') expect(verdict.change).toBeLessThan(NEGLIGIBLE);
      }
    }
  });

  it('finds δL/ε shrinking to dK/dt as ε shrinks, for symmetries only', () => {
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      const q = s.start.slice(0, s.n);
      const v = s.start.slice(s.n);
      for (const tr of [...SYMMETRIES[id], ...UP_TO_DERIVATIVE[id]]) {
        const transform = transformationOf(s, tr)!;
        const left = (eps: number) => Math.abs(lagrangianChange(s, transform, q, v, 1.3, eps) - boundaryRate(transform, q, v, 1.3));
        expect(left(1e-7)).toBeLessThan(2e-6);
      }
    }
  });

  it('cannot rescue a non-symmetry with any total derivative: the Euler operator of δL is not zero', () => {
    const rng = makeRng(3);
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      for (const tr of TRANSFORM_IDS) {
        const kind = classify(s, tr).kind;
        if (kind === 'impossible') continue;
        const transform = transformationOf(s, tr)!;
        const dL = (q: number[], v: number[], t: number) =>
          (lagrangianChange(s, transform, q, v, t, 1e-3) + lagrangianChange(s, transform, q, v, t, -1e-3)) / 2;
        // E_i = ∂δL/∂q_i − d/dt ∂δL/∂v_i along an arbitrary path q(t) = q + v t + a t²/2.
        let worst = 0;
        for (let trial = 0; trial < 4; trial++) {
          const q = Array.from({ length: s.n }, () => 0.8 + 0.3 * rng.gaussian());
          const v = Array.from({ length: s.n }, () => rng.gaussian());
          const a = Array.from({ length: s.n }, () => rng.gaussian());
          const d = 1e-3;
          const bump = (arr: number[], i: number, e: number) => arr.map((x, k) => (k === i ? x + e : x));
          const dv = (i: number, at: number) => {
            const qt = q.map((x, k) => x + v[k] * at + 0.5 * a[k] * at * at);
            const vt = v.map((x, k) => x + a[k] * at);
            return (dL(qt, bump(vt, i, d), 0.4 + at) - dL(qt, bump(vt, i, -d), 0.4 + at)) / (2 * d);
          };
          for (let i = 0; i < s.n; i++) {
            const dq = (dL(bump(q, i, d), v, 0.4) - dL(bump(q, i, -d), v, 0.4)) / (2 * d);
            worst = Math.max(worst, Math.abs(dq - (dv(i, d) - dv(i, -d)) / (2 * d)));
          }
        }
        if (kind === 'none') expect([id, tr, worst > 0.01]).toEqual([id, tr, true]);
        else expect([id, tr, worst < 1e-3]).toEqual([id, tr, true]);
      }
    }
  });

  it('builds a charge that is constant to 1e-7 along the motion for symmetries, and only for them', () => {
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      for (const variant of [0, 1, 2]) {
        const run = runSystem(s, variant);
        for (const tr of TRANSFORM_IDS) {
          const kind = classify(s, tr).kind;
          if (kind === 'impossible') continue;
          const { drift } = chargeAlong(s, tr, run);
          if (kind === 'none') expect([id, tr, variant, drift > 0.02]).toEqual([id, tr, variant, true]);
          else expect([id, tr, variant, drift < 1e-7]).toEqual([id, tr, variant, true]);
        }
      }
    }
  });

  it('has named parts that add up to the charge', () => {
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      const q = s.start.slice(0, s.n);
      const v = s.start.slice(s.n);
      for (const tr of TRANSFORM_IDS) {
        if (!transformationOf(s, tr)) continue;
        const sum = chargeParts(s, tr, q, v, 1.7).reduce((a, part) => a + part.value, 0);
        expect(sum).toBeCloseTo(noetherCharge(s, tr, q, v, 1.7), 9);
      }
    }
  });

  it('conserves L_z + h p_z near a helix although L_z and p_z both vary', () => {
    const s = SYSTEMS.helix;
    const run = runSystem(s);
    const along = (tr: TransformId) => chargeAlong(s, tr, run);
    expect(along('z').drift).toBeGreaterThan(0.3);
    expect(along('rotate').drift).toBeGreaterThan(0.2);
    expect(along('screw').drift).toBeLessThan(1e-7);
    expect(along('screw').values[0]).toBeCloseTo(along('rotate').values[0] + HELIX.h * along('z').values[0], 12);
  });

  it('conserves the total, not the separate, momenta of a cart and pendulum', () => {
    const s = SYSTEMS.cart;
    const run = runSystem(s);
    const bob = run.states.map((y, i) => chargeParts(s, 'x', y.slice(0, 2), y.slice(2), i * run.dt)[1].value);
    expect(Math.max(...bob) - Math.min(...bob)).toBeGreaterThan(2);
    expect(chargeAlong(s, 'x', run).drift).toBeLessThan(1e-7);
  });

  it('turns the boost charge P t − M x_cm into uniform motion of the centre of mass', () => {
    const s = SYSTEMS.pair;
    const run = runSystem(s);
    const first = run.states[0];
    const M = 3;
    const P = s.momenta(first.slice(0, 6), first.slice(6)).filter((_, i) => i % 3 === 0).reduce((a, b) => a + b, 0);
    run.states.forEach((y, i) => {
      const x = massMoment(s, y) / M;
      expect(x).toBeCloseTo(massMoment(s, first) / M + (P / M) * i * run.dt, 9);
    });
  });

  it('locks L_z and p_z together for a bead threaded on a rigid helix, so that a soft wire is needed to see them differ', () => {
    // One coordinate φ: the bead at (R cos φ, R sin φ, hφ) has L_z = mR²φ̇ and p_z = mhφ̇.
    const { R, h } = HELIX;
    for (const rate of [-1, 0.3, 2]) expect((R * R * rate) / (h * rate)).toBeCloseTo((R * R) / h, 12);
  });

  it('steps every system with a state derivative of the right length', () => {
    for (const id of SYSTEM_IDS) {
      const s = SYSTEMS[id];
      const out = new Array<number>(2 * s.n);
      systemDerivative(s)(0, s.start as number[], out);
      expect(out.slice(0, s.n)).toEqual(s.start.slice(s.n));
      expect(out.every(Number.isFinite)).toBe(true);
    }
  });
});

const K = 4 * Math.PI * Math.PI;
const kepler = { k: K, n: 2, beta: 0 };
/** Perihelion on the +x axis of an orbit with a = 1. */
const atPerihelion = (e: number) => [1 - e, 0, 0, Math.sqrt((K * (1 + e)) / (1 - e))];

/** Closest approaches of a run, unwrapped so that the turn per lap can be averaged. */
function laps(law: typeof kepler, y0: number[], duration: number, h: number) {
  const f = lawDerivative(law);
  let y = y0;
  const hits: { t: number; angle: number }[] = [];
  for (let i = 0; i < duration / h; i++) {
    const next = rk4Step(f, 0, y, h);
    const hit = perihelionBetween(y, next, i * h, h);
    if (hit) hits.push(hit);
    y = next;
  }
  const advance = hits.slice(1).map((hit, i) => {
    const d = hit.angle - hits[i].angle;
    return Math.atan2(Math.sin(d), Math.cos(d));
  });
  return { hits, advance, y };
}

describe('hidden symmetries', () => {
  it('keeps the Runge–Lenz vector constant to 1e-8 for 1/r², of length ke and pointing at perihelion', () => {
    const e = 0.5;
    const f = lawDerivative(kepler);
    let y = atPerihelion(e);
    const A0 = rungeLenz(K, y);
    expect(A0.x).toBeCloseTo(K * e, 10);
    expect(A0.y).toBeCloseTo(0, 12);
    let worst = 0;
    for (let i = 0; i < 12000; i++) {
      y = rk4Step(f, 0, y, 1 / 4000);
      const A = rungeLenz(K, y);
      worst = Math.max(worst, Math.hypot(A.x - A0.x, A.y - A0.y) / K);
    }
    expect(worst).toBeLessThan(1e-8);
  });

  it('turns the orbit at the closed-form rate when a 1/r³ term is added, the integral agreeing', () => {
    for (const b of [0.02, 0.06, -0.04]) {
      const law = { ...kepler, beta: b * K };
      const start = atPerihelion(0.4);
      const exact = cubeAdvance(law.beta, areal(start));
      expect(apsidalAdvance(law, start)).toBeCloseTo(exact, 8);
      const { advance } = laps(law, start, 6, 1 / 2000);
      expect(advance.length).toBeGreaterThan(2);
      for (const a of advance) expect(a).toBeCloseTo(exact, 4);
    }
    expect(apsidalAdvance(kepler, atPerihelion(0.4))).toBeCloseTo(0, 9);
  });

  it('turns the Runge–Lenz vector by the same amount per lap', () => {
    const law = { ...kepler, beta: 0.05 * K };
    const start = atPerihelion(0.5);
    const f = lawDerivative(law);
    let y = start;
    const angles: number[] = [];
    for (let i = 0; i < 12000; i++) {
      const next = rk4Step(f, 0, y, 1 / 3000);
      if (perihelionBetween(y, next, 0, 1)) {
        const A = rungeLenz(K, next);
        angles.push(Math.atan2(A.y, A.x));
      }
      y = next;
    }
    const exact = cubeAdvance(law.beta, areal(start));
    expect(angles[1] - angles[0]).toBeCloseTo(exact, 2);
    expect(angles[2] - angles[1]).toBeCloseTo(exact, 2);
  });

  it('agrees with simulation when the exponent is changed, and with π/√(3 − n) for a nearly circular orbit', () => {
    const law = { k: K, n: 2.1, beta: 0 };
    const exact = apsidalAdvance(law, atPerihelion(0.4));
    const { advance } = laps(law, atPerihelion(0.4), 5, 1 / 2000);
    for (const a of advance) expect(a).toBeCloseTo(exact, 4);
    const nearly = [1, 0, 0, Math.sqrt(K) * 1.005];
    expect(apsidalAdvance(law, nearly)).toBeCloseTo(2 * Math.PI * (1 / Math.sqrt(0.9) - 1), 3);
    expect(apsidalAdvance({ k: K, n: 1.9, beta: 0 }, atPerihelion(0.3))).toBeLessThan(-0.1);
  });

  it('reports no advance for an orbit that escapes', () => {
    expect(apsidalAdvance(kepler, [1, 0, 0, 1.6 * Math.sqrt(K)])).toBeNaN();
  });

  it('keeps the Fradkin tensor constant when the springs are equal, and reads the ellipse off it', () => {
    const k = 4;
    const f = springsDerivative(k, k);
    let y = [1.2, 0.3, -0.4, 1.5];
    const T0 = fradkin(k, k, y);
    const shape = ellipseFromFradkin(T0, k);
    let far = 0;
    let near = Infinity;
    for (let i = 0; i < 8000; i++) {
      y = rk4Step(f, 0, y, 1 / 400);
      const T = fradkin(k, k, y);
      expect(Math.abs(T.xx - T0.xx) + Math.abs(T.yy - T0.yy) + Math.abs(T.xy - T0.xy)).toBeLessThan(1e-7);
      const r = Math.hypot(y[0], y[1]);
      far = Math.max(far, r);
      near = Math.min(near, r);
    }
    expect(shape.a).toBeCloseTo(far, 3);
    expect(shape.b).toBeCloseTo(near, 3);
    // The determinant of the tensor is (k/4) L²/… : for unit mass, 4 det T = k L².
    expect(4 * (T0.xx * T0.yy - T0.xy ** 2)).toBeCloseTo(k * areal([1.2, 0.3, -0.4, 1.5]) ** 2, 10);
  });

  it('closes the isotropic orbit after one period and not the anisotropic one', () => {
    const start = [1.2, 0.3, -0.4, 1.5];
    const after = (kx: number, ky: number) => {
      const steps = 2000;
      const f = springsDerivative(kx, ky);
      let y = start;
      for (let i = 0; i < steps; i++) y = rk4Step(f, 0, y, Math.PI / steps); // period for k = 4
      return Math.hypot(...y.map((v, i) => v - start[i]));
    };
    expect(after(4, 4)).toBeLessThan(1e-8);
    expect(after(4, 4.6)).toBeGreaterThan(0.1);
    // Unequal springs keep each energy but not the cross term.
    const f = springsDerivative(4, 4.6);
    const T0 = fradkin(4, 4.6, start);
    let y = start;
    let cross = 0;
    for (let i = 0; i < 4000; i++) {
      y = rk4Step(f, 0, y, 1 / 400);
      const T = fradkin(4, 4.6, y);
      expect(Math.abs(T.xx - T0.xx)).toBeLessThan(1e-7);
      expect(Math.abs(T.yy - T0.yy)).toBeLessThan(1e-7);
      cross = Math.max(cross, Math.abs(T.xy - T0.xy));
    }
    expect(cross).toBeGreaterThan(0.1);
  });

  it('scales the period of simulated power-law orbits as size^((1 − n)/2)', () => {
    for (const n of [-2.4, -2, -1, 0, 1, 2, 3]) {
      for (const lambda of [1.5, 3]) {
        const { exponent } = measureScaling(n, lambda);
        expect(Math.abs(exponent - scalingExponent(n))).toBeLessThan(0.001);
      }
    }
    expect(scalingExponent(-2)).toBe(1.5);
    expect(scalingExponent(1)).toBe(0);
  });

  it('measures Kepler’s third law with the right constant', () => {
    // Attraction 4/r² and aphelion 1 at 0.7 of the circular speed: a = 1/(2 − 0.49).
    const a = 1 / (2 - 0.49);
    expect(measureRadialPeriod(-2, 1, sharedStep(-2, 1))).toBeCloseTo(2 * Math.PI * Math.sqrt(a ** 3 / 4), 5);
    expect(similarStart(-2, 4)[3]).toBeCloseTo(similarStart(-2, 1)[3] / 2, 12);
  });

  it('maps one orbit onto another: positions agree after stretching lengths and times', () => {
    for (const n of [-2, 0, 1, 3]) {
      const lambda = 2;
      const f = lawDerivative({ k: 4, n: -n, beta: 0 });
      let small = similarStart(n, 1);
      let large = similarStart(n, lambda);
      const h = 1 / 2000;
      const H = h * lambda ** scalingExponent(n);
      for (let i = 0; i < 3000; i++) {
        small = rk4Step(f, 0, small, h);
        large = rk4Step(f, 0, large, H);
      }
      expect(large[0] / lambda).toBeCloseTo(small[0], 7);
      expect(large[1] / lambda).toBeCloseTo(small[1], 7);
    }
  });

  it('gives a pendulum a period proportional to the square root of its length at fixed amplitude', () => {
    const ratio = measurePendulumPeriod(3, 1) / measurePendulumPeriod(1, 1);
    expect(Math.log(ratio) / Math.log(3)).toBeCloseTo(0.5, 3);
    expect(measurePendulumPeriod(1, 0.01)).toBeCloseTo(2 * Math.PI * Math.sqrt(1 / 9.80665), 3);
  });
});
