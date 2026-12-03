import { describe, expect, it, vi } from 'vitest';
import {
  BOND,
  CUTOFF,
  R_MIN,
  addDistances,
  areaMove,
  createDistances,
  createLJ,
  createRamp,
  crystal,
  crystalEnergy,
  elongation,
  fadeDistances,
  filledCrystal,
  forces,
  isHexagon,
  kinetic,
  ljTemperature,
  localOrder,
  localRadial,
  outlineExcess,
  pairEnergy,
  pairForce,
  RAMP_POINTS,
  radial,
  rampBlock,
  rampTemperature,
  rectangleOverlap,
  scattered,
  setAttraction,
  setWidth,
  stepLJ,
  totalEnergy,
  virialPressure,
  wallPressure,
} from '@/lib/thermo/lennard-jones';

vi.setConfig({ testTimeout: 30_000 });

describe('the pair potential', () => {
  it('has force minus the slope of the energy, at every distance, and both vanish at the cut-off', () => {
    for (const attraction of [true, false]) {
      for (const r of [0.3, 0.55, 0.7, 0.9, 1, 1.05, 1.1, 1.2, 1.5, 2, 2.9, 3.4]) {
        const h = 1e-5;
        const slope = (pairEnergy(r + h, attraction) - pairEnergy(r - h, attraction)) / (2 * h);
        expect(pairForce(r, attraction)).toBeCloseTo(-slope, 4);
      }
    }
    expect(pairEnergy(CUTOFF - 1e-6)).toBeCloseTo(0, 8);
    expect(pairForce(CUTOFF - 1e-6)).toBeCloseTo(0, 6);
    expect(pairEnergy(R_MIN - 1e-6, false)).toBeCloseTo(0, 8);
  });

  it('is deepest near 2^{1/6}, about 1 deep, and only repels without attraction', () => {
    expect(pairEnergy(R_MIN)).toBeGreaterThan(-1);
    expect(pairEnergy(R_MIN)).toBeLessThan(-0.97);
    for (let r = 0.8; r < 4; r += 0.05) {
      expect(pairEnergy(r, false)).toBeGreaterThanOrEqual(0);
      expect(pairForce(r, false)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('the dynamics', () => {
  it('conserves energy to better than one part in 10⁴, and momentum, over a long isolated run', () => {
    const s = createLJ({ ...filledCrystal(10, 6), temperature: 0.6, friction: 0 });
    stepLJ(s, 1000);
    const e = totalEnergy(s);
    let worst = 0;
    for (let i = 0; i < 100; i++) {
      stepLJ(s, 100);
      worst = Math.max(worst, Math.abs(totalEnergy(s) / e - 1));
    }
    expect(worst).toBeLessThan(1e-4);
    expect(s.vx.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 8);
    expect(s.vy.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 8);
  });

  it('conserves energy in a walled box under gravity with a finger in it', () => {
    const s = createLJ({ positions: crystal(100, 10, 10), width: 20, height: 20, periodic: false, gravity: 0.05, temperature: 0.5, friction: 0 });
    s.finger = { x: 4, y: 10 };
    forces(s);
    stepLJ(s, 500);
    const e = totalEnergy(s);
    for (let i = 0; i < 40; i++) stepLJ(s, 100);
    expect(Math.abs(totalEnergy(s) - e) / 100).toBeLessThan(2e-3);
    for (let i = 0; i < s.n; i++) {
      expect(s.x[i]).toBeGreaterThan(0.5);
      expect(s.x[i]).toBeLessThan(19.5);
      expect(s.y[i]).toBeGreaterThan(0.5);
    }
  });

  it('gives each particle the slope of the total energy as its force', () => {
    const s = createLJ({ positions: scattered(60, 12, 12, 4), width: 12, height: 12, periodic: false, gravity: 0.1, temperature: 0.3, friction: 1 });
    stepLJ(s, 200);
    s.finger = { x: 6, y: 6 };
    const potential = () => {
      forces(s);
      return totalEnergy(s) - kinetic(s);
    };
    for (const i of [0, 7, 31]) {
      const at = s.x[i];
      const h = 1e-5;
      s.x[i] = at + h;
      const up = potential();
      s.x[i] = at - h;
      const down = potential();
      s.x[i] = at;
      forces(s);
      expect(s.fx[i]).toBeCloseTo(-(up - down) / (2 * h), 3);
    }
  });

  it('builds the same forces with the neighbour list as without', () => {
    const s = createLJ({ positions: scattered(150, 22, 18, 9, 0), width: 22, height: 18, temperature: 0.8, friction: 1 });
    stepLJ(s, 333);
    let sum = 0;
    for (let i = 0; i < s.n; i++) {
      for (let j = 0; j < i; j++) {
        let dx = s.x[i] - s.x[j];
        let dy = s.y[i] - s.y[j];
        dx -= s.width * Math.round(dx / s.width);
        dy -= s.height * Math.round(dy / s.height);
        sum += pairEnergy(Math.hypot(dx, dy));
      }
    }
    expect(s.pairSum).toBeCloseTo(sum, 8);
  });

  it('is held at the bath’s temperature, to 3%', () => {
    const s = createLJ({ positions: crystal(120, 10, 10), width: 20, height: 20, temperature: 0.2, friction: 1, seed: 5 });
    s.temperature = 0.7;
    stepLJ(s, 4000);
    let sum = 0;
    for (let i = 0; i < 400; i++) {
      stepLJ(s, 20);
      sum += ljTemperature(s);
    }
    expect(Math.abs(sum / 400 / 0.7 - 1)).toBeLessThan(0.03);
  });
});

describe('pressure', () => {
  const average = (f: () => void, g: () => number, m: number) => {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      f();
      sum += g();
    }
    return sum / m;
  };

  it('is nearly that of an ideal gas when hot and thin, a little below it because of the stickiness', () => {
    const s = createLJ({ positions: scattered(60, 70, 70, 2, 0), width: 70, height: 70, temperature: 1.5, friction: 0.5, seed: 8 });
    stepLJ(s, 2000);
    const p = average(() => stepLJ(s, 10), () => virialPressure(s), 1500);
    const ideal = (60 * 1.5) / 4900;
    expect(p / ideal).toBeGreaterThan(0.93);
    expect(p / ideal).toBeLessThan(1.03);
  });

  it('measured from the pairs agrees with the push on real walls', { timeout: 120_000 }, () => {
    // One run's ratio scatters by 5.4% (40 seeds, mean 1.001 ± 0.008), so four are averaged.
    const ratio = (seed: number) => {
      const walled = createLJ({ positions: scattered(150, 25, 25, 3), width: 25, height: 25, periodic: false, temperature: 1.2, friction: 1, seed });
      stepLJ(walled, 3000);
      let inside = 0;
      let samples = 0;
      const p = average(
        () => {
          stepLJ(walled, 10);
          for (let i = 0; i < walled.n; i++) if (Math.abs(walled.x[i] - 12.5) < 7.5 && Math.abs(walled.y[i] - 12.5) < 7.5) inside++;
          samples++;
        },
        () => wallPressure(walled),
        4000,
      );
      const density = inside / samples / 225;
      const side = Math.sqrt(150 / density);
      const open = createLJ({ positions: scattered(150, side, side, 3, 0), width: side, height: side, temperature: 1.2, friction: 1, seed: seed + 2 });
      stepLJ(open, 3000);
      return p / average(() => stepLJ(open, 10), () => virialPressure(open), 4000);
    };
    const ratios = [4, 14, 24, 34].map(ratio);
    expect(Math.abs(ratios.reduce((a, b) => a + b) / ratios.length - 1)).toBeLessThan(0.12);
  });

  it('at constant pressure a thin gas takes the area NkT/P, and a crystal stays dense', () => {
    const gas = createLJ({ positions: scattered(60, 50, 50, 2, 0), width: 50, height: 50, temperature: 1.5, friction: 1, seed: 3 });
    for (let i = 0; i < 400; i++) {
      stepLJ(gas, 5);
      areaMove(gas, 0.02, 4e4);
    }
    const area = average(
      () => {
        stepLJ(gas, 5);
        areaMove(gas, 0.02, 4e4);
      },
      () => gas.width * gas.height,
      3000,
    );
    // The second virial coefficient takes a few per cent off.
    expect(area / ((61 * 1.5) / 0.02)).toBeGreaterThan(0.85);
    expect(area / ((61 * 1.5) / 0.02)).toBeLessThan(1.08);
    const solid = createLJ({ ...filledCrystal(8, 5), temperature: 0.2, friction: 1 });
    for (let i = 0; i < 300; i++) {
      stepLJ(solid, 5);
      areaMove(solid, 0.02);
    }
    expect(solid.n / (solid.width * solid.height)).toBeGreaterThan(0.85);
    // A rejected move puts everything back.
    const before = [solid.width, solid.pairSum, solid.x[3]];
    expect(areaMove(solid, 0.02, 1)).toBe(false);
    expect([solid.width, solid.pairSum, solid.x[3]]).toEqual(before);
  });
});

describe('structure', () => {
  it('a crystal has shells at 1, √3 and 2 spacings, six neighbours each and perfect order', () => {
    const a = 1.115;
    const { positions, width, height } = filledCrystal(14, 8, a);
    const s = createLJ({ positions, width, height, temperature: 0, friction: 1 });
    const o = localOrder(s);
    expect(o.global).toBeCloseTo(1, 10);
    expect(o.hexagons).toBe(1);
    expect(isHexagon(o, 5)).toBe(true);
    expect(o.largest).toBe(s.n);
    expect([...o.neighbours].every((m) => m === 6)).toBe(true);
    const d = createDistances(3, 300);
    addDistances(d, s);
    const g = radial(d);
    const shells = [1, Math.sqrt(3), 2, Math.sqrt(7)];
    const peaks = g.filter(([, v]) => v > 1).map(([r]) => r);
    for (const r of peaks) expect(Math.min(...shells.map((k) => Math.abs(r - k * a)))).toBeLessThan(0.011);
    for (const k of shells) expect(Math.min(...peaks.map((r) => Math.abs(r - k * a)))).toBeLessThan(0.011);
  });

  it('a warm crystal keeps its peaks, and melting lowers the order', () => {
    const { positions, width, height } = filledCrystal(12, 7);
    const s = createLJ({ positions, width, height, temperature: 0.2, friction: 1, seed: 2 });
    stepLJ(s, 1500);
    const cold = localOrder(s);
    expect(cold.global).toBeGreaterThan(0.85);
    // Give it room, so that it can melt.
    const hot = createLJ({ positions: crystal(150, 11, 11), width: 22, height: 22, temperature: 0.47, friction: 1, seed: 2 });
    stepLJ(hot, 8000);
    const melted = localOrder(hot);
    expect(melted.global).toBeLessThan(0.5);
    expect(melted.hexagons).toBeLessThan(cold.hexagons - 0.2);
  });

  it('a hot gas is flat beyond the core, whatever the walls cut off', () => {
    const s = createLJ({ positions: scattered(120, 40, 40, 2), width: 40, height: 40, periodic: false, temperature: 3, friction: 1, seed: 8 });
    const d = createDistances(5, 25);
    stepLJ(s, 1000);
    for (let i = 0; i < 300; i++) {
      stepLJ(s, 20);
      addDistances(d, s);
    }
    const g = radial(d);
    expect(g[1][1]).toBe(0);
    for (const [r, v] of g) if (r > 2.5) expect(Math.abs(v - 1)).toBeLessThan(0.15);
    const local = localRadial(d);
    expect(Math.abs(local[20][1] - 1)).toBeLessThan(0.2);
    fadeDistances(d, 0);
    expect(localRadial(d).every(([, v]) => v === 0)).toBe(true);
  });

  it('knows the overlap of a rectangle with a shifted copy', () => {
    let sum = 0;
    const m = 20_000;
    for (let k = 0; k < m; k++) {
      const a = (2 * Math.PI * (k + 0.5)) / m;
      sum += (7 - Math.abs(2 * Math.cos(a))) * (5 - Math.abs(2 * Math.sin(a)));
    }
    expect(rectangleOverlap(7, 5, 2)).toBeCloseTo(sum / m, 5);
  });

  it('counts clusters, with the attraction on or off', () => {
    const two = [...crystal(19, 8, 8), ...crystal(7, 20, 20), [25, 4] as [number, number]];
    const s = createLJ({ positions: two, width: 30, height: 30, temperature: 0.1 });
    for (const on of [true, false]) {
      setAttraction(s, on);
      const o = localOrder(s);
      expect(o.largest).toBe(19);
      expect(o.clusters).toBe(2);
      expect(o.neighbours[26]).toBe(0);
    }
    expect(BOND).toBeGreaterThan(R_MIN);
  });
});

describe('sticky and not sticky', () => {
  it('only a sticky gas gathers into drops when cold', () => {
    const start = scattered(120, 24, 24, 3, 0);
    const run = (attraction: boolean) => {
      const s = createLJ({ positions: start, width: 24, height: 24, temperature: 0.4, friction: 1, seed: 2, attraction });
      stepLJ(s, 8000);
      return localOrder(s);
    };
    const mean = (o: ReturnType<typeof run>) => o.neighbours.reduce((a, b) => a + b, 0) / o.neighbours.length;
    const sticky = run(true);
    const plain = run(false);
    expect(mean(sticky)).toBeGreaterThan(2.5);
    expect(mean(plain)).toBeLessThan(1.5);
    expect(sticky.largest).toBeGreaterThan(3 * plain.largest);
  });

  it('a long bar of liquid rounds itself', () => {
    const bar = filledCrystal(22, 2, 1.13).positions.map(([x, y]): [number, number] => [x + 4, y + 13]);
    const s = createLJ({ positions: bar, width: 33, height: 30, temperature: 0.42, friction: 0.2, seed: 2 });
    const before = elongation(s.x, s.y);
    stepLJ(s, 25_000);
    const o = localOrder(s);
    const count = new Map<number, number>();
    o.cluster.forEach((c) => count.set(c, (count.get(c) ?? 0) + 1));
    const big = [...count].sort((a, b) => b[1] - a[1])[0][0];
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < s.n; i++) {
      if (o.cluster[i] !== big) continue;
      xs.push(s.x[i]);
      ys.push(s.y[i]);
    }
    expect(before).toBeGreaterThan(4);
    expect(elongation(xs, ys)).toBeLessThan(2.2);
    expect(elongation([0, 1, 0, 1], [0, 0, 1, 1])).toBeCloseTo(1, 10);
  });

  it('measures the outline of a drop against a circle’s', () => {
    const split = (p: [number, number][]): [number[], number[]] => [p.map(([x]) => x), p.map(([, y]) => y)];
    expect(outlineExcess(...split(crystal(400, 0, 0)))).toBeGreaterThan(0.97);
    expect(outlineExcess(...split(crystal(400, 0, 0)))).toBeLessThan(1.1);
    const bar = filledCrystal(30, 3).positions;
    expect(outlineExcess(...split(bar))).toBeGreaterThan(1.3);
    // A ring has an inside edge as well: radii 6 and 11 give (17 · 2π)/√(4π · 85π) = 1.84.
    const ring = crystal(1200, 0, 0).filter(([x, y]) => Math.hypot(x, y) > 6 && Math.hypot(x, y) < 11);
    expect(Math.abs(outlineExcess(...split(ring)) / 1.84 - 1)).toBeLessThan(0.15);
    expect(outlineExcess([0, 1], [0, 1])).toBeNaN();
  });

  it('a wall moved slowly does not break anything', () => {
    const s = createLJ({ positions: scattered(100, 30, 20, 3), width: 30, height: 20, periodic: false, temperature: 0.8, friction: 1, seed: 2 });
    for (let i = 0; i < 1200; i++) {
      setWidth(s, s.width - 0.012);
      stepLJ(s, 2);
    }
    expect(s.width).toBeCloseTo(15.6, 6);
    expect(Number.isFinite(totalEnergy(s))).toBe(true);
    for (let i = 0; i < s.n; i++) expect(s.x[i]).toBeLessThan(s.width);
  });
});

describe('warming and cooling at constant pressure', () => {
  it('follows the crystal, 2kT above its energy at rest, jumps, and arrives at the gas, 2kT', () => {
    const u0 = crystalEnergy();
    expect(u0).toBeLessThan(-3.1);
    expect(u0).toBeGreaterThan(-3.4);
    const r = createRamp(0.02, 0.15, 0.75, 30_000, 3);
    expect(rampTemperature(r)).toBe(0.15);
    while (rampBlock(r));
    expect(r.up).toHaveLength(RAMP_POINTS);
    expect(r.down).toHaveLength(RAMP_POINTS);
    const cold = r.up[5];
    expect(Math.abs(cold.heat - (u0 + 2 * cold.T))).toBeLessThan(0.15);
    expect(cold.hexagons).toBeGreaterThan(0.9);
    const hot = r.up[RAMP_POINTS - 1];
    expect(Math.abs(hot.heat - 2 * hot.T)).toBeLessThan(0.35);
    expect(hot.density).toBeLessThan(0.06);
    // Going down, it stays a gas to a lower temperature than it took to boil it.
    const boiled = r.up.find((p) => p.density < 0.2)!.T;
    const condensed = r.down.find((p) => p.density > 0.2)!.T;
    expect(boiled).toBeGreaterThan(condensed + 0.05);
    expect(rampTemperature(r)).toBeCloseTo(0.15, 10);
    expect(rampBlock(r)).toBe(false);
  });
});
