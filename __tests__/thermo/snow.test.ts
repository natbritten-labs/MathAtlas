import { describe, expect, it } from 'vitest';
import { K_B, R_GAS, ZERO_C } from '@/lib/thermo/constants';
import { MELTING_HEAT } from '@/lib/thermo/entropy';
import { depositionHeat, icePressure, joining } from '@/lib/thermo/snow-entropy';
import { climateAt, fold, ICE, SnowCrystal, type Climate } from '@/lib/thermo/snow-growth';

const GRAMS = 18.015;

describe('the entropy account of a freezing molecule', () => {
  it('has the measured vapour pressure of ice', () => {
    // Tables of saturation pressure over ice, Pa
    for (const [celsius, pressure] of [[0, 611.15], [-10, 259.9], [-15, 165.3], [-20, 103.2]]) {
      expect(icePressure(celsius + ZERO_C) / pressure).toBeCloseTo(1, 2);
    }
  });

  it('has the measured latent heat: melting and boiling away together', () => {
    // 2.501 MJ/kg to evaporate water at 0 °C, and the melting heat the lessons use
    const perKilogram = (depositionHeat(ZERO_C) / GRAMS) * 1000;
    expect(perKilogram / (2.501e6 + MELTING_HEAT)).toBeCloseTo(1, 2);
  });

  it('agrees with Clausius and Clapeyron, who get the heat from the slope of the pressure', () => {
    for (const T of [250, 258.15, 268]) {
      const slope = (Math.log(icePressure(T + 0.05)) - Math.log(icePressure(T - 0.05))) / 0.1;
      expect((R_GAS * T * T * slope) / depositionHeat(T)).toBeCloseTo(1, 2);
    }
  });

  it('agrees with absolute entropies built up from calorimetry', () => {
    // Standard tables: vapour 188.835 and water 69.95 J/(mol K) at 25 °C; heat capacities 33.6 and 75.4; melting 6007 J/mol
    const T = ZERO_C;
    const warm = Math.log(298.15 / T);
    const vapour = 188.835 - 33.6 * warm + R_GAS * Math.log(1e5 / icePressure(T));
    const ice = 69.95 - 75.4 * warm - 6007 / T;
    expect(-joining(0, 0).water * R_GAS).toBeCloseTo(vapour - ice, 0);
  });

  it('is about 24 k each way, and the total is the logarithm of the moisture', () => {
    const { heat, water, air, total } = joining(-15, 0.2);
    expect(heat).toBeCloseTo(8.48e-20, 21);
    expect(air).toBeCloseTo(23.8, 1);
    expect(air).toBeCloseTo(heat / (K_B * (ZERO_C - 15)), 6);
    expect(water).toBeLessThan(-23);
    expect(total).toBeCloseTo(water + air, 9);
    // Work needed to press an ideal vapour from balance to 1.2 times that, over kT
    let work = 0;
    for (let i = 0; i < 1000; i++) work += 0.2 / 1000 / (1 + (0.2 * (i + 0.5)) / 1000);
    expect(total).toBeCloseTo(work, 6);
    expect(joining(-15, 0).total).toBe(0);
    expect(joining(-15, -0.1).total).toBeLessThan(0);
  });
});

/** The rule of the paper once more, on the whole plane, cell by cell, with no use of symmetry */
function plainly(reach: number, c: Climate, steps: number) {
  const size = 2 * reach + 3;
  const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const key = (q: number, r: number) => (r + reach + 1) * size + q + reach + 1;
  const inside: [number, number][] = [];
  for (let r = -reach; r <= reach; r++) for (let q = -reach; q <= reach; q++) if (Math.abs(q + r) <= reach) inside.push([q, r]);
  const on = new Uint8Array(size * size);
  const wall = new Uint8Array(size * size).fill(1);
  const [a, b, d] = [new Float64Array(size * size), new Float64Array(size * size), new Float64Array(size * size)];
  let v = d;
  for (const [q, r] of inside) { wall[key(q, r)] = 0; v[key(q, r)] = c.rho; }
  on[key(0, 0)] = 1;
  a[key(0, 0)] = 1;
  v[key(0, 0)] = 0;
  for (let t = 0; t < steps; t++) {
    const next = new Float64Array(size * size);
    const edge: number[] = [];
    for (const [q, r] of inside) {
      const i = key(q, r);
      if (on[i]) continue;
      let sum = v[i];
      let touches = false;
      for (const [x, y] of ways) {
        const j = key(q + x, r + y);
        if (on[j]) touches = true;
        sum += on[j] || wall[j] ? v[i] : v[j];
      }
      next[i] = sum / 7;
      if (touches) edge.push(i);
    }
    v = next;
    for (const i of edge) { b[i] += (1 - c.kappa) * v[i]; a[i] += c.kappa * v[i]; v[i] = 0; }
    const joins = edge.filter((i) => {
      let [n, near] = [0, 0];
      for (const [x, y] of ways) { const j = i + y * size + x; if (on[j]) n++; else near += v[j]; }
      return n >= 4 || (n <= 2 && b[i] >= c.beta) || (n === 3 && (b[i] >= 1 || (near < c.theta && b[i] >= c.alpha)));
    });
    for (const i of joins) { on[i] = 1; a[i] += b[i]; b[i] = 0; }
    for (const i of edge) if (!on[i]) { v[i] += c.mu * b[i] + c.gamma * a[i]; b[i] *= 1 - c.mu; a[i] *= 1 - c.gamma; }
  }
  return { inside, key, on, ice: a, film: b, vapour: v };
}

/** Published settings, from the table in the paper's appendix */
const FERN: Climate = { rho: 0.64, beta: 1.6, alpha: 0.21, theta: 0.0205, kappa: 0.07, mu: 0.015, gamma: 0.00005 };
const PLATE: Climate = { rho: 0.8, beta: 2.6, alpha: 0.006, theta: 0.005, kappa: 0.05, mu: 0.015, gamma: 0.0001 };

function grow(climate: Climate, radius: number, most = 40_000) {
  const crystal = new SnowCrystal(Math.round(radius * 1.6), climate);
  while (crystal.radius < radius && crystal.steps < most) crystal.step();
  let ice = 0;
  crystal.each((q, r, i) => { if (crystal.kind[i] === ICE) ice += SnowCrystal.copies(q, r); });
  const full = 1 + 3 * crystal.radius * (crystal.radius + 1);
  return { crystal, filled: ice / full };
}

describe('the growth of a snow crystal', () => {
  it('folds the plane onto one twelfth of it', () => {
    const count = new Map<string, number>();
    for (let r = -9; r <= 9; r++) for (let q = -9; q <= 9; q++) {
      if (Math.abs(q + r) > 9) continue;
      const [a, b] = fold(q, r);
      expect(a >= b && b >= 0).toBe(true);
      // A mirror image is as far from the middle
      expect(a * a + a * b + b * b).toBe(q * q + q * r + r * r);
      count.set(`${a},${b}`, (count.get(`${a},${b}`) ?? 0) + 1);
    }
    for (const [cell, n] of count) { const [a, b] = cell.split(',').map(Number); expect(n).toBe(SnowCrystal.copies(a, b)); }
  });

  it.each([['fern', FERN], ['plate', PLATE]])('grows the same %s as the rule applied to the whole plane, which keeps its six arms', (_, climate) => {
    const crystal = new SnowCrystal(34, climate, false);
    for (let i = 0; i < 420; i++) crystal.step();
    const whole = plainly(34, climate, 420);
    expect(crystal.radius).toBeGreaterThan(8);
    let worst = 0;
    for (const [q, r] of whole.inside) {
      const [i, k] = [crystal.at(...fold(q, r)), whole.key(q, r)];
      if ((crystal.kind[i] === ICE) !== (whole.on[k] === 1)) worst = 1;
      worst = Math.max(worst, Math.abs(crystal.ice[i] - whole.ice[k]), Math.abs(crystal.film[i] - whole.film[k]), Math.abs(crystal.vapour[i] - whole.vapour[k]));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('neither makes nor loses water in a closed box', () => {
    const crystal = new SnowCrystal(60, FERN, false);
    const before = crystal.water();
    expect(before).toBeCloseTo(1 + 0.64 * 3 * 60 * 61, 6);
    for (let i = 0; i < 1500; i++) crystal.step();
    expect(crystal.radius).toBeGreaterThan(20);
    expect(crystal.water() / before).toBeCloseTo(1, 10);
  });

  it('gives back as meltwater all the ice and film there was', () => {
    const { crystal } = grow(FERN, 40);
    let solid = 0;
    crystal.each((q, r, i) => { solid += SnowCrystal.copies(q, r) * (crystal.ice[i] + crystal.film[i]); });
    let water = 0;
    for (let i = 0; i < 60; i++) water += crystal.thaw(0.02);
    expect(crystal.radius).toBe(0);
    expect(crystal.kind[crystal.at(0, 0)]).not.toBe(ICE);
    expect(water / solid).toBeCloseTo(1, 6);
  });

  it('melts back in one piece, and keeps shrinking', () => {
    const { crystal } = grow(climateAt(-15, 0.24), 70);
    const count = () => { let n = 0; crystal.each((_, __, i) => { if (crystal.kind[i] === ICE) n++; }); return n; };
    let last = count();
    for (let k = 0; k < 18; k++) {
      crystal.thaw(0.05);
      const seen = new Set([crystal.at(0, 0)]);
      for (const i of seen) {
        const [q, r] = crystal.placeOf(i);
        for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]) {
          const [a, b] = fold(q + x, r + y);
          if (a + b <= crystal.reach && crystal.kind[crystal.at(a, b)] === ICE) seen.add(crystal.at(a, b));
        }
      }
      expect(seen.size).toBe(count());
      expect(seen.size).toBeLessThanOrEqual(last);
      last = seen.size;
    }
    expect(last).toBeGreaterThan(0);
  });

  it('knows how deep in the ice a cell lies, by the nearest open side', () => {
    const { crystal } = grow(climateAt(-15, 0.24), 40);
    const depth = new Uint8Array(crystal.kind.length);
    crystal.depths(depth, 5);
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    crystal.each((q, r, i) => {
      if (q + r >= 45) return;
      const around = ways.map(([x, y]) => depth[crystal.at(...fold(q + x, r + y))]);
      expect(depth[i]).toBe(crystal.kind[i] === ICE ? Math.min(5, 1 + Math.min(...around)) : 0);
    });
  });

  it('grows full plates in dry air, and open branches in moist air near −15 °C only', () => {
    const dry = grow(climateAt(-15, 0.04), 40);
    const star = grow(climateAt(-15, 0.28), 90);
    const colder = grow(climateAt(-19.5, 0.12), 60);
    expect(dry.filled).toBeGreaterThan(0.9);
    expect(colder.filled).toBeGreaterThan(0.9);
    expect(star.crystal.radius).toBe(90);
    expect(star.filled).toBeLessThan(0.62);
  });

  it('branches more the moister the air is, and grows faster', () => {
    const [less, more] = [0.1, 0.28].map((excess) => grow(climateAt(-15, excess), 80));
    expect(more.filled).toBeLessThan(less.filled);
    expect(more.crystal.steps).toBeLessThan(less.crystal.steps);
  });
});
