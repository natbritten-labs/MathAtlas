import { describe, expect, it, vi } from 'vitest';
import { G_EARTH, rk4Step } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';
import { add3, cross3, dot3, length3, scale3, sub3, unit3, vec3, type Vec3 } from '@/lib/mechanics/vec';
import {
  type Mat3,
  type PointMass,
  type Top,
  type Triple,
  angleBetween,
  applyTensor,
  bearingTorque,
  blockMoments,
  bodyMomentum,
  bodyOmega,
  centreOfMass,
  discTop,
  energyRange,
  fastPrecession,
  flipDelayPerDecade,
  flipInterval,
  freeBodyDerivative,
  gyroscopeRate,
  inertiaTensor,
  lastFlipInterval,
  measureFlipInterval,
  measuredPrecession,
  momentAbout,
  newFlipWatch,
  newTopWatch,
  nutationLimits,
  orientation,
  polhode,
  polhodeAxis,
  principalAxes,
  releaseTop,
  rotateBy,
  rotationBetween,
  rotationalEnergy,
  sleepingSpin,
  spaceMomentum,
  spinAbout,
  stateOnPolhode,
  steadyPrecession,
  symmetricWobbleRate,
  tiltGrowthSquared,
  topAxis,
  topConserved,
  topDerivative,
  topMomentum,
  topOmega,
  topTilt,
  topTorque,
  watchFlip,
  watchTop,
  wheelTop,
} from '@/lib/mechanics/rigid-body';

vi.setConfig({ testTimeout: 30_000 });

const DEG = Math.PI / 180;
const BOOK: Triple = blockMoments(0.8, 0.24, 0.16, 0.03);
const H = 1 / 960;

function randomMasses(seed: number, n = 6): PointMass[] {
  const rng = makeRng(seed);
  return Array.from({ length: n }, () => ({
    m: 0.2 + rng.uniform(),
    r: vec3(rng.gaussian(), rng.gaussian(), rng.gaussian()),
  }));
}

function randomUnit(seed: number): Vec3 {
  const rng = makeRng(seed);
  return unit3(vec3(rng.gaussian(), rng.gaussian(), rng.gaussian()));
}

describe('inertia tensor', () => {
  it('matches M(b² + c²)/12 for a block built from a fine grid of points', () => {
    const [a, b, c] = [0.24, 0.16, 0.03];
    const n = 12;
    const cells: PointMass[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++)
          cells.push({ m: 0.8 / n ** 3, r: vec3(((i + 0.5) / n - 0.5) * a, ((j + 0.5) / n - 0.5) * b, ((k + 0.5) / n - 0.5) * c) });
    const t = inertiaTensor(cells);
    // A grid of n cells along an edge misses a fraction 1/n² of each second moment, exactly.
    const exact = blockMoments(0.8, a, b, c);
    for (let i = 0; i < 3; i++) {
      expect(t[i][i]).toBeCloseTo(exact[i] * (1 - 1 / n ** 2), 12);
      for (let j = 0; j < 3; j++) if (i !== j) expect(Math.abs(t[i][j])).toBeLessThan(1e-15);
    }
    expect(exact[0]).toBeCloseTo((0.8 * (b * b + c * c)) / 12, 15);
  });

  it('is symmetric, proportional to mass, and unchanged by moving the whole body', () => {
    const masses = randomMasses(3);
    const t = inertiaTensor(masses);
    const moved = inertiaTensor(masses.map((p) => ({ m: 2 * p.m, r: add3(p.r, vec3(3, -2, 7)) })));
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        expect(t[i][j]).toBe(t[j][i]);
        expect(moved[i][j]).toBeCloseTo(2 * t[i][j], 9);
      }
  });

  it('gives Σ m × (distance from the axis)² about any axis', () => {
    const masses = randomMasses(5);
    const c = centreOfMass(masses);
    const n = randomUnit(9);
    const direct = masses.reduce((s, p) => s + p.m * length3(cross3(n, sub3(p.r, c))) ** 2, 0);
    expect(momentAbout(inertiaTensor(masses), n)).toBeCloseTo(direct, 10);
  });

  it('gives the same L as Σ m r × v', () => {
    const masses = randomMasses(6);
    const c = centreOfMass(masses);
    const w = vec3(0.7, -1.2, 2.1);
    const L = masses.reduce((s, p) => {
      const r = sub3(p.r, c);
      return add3(s, scale3(cross3(r, cross3(w, r)), p.m));
    }, vec3());
    expect(length3(sub3(L, applyTensor(inertiaTensor(masses), w)))).toBeLessThan(1e-12);
  });
});

describe('principal axes', () => {
  it('are orthonormal, right-handed and diagonalise the tensor', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const t = inertiaTensor(randomMasses(seed));
      const { moments, axes } = principalAxes(t);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          expect(Math.abs(dot3(axes[i], axes[j]) - (i === j ? 1 : 0))).toBeLessThan(1e-12);
          expect(Math.abs(dot3(axes[i], applyTensor(t, axes[j])) - (i === j ? moments[i] : 0))).toBeLessThan(1e-10);
        }
      expect(dot3(cross3(axes[0], axes[1]), axes[2])).toBeCloseTo(1, 12);
      expect(moments[0]).toBeLessThanOrEqual(moments[1]);
      expect(moments[1]).toBeLessThanOrEqual(moments[2]);
      // Two moments of a real body always add to at least the third.
      expect(moments[0] + moments[1]).toBeGreaterThanOrEqual(moments[2] - 1e-12);
    }
  });

  it('handle a tensor that is already diagonal, and a line of masses', () => {
    const diagonal: Mat3 = [
      [3, 0, 0],
      [0, 1, 0],
      [0, 0, 2],
    ];
    expect(principalAxes(diagonal).moments).toEqual([1, 2, 3]);
    const rod = principalAxes(inertiaTensor([{ m: 1, r: vec3(1, 1, 0) }, { m: 1, r: vec3(-1, -1, 0) }]));
    expect(rod.moments[0]).toBeCloseTo(0, 12);
    expect(rod.moments[1]).toBeCloseTo(4, 12);
    expect(Math.abs(dot3(rod.axes[0], unit3(vec3(1, 1, 0))))).toBeCloseTo(1, 12);
  });

  it('are the only directions along which L is parallel to ω', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const t = inertiaTensor(randomMasses(seed));
      const { axes } = principalAxes(t);
      for (const n of axes) {
        expect(angleBetween(n, applyTensor(t, n))).toBeLessThan(1e-10);
        expect(length3(bearingTorque(t, n))).toBeLessThan(1e-10);
      }
      const n = randomUnit(seed + 100);
      expect(angleBetween(n, applyTensor(t, n))).toBeGreaterThan(1e-3);
      expect(length3(bearingTorque(t, n))).toBeGreaterThan(1e-3);
    }
  });

  it('bearing torque is the rate at which a fixed axle swings L round', () => {
    const t = inertiaTensor(randomMasses(4));
    const w = scale3(randomUnit(8), 2.5);
    const L = applyTensor(t, w);
    const turned = (dt: number) => {
      const half = (length3(w) * dt) / 2;
      const u = scale3(unit3(w), Math.sin(half));
      return rotateBy([Math.cos(half), u.x, u.y, u.z], L);
    };
    const rate = scale3(sub3(turned(1e-5), turned(-1e-5)), 1 / 2e-5);
    expect(length3(sub3(rate, bearingTorque(t, w)))).toBeLessThan(1e-6);
  });
});

describe('orientation', () => {
  it('rotationBetween takes one direction to the other, even the opposite one', () => {
    const a = randomUnit(2);
    for (const b of [randomUnit(3), scale3(a, -1), a]) {
      expect(length3(sub3(rotateBy(rotationBetween(a, b), a), b))).toBeLessThan(1e-12);
    }
  });
});

describe('torque-free rotation', () => {
  it('conserves energy, |L| and the L vector in space to 1e-8 over many flips', () => {
    const spin = 2 * Math.PI;
    let y = spinAbout(BOOK, 1, spin, 1 * DEG);
    const f = freeBodyDerivative(BOOK);
    const energy = rotationalEnergy(BOOK, bodyOmega(y));
    const L0 = spaceMomentum(BOOK, y);
    const size = length3(L0);
    expect(L0.z).toBeCloseTo(size, 12);
    const watch = newFlipWatch(y[1]);
    let flips = 0;
    for (let i = 0; i < 60 * 960; i++) {
      y = rk4Step(f, 0, y, H);
      if (watchFlip(watch, H, y[1])) flips++;
    }
    expect(flips).toBeGreaterThan(15);
    expect(Math.abs(rotationalEnergy(BOOK, bodyOmega(y)) / energy - 1)).toBeLessThan(1e-8);
    expect(Math.abs(length3(bodyMomentum(BOOK, y)) / size - 1)).toBeLessThan(1e-8);
    expect(length3(sub3(spaceMomentum(BOOK, y), L0)) / size).toBeLessThan(1e-8);
    expect(Math.abs(Math.hypot(...orientation(y)) - 1)).toBeLessThan(1e-8);
  });

  it('keeps a small tilt small about the axes of least and greatest moment', () => {
    const f = freeBodyDerivative(BOOK);
    for (const axis of [0, 2]) {
      const tilt = 2 * DEG;
      let y = spinAbout(BOOK, axis, 2 * Math.PI, tilt);
      let worst = 0;
      const e = [vec3(1, 0, 0), vec3(0, 1, 0), vec3(0, 0, 1)][axis];
      for (let i = 0; i < 20 * 960; i++) {
        y = rk4Step(f, 0, y, H);
        worst = Math.max(worst, angleBetween(bodyOmega(y), e));
      }
      expect(worst).toBeLessThan(3 * tilt);
      expect(tiltGrowthSquared(BOOK, axis, 2 * Math.PI)).toBeLessThan(0);
    }
  });

  it('turns over about the middle axis, at the interval the elliptic solution gives', () => {
    const spin = 2 * Math.PI;
    expect(tiltGrowthSquared(BOOK, 1, spin)).toBeGreaterThan(0);
    for (const tilt of [0.05, 0.5, 2, 10].map((d) => d * DEG)) {
      const y0 = spinAbout(BOOK, 1, spin, tilt);
      const exact = flipInterval(BOOK, bodyOmega(y0));
      const measured = measureFlipInterval(BOOK, spin, tilt, H, 60);
      expect(measured).not.toBeNull();
      expect(measured! / exact).toBeCloseTo(1, 5);
      // The middle axis of the body really does reverse in space.
      let y = y0;
      let worst = 0;
      const f = freeBodyDerivative(BOOK);
      for (let t = 0; t < 1.6 * exact; t += H) {
        y = rk4Step(f, 0, y, H);
        worst = Math.max(worst, angleBetween(rotateBy(orientation(y), vec3(0, 1, 0)), vec3(0, 0, 1)));
      }
      expect(worst).toBeGreaterThan(150 * DEG);
    }
  });

  it('agrees with the elliptic solution when the tilt leans to either side', () => {
    const w = vec3(0.02, 6, 0.9);
    const f = freeBodyDerivative(BOOK);
    let y = [w.x, w.y, w.z, 1, 0, 0, 0];
    const watch = newFlipWatch(y[1]);
    while (lastFlipInterval(watch) === null && watch.t < 30) {
      y = rk4Step(f, 0, y, H);
      watchFlip(watch, H, y[1]);
    }
    expect(lastFlipInterval(watch)! / flipInterval(BOOK, w)).toBeCloseTo(1, 5);
  });

  it('waits 2 ln 10 / λ longer for each factor of ten in the tilt', () => {
    const spin = 2 * Math.PI;
    const step = flipDelayPerDecade(BOOK, spin);
    const exact = (tilt: number) => flipInterval(BOOK, bodyOmega(spinAbout(BOOK, 1, spin, tilt)));
    for (const tilt of [1e-2, 1e-3, 1e-5]) expect((exact(tilt / 10) - exact(tilt)) / step).toBeCloseTo(1, 3);
    const measured = measureFlipInterval(BOOK, spin, 1e-4, H, 60)! - measureFlipInterval(BOOK, spin, 1e-3, H, 60)!;
    expect(measured / step).toBeCloseTo(1, 3);
    // λ is the simulated growth rate of a tiny tilt.
    let y = spinAbout(BOOK, 1, spin, 1e-6);
    const f = freeBodyDerivative(BOOK);
    const size = (s: number[]) => Math.hypot(s[0], s[2]);
    const run = (n: number) => {
      for (let i = 0; i < n; i++) y = rk4Step(f, 0, y, H);
      return size(y);
    };
    const a = run(960);
    const b = run(480);
    expect(Math.log(b / a) / 0.5 / Math.sqrt(tiltGrowthSquared(BOOK, 1, spin))).toBeCloseTo(1, 2);
  });

  it('doubling the spin halves the wait', () => {
    const a = flipInterval(BOOK, bodyOmega(spinAbout(BOOK, 1, 3, 0.02)));
    const b = flipInterval(BOOK, bodyOmega(spinAbout(BOOK, 1, 6, 0.02)));
    expect(a / b).toBeCloseTo(2, 12);
  });

  it('does not flip when two moments are equal', () => {
    const tile = blockMoments(1, 0.2, 0.2, 0.02);
    const sorted = [...tile].sort((x, z) => x - z) as Triple;
    expect(sorted[0]).toBeCloseTo(sorted[1], 14);
    expect(flipInterval([1, 1, 2], vec3(0.01, 1, 0))).toBe(Infinity);
    expect(measureFlipInterval([1, 1, 2], 6, 2 * DEG, 1 / 240, 60)).toBeNull();
    // With the other two equal there is only a slow roll, as slow as the tilt is small: no growth, so no flip.
    expect(Math.abs(tiltGrowthSquared([1, 2, 2], 1, 6))).toBe(0);
    const roll = (tilt: number) => flipInterval([1, 2, 2], bodyOmega(spinAbout([1, 2, 2], 1, 6, tilt)));
    expect(roll(0.01) / roll(0.02)).toBeCloseTo(2, 3);
    expect(measureFlipInterval([1, 2, 2], 6, 2 * DEG, 1 / 240, 60)! / roll(2 * DEG)).toBeCloseTo(1, 4);
  });

  it('with internal friction loses energy, keeps L in space, and ends about the greatest moment', () => {
    const size = length3(spaceMomentum(BOOK, spinAbout(BOOK, 0, 9, 3 * DEG)));
    const loss = 0.12 / size;
    const f = freeBodyDerivative(BOOK, loss);
    let y = spinAbout(BOOK, 0, 9, 3 * DEG);
    const L0 = spaceMomentum(BOOK, y);
    let energy = rotationalEnergy(BOOK, bodyOmega(y));
    for (let i = 0; i < 60 * 960; i++) {
      y = rk4Step(f, 0, y, H);
      const now = rotationalEnergy(BOOK, bodyOmega(y));
      expect(now).toBeLessThan(energy * (1 + 1e-12));
      energy = now;
    }
    expect(length3(sub3(spaceMomentum(BOOK, y), L0)) / size).toBeLessThan(1e-7);
    expect(Math.abs(y[2]) / length3(bodyOmega(y))).toBeGreaterThan(0.999);
    expect(energy / energyRange(BOOK, size)[0]).toBeCloseTo(1, 3);
  });

  it('a thrown plate wobbles at twice its spin for a small tilt', () => {
    const plate: Triple = [1, 1, 2];
    const spin = 5;
    for (const [tilt, digits] of [
      [0.5 * DEG, 3],
      [3 * DEG, 2],
    ]) {
      let y = spinAbout(plate, 2, spin, tilt);
      const f = freeBodyDerivative(plate);
      const L = length3(spaceMomentum(plate, y));
      // The symmetry axis circles L; count its azimuth.
      let azimuth = 0;
      let n = rotateBy(orientation(y), vec3(0, 0, 1));
      const T = 4;
      for (let i = 0; i < T * 960; i++) {
        y = rk4Step(f, 0, y, H);
        const next = rotateBy(orientation(y), vec3(0, 0, 1));
        azimuth += Math.atan2(n.x * next.y - n.y * next.x, n.x * next.x + n.y * next.y);
        n = next;
      }
      expect(azimuth / T / symmetricWobbleRate(plate[0], L)).toBeCloseTo(1, 6);
      expect(azimuth / T / y[2]).toBeCloseTo(2, digits);
    }
  });
});

describe('polhodes', () => {
  const I: Triple = [1, 1.8, 2.5];
  const L = 3;
  it('lie on the sphere and on the energy surface', () => {
    const [lo, hi] = energyRange(I, L);
    for (const f of [0.05, 0.3, 0.6, 0.9]) {
      const energy = lo + f * (hi - lo);
      for (const sign of [1, -1] as const)
        for (const p of polhode(I, L, energy, sign, 40)) {
          expect(length3(p)).toBeCloseTo(1, 10);
          const l = scale3(p, L);
          expect(0.5 * ((l.x * l.x) / I[0] + (l.y * l.y) / I[1] + (l.z * l.z) / I[2])).toBeCloseTo(energy, 9);
        }
    }
    const cross = (L * L) / (2 * I[1]);
    expect(polhodeAxis(I, L, cross)).toBe(1);
    expect(polhodeAxis(I, L, cross * 1.05)).toBe(0);
    expect(polhodeAxis(I, L, cross * 0.95)).toBe(2);
    for (const p of polhode(I, L, cross, -1, 40)) {
      const l = scale3(p, L);
      expect(0.5 * ((l.x * l.x) / I[0] + (l.y * l.y) / I[1] + (l.z * l.z) / I[2])).toBeCloseTo(cross, 9);
    }
  });

  it('a tumbling state stays on its curve to 1e-8 and goes right round it', () => {
    const [lo, hi] = energyRange(I, L);
    const energy = lo + 0.1 * (hi - lo);
    let y = stateOnPolhode(I, L, energy);
    const f = freeBodyDerivative(I);
    let turned = 0;
    let before = bodyMomentum(I, y);
    for (let i = 0; i < 20 * 960; i++) {
      y = rk4Step(f, 0, y, H);
      const l = bodyMomentum(I, y);
      turned += Math.atan2(before.x * l.y - before.y * l.x, before.x * l.x + before.y * l.y);
      before = l;
      if (i % 100 === 0) {
        expect(Math.abs(length3(l) - L)).toBeLessThan(1e-8);
        expect(Math.abs(rotationalEnergy(I, bodyOmega(y)) - energy)).toBeLessThan(1e-8);
      }
    }
    expect(Math.abs(turned)).toBeGreaterThan(2 * Math.PI);
  });

  it('shrink onto the stable axes at the ends of the energy range', () => {
    const [lo, hi] = energyRange(I, L);
    expect(hi).toBeGreaterThan(lo);
    for (const p of polhode(I, L, lo * 1.0001, 1, 20)) expect(p.z).toBeGreaterThan(0.99);
    for (const p of polhode(I, L, hi * 0.9999, -1, 20)) expect(p.x).toBeLessThan(-0.99);
  });
});

// ---------------------------------------------------------------------------

const TOP = discTop(0.5, 0.1, 0.08);

function runTop(top: Top, y0: number[], time: number, friction?: Parameters<typeof topDerivative>[1]) {
  const f = topDerivative(top, friction);
  const watch = newTopWatch(y0);
  let y = y0;
  for (let i = 0; i < Math.round(time / H); i++) {
    const next = rk4Step(f, 0, y, H);
    watchTop(watch, y, next, H);
    y = next;
  }
  return { y, watch };
}

describe('the heavy top', () => {
  it('moments: disc and wheel, with the parallel axis theorem for the pivot', () => {
    expect(TOP.axial).toBeCloseTo(0.0025, 12);
    expect(TOP.transverse).toBeCloseTo(0.00125 + 0.5 * 0.0064, 12);
    const wheel = wheelTop(2, 0.3, 0.2);
    expect(wheel.axial).toBeCloseTo(0.18, 12);
    expect(wheel.transverse).toBeCloseTo(0.09 + 0.08, 12);
  });

  it('torque is horizontal, perpendicular to the axis, of size mgl sin θ', () => {
    const y = releaseTop(TOP, 25 * DEG, 60);
    const tau = topTorque(TOP, y);
    expect(tau.z).toBe(0);
    expect(dot3(tau, topAxis(y))).toBeCloseTo(0, 12);
    expect(length3(tau)).toBeCloseTo(0.5 * G_EARTH * 0.08 * Math.sin(25 * DEG), 12);
  });

  it('release sets the spin and precession asked for', () => {
    const y = releaseTop(TOP, 25 * DEG, 60, 1.5);
    const n = topAxis(y);
    const w = topOmega(TOP, y);
    expect(dot3(w, n)).toBeCloseTo(60, 10);
    const swing = cross3(w, n);
    expect(swing.y).toBeCloseTo(1.5 * Math.sin(25 * DEG), 10);
    expect(swing.x).toBeCloseTo(0, 10);
  });

  it('precesses at mgl/(Iω) within 2%, and half as fast when the spin doubles', () => {
    const rates = [150, 300].map((spin) => {
      const { watch } = runTop(TOP, releaseTop(TOP, 25 * DEG, spin), 4);
      const rate = measuredPrecession(watch)!;
      expect(Math.abs(rate / fastPrecession(TOP, spin) - 1)).toBeLessThan(0.02);
      return rate;
    });
    expect(rates[0] / rates[1]).toBeCloseTo(2, 1);
    // The mass drops out: every term is proportional to it.
    expect(fastPrecession(discTop(2, 0.1, 0.08), 150)).toBeCloseTo(fastPrecession(TOP, 150), 12);
  });

  it('started at the steady rate it keeps its tilt, and the steady rate tends to the fast formula', () => {
    const spin = 70;
    const rate = steadyPrecession(TOP, 25 * DEG, spin)!;
    const { watch } = runTop(TOP, releaseTop(TOP, 25 * DEG, spin, rate), 5);
    expect(watch.maxTilt - watch.minTilt).toBeLessThan(1e-6);
    expect(measuredPrecession(watch)! / rate).toBeCloseTo(1, 6);
    expect(steadyPrecession(TOP, 25 * DEG, 3000)! / fastPrecession(TOP, 3000)).toBeCloseTo(1, 3);
    expect(steadyPrecession(TOP, 25 * DEG, 5)).toBeNull();
    // Horizontal axle: the fast formula is exact.
    expect(steadyPrecession(TOP, Math.PI / 2, spin)! / fastPrecession(TOP, spin)).toBeCloseTo(1, 12);
  });

  it('gyroscope: τ/(L sin θ) reduces to mgl/(Iω)', () => {
    const theta = 25 * DEG;
    const torque = TOP.mass * TOP.g * TOP.distance * Math.sin(theta);
    expect(gyroscopeRate(torque, TOP.axial * 90, theta)).toBeCloseTo(fastPrecession(TOP, 90), 12);
    expect(gyroscopeRate(3, 6)).toBeCloseTo(0.5, 14);
  });

  it('keeps energy and both angular momenta to 1e-8', () => {
    const y0 = releaseTop(TOP, 25 * DEG, 63, 0);
    const a = topConserved(TOP, y0);
    const { y } = runTop(TOP, y0, 20);
    const b = topConserved(TOP, y);
    expect(Math.abs(b.energy / a.energy - 1)).toBeLessThan(1e-8);
    expect(Math.abs(b.vertical / a.vertical - 1)).toBeLessThan(1e-8);
    expect(Math.abs(b.axial / a.axial - 1)).toBeLessThan(1e-8);
    expect(Math.abs(length3(topAxis(y)) - 1)).toBeLessThan(1e-8);
  });

  it('nods between the two tilts the conservation laws allow', () => {
    for (const [theta, spin, precession] of [
      [25, 63, 0],
      [25, 63, 6],
      [60, 40, -3],
      [90, 30, 0],
    ]) {
      const y0 = releaseTop(TOP, theta * DEG, spin, precession);
      const [lo, hi] = nutationLimits(TOP, y0);
      const { watch } = runTop(TOP, y0, 6);
      expect(watch.minTilt).toBeGreaterThan(lo - 1e-6);
      expect(watch.maxTilt).toBeLessThan(hi + 1e-6);
      // Sampled extremes sit within a fraction of a step of the turning points.
      expect(Math.abs(watch.minTilt - lo)).toBeLessThan(1e-4);
      expect(Math.abs(watch.maxTilt - hi)).toBeLessThan(1e-4);
    }
    const rest = nutationLimits(TOP, releaseTop(TOP, 25 * DEG, 63, 0));
    expect(rest[0]).toBeCloseTo(25 * DEG, 6);
  });

  it('turning points match to 1e-6 when the step is refined', () => {
    const y0 = releaseTop(TOP, 25 * DEG, 63, 0);
    const [, hi] = nutationLimits(TOP, y0);
    const f = topDerivative(TOP);
    let y = y0;
    let worst = 0;
    for (let i = 0; i < 4000; i++) {
      y = rk4Step(f, 0, y, 1e-4);
      worst = Math.max(worst, topTilt(y));
    }
    expect(Math.abs(worst - hi)).toBeLessThan(1e-6);
  });

  it('falls over when it is not spinning', () => {
    const { watch } = runTop(TOP, releaseTop(TOP, 10 * DEG, 0), 1);
    expect(watch.maxTilt).toBeGreaterThan(150 * DEG);
  });

  it('stands upright only above the sleeping spin', () => {
    const limit = sleepingSpin(TOP);
    const stand = (spin: number) => runTop(TOP, releaseTop(TOP, 0.2 * DEG, spin), 4).watch.maxTilt;
    expect(stand(1.1 * limit)).toBeLessThan(2 * DEG);
    expect(stand(0.9 * limit)).toBeGreaterThan(15 * DEG);
  });

  it('with friction a low, wide top rises, sleeps, and finally falls', () => {
    const top = discTop(0.5, 0.1, 0.04);
    const friction = { tip: 0.04, drag: 0.03, tipping: 0.3 };
    const spin = 12 * Math.PI;
    const y0 = releaseTop(top, 25 * DEG, spin, fastPrecession(top, spin));
    const rising = runTop(top, y0, 12, friction);
    expect(topTilt(rising.y)).toBeLessThan(1 * DEG);
    // Still above the sleeping spin, and losing energy all the while.
    expect(topConserved(top, rising.y).axial / top.axial).toBeGreaterThan(sleepingSpin(top));
    expect(topConserved(top, rising.y).energy).toBeLessThan(topConserved(top, y0).energy);
    const late = runTop(top, rising.y, 30, friction);
    expect(late.watch.maxTilt).toBeGreaterThan(90 * DEG);
    expect(length3(topMomentum(late.y))).toBeLessThan(length3(topMomentum(y0)));
  });

  it('a hanging wheel with only bearing drag sinks as its spin dies', () => {
    const wheel = wheelTop(2, 0.3, 0.2);
    const spin = 10 * Math.PI;
    const y0 = releaseTop(wheel, 90 * DEG, spin, fastPrecession(wheel, spin));
    const { y } = runTop(wheel, y0, 20, { tip: 0, drag: 0.05, tipping: 0.3 });
    expect(topTilt(y)).toBeGreaterThan(95 * DEG);
    expect(topConserved(wheel, y).axial).toBeLessThan(topConserved(wheel, y0).axial);
  });
});
