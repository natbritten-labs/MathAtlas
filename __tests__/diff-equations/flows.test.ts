import { describe, expect, it } from 'vitest';
import { basins, bowlLevel, brusselator, chance, crowdLaw, crowdTurns, epidemic, farRests, finalSize, herd, HUNT, huntHeight, huntLaw, huntRest, naturalBowl, onDisc, patrol, rivals, settledLoop, toggle, vanDerPol } from '@/lib/diff-equations/flows';
import { cartEnergy, cartLinear, cartStep, CART, characteristic, droneRoots, droneStep, fallRate, feedbackRoots, kapitzaHertz, lateRoot, lateStep, pivotHolds, pivotStep, placeRoots, polyRoots, type State4 } from '@/lib/diff-equations/balance';
import { firstSwing, fluid, lorenzRun, lorenzStep, nextHit, R_HOPF, R_LOOP, rolls, sides, UNDECIDED, hull, skewFrom, skewStep, sureStep, type Box3, type V3 } from '@/lib/diff-equations/lorenz';
import { chaseStep, hareRun, jacobi, orbitEnergy, orbitStep, startOrbit, voyage, type Orbiter } from '@/lib/diff-equations/orbits';
import { pathFrom, step2, type Law2 } from '@/lib/diff-equations/plane';
import { lottery } from '@/lib/diff-equations/solve';

describe('populations', () => {
  it('foxes and rabbits keep their height, and their averages are the balance', () => {
    const law = huntLaw(HUNT);
    let [x, y] = [6, 1];
    const v = huntHeight(HUNT, x, y);
    let [sx, sy, n] = [0, 0, 0];
    let turns = 0;
    while (turns < 1) {
      const [u, w] = step2(law, x, y, 0.001);
      if (y < 1 && w >= 1 && x > 3) turns++;
      [x, y] = [u, w];
      sx += x;
      sy += y;
      n++;
    }
    expect(huntHeight(HUNT, x, y)).toBeCloseTo(v, 9);
    expect(sx / n).toBeCloseTo(huntRest(HUNT)[0], 2);
    expect(sy / n).toBeCloseTo(huntRest(HUNT)[1], 2);
  });
  it('fishing raises the prey and lowers the predators', () => {
    const [a, b] = [huntRest(HUNT), huntRest({ ...HUNT, e: 0.2 })];
    expect(b[0]).toBeGreaterThan(a[0]);
    expect(b[1]).toBeLessThan(a[1]);
  });
  it('chance agrees with the equation when there are many animals', () => {
    const s = { rabbits: 60000, foxes: 10000, time: 0 };
    chance(s, HUNT, 10000, 1, lottery(4), 1e7);
    const [x, y] = pathFrom(huntLaw(HUNT), 6, 1, 1, { x0: 0, x1: 20, y0: 0, y1: 20 }, 1e5, 1e-4).at(-1)!;
    expect(s.rabbits / 10000 / x).toBeCloseTo(1, 1);
    expect(s.foxes / 10000 / y).toBeCloseTo(1, 1);
    const none = { rabbits: 0, foxes: 0, time: 0 };
    chance(none, HUNT, 10, 5, lottery(1));
    expect(none.time).toBe(5);
  });
  it('the crowded model turns to circling at the right richness', () => {
    const K = crowdTurns();
    const rest = 0.4 / 0.6;
    const y = (k: number) => (1 - rest / k) * (1 + rest);
    expect(settledLoop(crowdLaw(K * 0.9), rest + 0.1, y(K * 0.9), 0.02, 900, [rest, y(K * 0.9)])).toBeNull();
    expect(settledLoop(crowdLaw(K * 1.3), rest + 0.1, y(K * 1.3), 0.02, 900, [rest, y(K * 1.3)])).not.toBeNull();
  });
  it('an epidemic ends at the size that the equation for it says', () => {
    for (const R of [1.5, 3, 12]) {
      const e = epidemic(R, 7, () => 1, 900, { seed: 1e-6 });
      expect(e.r.at(-1)).toBeCloseTo(finalSize(R), 3);
      expect(Math.max(...e.i)).toBeCloseTo(1 - (1 + Math.log(R)) / R, 1);
    }
    expect(finalSize(0.9)).toBe(0);
    // No measure that ends can leave fewer untouched than… more untouched than 1/R₀, unless the disease is gone.
    const held = epidemic(3, 7, (d) => (d > 20 && d < 200 ? 0.3 : 1), 2000);
    expect(held.s.at(-1)).toBeLessThanOrEqual(1 / 3 + 1e-6);
    expect(herd(4)).toBe(0.75);
  });
});
describe('portraits', () => {
  it('van der Pol’s loop has the known period and height', () => {
    const l = settledLoop(vanDerPol(1), 0.5, 0)!;
    expect(l.period).toBeCloseTo(6.6633, 2);
    expect(Math.max(...l.loop.map((p) => p[0]))).toBeCloseTo(2.0086, 2);
    expect(settledLoop((x, y) => [y - 0.3 * x, -x - 0.3 * y], 1, 0)).toBeNull();
  });
  it('the chemical clock starts at b = 1 + a²', () => {
    expect(settledLoop(brusselator(1, 1.8), 1.2, 1.8, 0.02, 400, [1, 1.8])).toBeNull();
    expect(settledLoop(brusselator(1, 2.3), 1.2, 2.3, 0.02, 400, [1, 2.3])).not.toBeNull();
  });
  it('a good fence is found good and a bad one bad', () => {
    const swirl: Law2 = (x, y) => [x - y - x * (x * x + y * y), x + y - y * (x * x + y * y)];
    const ring = (r: number) => Array.from({ length: 12 }, (_, i) => [r * Math.cos((i * Math.PI) / 6), r * Math.sin((i * Math.PI) / 6)] as const);
    expect(patrol(swirl, ring(1.6)).every((g) => g.inward > 0)).toBe(true);
    expect(patrol(swirl, ring(0.4), false).every((g) => g.inward > 0)).toBe(true);
    expect(patrol(swirl, ring(0.6)).some((g) => g.inward < 0)).toBe(true);
  });
  it('bowls hold what they promise', () => {
    const law: Law2 = (x, y) => [-x + y * y * x, -y];
    const P = naturalBowl([-1, 0, 0, -1])!;
    expect(P).toEqual([0.5, 0, 0.5]);
    const Q = naturalBowl([-1, 2, -3, -0.5])!;
    // AᵀP + PA = −1, checked entry by entry.
    expect(2 * (-1 * Q[0] + -3 * Q[1])).toBeCloseTo(-1, 12);
    expect(2 * (2 * Q[1] + -0.5 * Q[2])).toBeCloseTo(-1, 12);
    expect(-1 * Q[1] + -3 * Q[2] + 2 * Q[0] + -0.5 * Q[1]).toBeCloseTo(0, 12);
    const { level } = bowlLevel(law, P, 5);
    expect(level).toBeGreaterThan(0.5);
    for (let k = 0; k < 24; k++) {
      const r = Math.sqrt(level / 0.5) * 0.98;
      const end = pathFrom(law, r * Math.cos(k), r * Math.sin(k), 30, { x0: -9, x1: 9, y0: -9, y1: 9 }).at(-1)!;
      expect(Math.hypot(...end)).toBeLessThan(1e-3);
    }
    expect(bowlLevel(law, [1, 2, 1], 5).level).toBe(0);
    expect(naturalBowl([1, 0, 0, -3])).toBeNull();
  });
  it('sees infinity', () => {
    const f = farRests((x, y) => [x, -y], 1)!;
    expect(f.map((r) => Math.round((r.angle * 180) / Math.PI))).toEqual([90, 180, 270, 0].sort((a, b) => (a || 360) - (b || 360)));
    expect(f.filter((r) => r.pulls).length).toBe(2);
    expect(farRests((x, y) => [-y, x], 1)).toEqual([]);
    expect(farRests((x, y) => [x, y], 1)).toBeNull();
    const [a, b] = onDisc((x, y) => [-y, x], 1)(0.5, 0);
    expect(a).toBeCloseTo(0);
    expect(b).toBeCloseTo(0.5);
  });
  it('switches and rivals have two homes', () => {
    const t = toggle(4, 2);
    expect(pathFrom(t, 3, 1, 60, { x0: 0, x1: 5, y0: 0, y1: 5 }).at(-1)![0]).toBeGreaterThan(3);
    expect(pathFrom(t, 1, 3, 60, { x0: 0, x1: 5, y0: 0, y1: 5 }).at(-1)![1]).toBeGreaterThan(3);
    let b: Uint8Array = new Uint8Array();
    for (const v of basins(rivals(1.5, 1.4), { x0: 0, x1: 1.2, y0: 0, y1: 1.2 }, 12, 12, [[1, 0], [0, 1]], 80)) b = v;
    expect(new Set(b)).toEqual(new Set([0, 1]));
  });
});
describe('balance', () => {
  it('the broom keeps its energy, and falls at the rate its equation says', () => {
    let s: State4 = [0, 0.3, 0.2, 0];
    const e = cartEnergy(CART, s);
    for (let i = 0; i < 3000; i++) s = cartStep(CART, s, 0, 0.001);
    expect(cartEnergy(CART, s)).toBeCloseTo(e, 7);
    let q: State4 = [0, 0, 1e-6, 0];
    for (let i = 0; i < 1500; i++) q = cartStep(CART, q, 0, 0.001);
    expect(q[2] / 1e-6 / Math.cosh(1.5 * fallRate(CART))).toBeCloseTo(1, 5);
  });
  it('puts the eigenvalues where it was told', () => {
    const K = placeRoots(CART, [[-2, 1], [-3, 0.5]]);
    const r = feedbackRoots(CART, K);
    expect(r.map(([a]) => Math.round(a * 1e4) / 1e4)).toEqual([-3, -3, -2, -2]);
    let s: State4 = [1, 0, 0.3, 0];
    for (let i = 0; i < 8000; i++) s = cartStep(CART, s, -K.reduce((a, k, j) => a + k * s[j], 0), 0.001);
    expect(Math.max(...s.map(Math.abs))).toBeLessThan(1e-3);
    expect(characteristic(cartLinear(CART).A)[1]).toBeCloseTo(-(fallRate(CART) ** 2), 10);
    expect(polyRoots([-6, 11, -6]).map(([a]) => Math.round(a * 1e6) / 1e6)).toEqual([1, 2, 3]);
  });
  it('the shaking pivot holds just above Kapitza’s beat', () => {
    const p = { l: 0.2, a: 0.01, loss: 0.5 };
    const f = kapitzaHertz(p.l, p.a);
    expect(pivotHolds({ ...p, hertz: f * 1.1 }).holds).toBe(true);
    expect(pivotHolds({ ...p, hertz: f * 0.9 }).holds).toBe(false);
    let [th, w] = [0.2, 0];
    const h = 1 / (f * 1.4) / 60;
    for (let i = 0; i * h < 12; i++) [th, w] = pivotStep({ ...p, hertz: f * 1.4 }, th, w, i * h, h);
    expect(Math.abs(th)).toBeLessThan(0.05);
  });
  it('the drone sags without a sum and not with one', () => {
    const fly = (i: number) => {
      let s = { y: 1, v: 0, lift: 9.81, sum: 0 };
      for (let k = 0; k < 40000; k++) s = droneStep(s, 1, { p: 4, i, d: 3 }, 2, 0.002);
      return s.y;
    };
    expect(fly(0)).toBeCloseTo(0.5, 3);
    expect(fly(1.5)).toBeCloseTo(1, 3);
    expect(droneRoots({ p: 4, i: 1.5, d: 3 }).every(([a]) => a < 0)).toBe(true);
    expect(droneRoots({ p: 30, i: 0, d: 1 }).some(([a]) => a > 0)).toBe(true);
  });
  it('a late answer swings for ever at kτ = π/2', () => {
    expect(lateRoot(Math.PI / 2, 1)[0]).toBeCloseTo(0, 8);
    expect(lateRoot(1.4, 1)[0]).toBeLessThan(0);
    expect(lateRoot(1.7, 1)[0]).toBeGreaterThan(0);
    expect(lateRoot(0.2, 1)[1]).toBe(0);
    expect(lateRoot(0.5, 1)[1]).toBeGreaterThan(0);
    const [a, b] = lateRoot(1.2, 1);
    // s + k e^{−s} = 0
    expect(a + 1.2 * Math.exp(-a) * Math.cos(b)).toBeCloseTo(0, 9);
    expect(b - 1.2 * Math.exp(-a) * Math.sin(b)).toBeCloseTo(0, 9);
    const past = [1];
    for (let i = 0; i < 100; i++) lateStep(past, 0.8, 1, 0.01);
    expect(past.at(-1)).toBeCloseTo(0.2, 10); // 1 − 0.8 t while the past is flat
    for (let i = 0; i < 100; i++) lateStep(past, 0.8, 1, 0.01);
    expect(past.at(-1)).toBeCloseTo(1 - 0.8 * 2 + (0.64 * 1) / 2, 9);
  });
});
describe('Lorenz', () => {
  it('has the published thresholds', () => {
    expect(R_HOPF).toBeCloseTo(24.7368, 4);
    let [lo, hi] = [10, 18];
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (firstSwing(m) > 0) lo = m;
      else hi = m;
    }
    expect(lo).toBeCloseTo(R_LOOP, 2);
    expect(rolls(0.5)).toEqual([]);
  });
  it('warm fluid rises, plates stay at their temperatures, and nothing flows through them', () => {
    const s: V3 = [5, 6, 20];
    expect(fluid(28, s, 0.3, 0).heat).toBeCloseTo(1, 12);
    expect(fluid(28, s, 0.3, 1).heat).toBeCloseTo(0, 12);
    expect(fluid(28, s, 0.3, 1).w).toBeCloseTo(0, 12);
    const [a, b] = [fluid(28, s, 0, 0.5), fluid(28, s, Math.SQRT2, 0.5)];
    expect(a.w).toBeGreaterThan(0);
    expect(a.heat).toBeGreaterThan(b.heat);
  });
  it('sure boxes hold every path that starts inside', () => {
    let q: Box3 = [[1, 1.01], [1, 1.01], [20, 20.01]];
    const rnd = lottery(9);
    const pts = Array.from({ length: 40 }, (): V3 => [1 + 0.01 * rnd(), 1 + 0.01 * rnd(), 20 + 0.01 * rnd()]);
    let k3 = skewFrom(q);
    for (let k = 1; k <= 100; k++) {
      k3 = skewStep(k3, 0.01)!;
      const u = hull(k3);
      for (const p of pts) lorenzRun(28, p, 0.001, 10 * k).forEach((v, i) => {
        expect(v).toBeGreaterThanOrEqual(u[i][0]);
        expect(v).toBeLessThanOrEqual(u[i][1]);
      });
    }
    expect(Math.max(...hull(k3).map(([a, b]) => b - a))).toBeLessThan(0.5);
    for (let k = 1; k <= 12; k++) {
      q = sureStep(q, 0.01)!;
      for (const p of pts) lorenzRun(28, p, 0.001, 10 * k).forEach((v, i) => {
        expect(v).toBeGreaterThanOrEqual(q[i][0]);
        expect(v).toBeLessThanOrEqual(q[i][1]);
      });
    }
    expect(sureStep([[1, 900], [1, 900], [0, 900]], 0.5)).toBeNull();
  });
  it('comes back to the sheet', () => {
    const h = nextHit(28, 5, 6)!;
    let s: V3 = [5, 6, 27];
    for (let i = 0; i < 4000; i++) s = lorenzStep(28, s, h.time / 4000);
    expect(s[0]).toBeCloseTo(h.x, 5);
    expect(s[2]).toBeCloseTo(27, 5);
  });
});
describe('orbits', () => {
  it.each([['euler', 1], ['twisted', 1], ['leapfrog', 2], ['rk4', 4]] as [Orbiter, number][])('%s has its order', (how, p) => {
    const err = (n: number) => {
      const s = startOrbit(0.2);
      for (let i = 0; i < n; i++) orbitStep(how, s, 0.5 / n);
      return Math.hypot(s[0] + 0.8, s[1]);
    };
    expect(Math.log2(err(p * p === 16 ? 200 : 2000) / err(p * p === 16 ? 400 : 4000))).toBeCloseTo(p, 0);
  });
  it('leapfrog keeps its energy for a thousand years, Runge–Kutta loses it slowly', () => {
    const drift = (how: Orbiter, n: number, years: number) => {
      const s = startOrbit(0.2);
      const e = orbitEnergy(s);
      for (let i = 0; i < n * years; i++) orbitStep(how, s, 1 / n);
      return (orbitEnergy(s) - e) / Math.abs(e);
    };
    expect(Math.abs(drift('leapfrog', 60, 1000))).toBeLessThan(0.02);
    expect(Math.abs(drift('leapfrog', 60, 1000))).toBeLessThan(Math.abs(drift('rk4', 60 / 4, 60)));
  });
  it('a flight keeps Jacobi’s number', () => {
    const v = voyage(39.5, 0.05, 1.6, 6);
    const c = v.run.t.map((t, i) => jacobi(t, v.run.y[i], 1.6));
    expect(Math.max(...c) - Math.min(...c)).toBeLessThan(1e-4);
    expect(v.run.end).toBe('done');
  });
  it('the hare gets as far as Bouguer said', () => {
    let dog: readonly [number, number] = [0, 0];
    const h = 1e-4;
    let t = 0;
    while (Math.hypot(1 - dog[0], 0.6 * t - dog[1]) > 1e-3) {
      dog = chaseStep(dog, [1, 0.6 * t], 1, h);
      t += h;
    }
    expect(0.6 * t).toBeCloseTo(hareRun(1, 0.6), 2);
  });
});

describe('which steady roll wins', () => {
  it('agrees with long runs, also close to where the rolls give way', () => {
    for (const r of [2, 10, 15, 22, 24.4]) {
      const n = 14;
      const run = sides(r, 25, n, 40, 0.01);
      let q = run.next();
      while (!q.done) q = run.next();
      let seen = 0;
      q.value.map.forEach((v, i) => {
        // After a long wander the last digit of the start decides, so only the quicker ones can be compared.
        if (v === UNDECIDED || i % 5 || v % 128 > 55) return;
        seen++;
        const start: V3 = [-25 + ((i % n) + 0.5) * (50 / n), 25 - (Math.floor(i / n) + 0.5) * (50 / n), r - 1];
        let s = start;
        const until = ((v % 128) * 40) / 100 + 60;
        for (let t = 0; t < until; t += 0.01) s = lorenzStep(r, s, 0.01);
        const [a, b] = rolls(r);
        const end = v < 128 ? a : b;
        expect(Math.hypot(s[0] - end[0], s[1] - end[1])).toBeLessThan(1.5);
      });
      if (r < 20) expect(seen).toBeGreaterThan(20);
    }
    const none = sides(28, 25, 6, 40, 0.01).next();
    expect(none.done && none.value.map.every((v) => v === UNDECIDED)).toBe(true);
  });
});
