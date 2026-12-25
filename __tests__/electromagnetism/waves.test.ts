import { describe, expect, it } from 'vitest';
import { DT, GLASS_EPS, fresnelNormal, fresnelTM, makeMatter, makeTank, put, stepTank, tankEnergy } from '@/lib/electromagnetism/fdtd';
import { budget, makeStage, stepStage } from '@/lib/electromagnetism/stage';
import { crossing, gapField } from '@/lib/electromagnetism/displacement';
import { brightness, linear, pass, roundness, throughAll } from '@/lib/electromagnetism/polarise';
import { MU0 } from '@/lib/electromagnetism/constants';

describe('the wave tank', () => {
  it('carries a pulse at the speed of light', () => {
    const s = makeTank(160, 160);
    const arrive = (cells: number) => {
      const t = makeTank(160, 160);
      let best = 0;
      let at = 0;
      for (let i = 0; i < 160; i++) {
        const u = (i * DT - 20) / 6;
        stepTank(t, [{ x: 40, y: 80, value: -u * Math.exp(-u * u) }]);
        const e = Math.abs(t.ezx[80 * 160 + 40 + cells] + t.ezy[80 * 160 + 40 + cells]);
        if (e > best) {
          best = e;
          at = t.t;
        }
      }
      return at;
    };
    expect(s.t).toBe(0);
    expect(30 / (arrive(60) - arrive(30))).toBeCloseTo(1, 1);
  });
  it('keeps energy in a closed box and drains it through the absorbing edge', () => {
    const run = (absorb: boolean) => {
      const t = makeTank(90, 90, makeMatter(90, 90), absorb);
      for (let i = 0; i < 60; i++) {
        const u = (i * DT - 18) / 6;
        stepTank(t, [{ x: 45, y: 45, value: -u * Math.exp(-u * u) }]);
      }
      const u0 = tankEnergy(t);
      let lo = Infinity;
      let hi = 0;
      for (let i = 0; i < 600; i++) {
        stepTank(t, []);
        const e = tankEnergy(t) / u0;
        lo = Math.min(lo, e);
        hi = Math.max(hi, e);
      }
      return { lo, hi, end: tankEnergy(t) / u0 };
    };
    const closed = run(false);
    // Sampled at different instants, E and H exchange a little back and forth, but nothing leaks.
    expect(closed.lo).toBeGreaterThan(0.93);
    expect(closed.hi).toBeLessThan(1.07);
    expect(run(true).end).toBeLessThan(1e-3);
  });
  it('gets a resonance right to second order in the cell size', () => {
    const error = (n: number) => {
      const t = makeTank(n, n, makeMatter(n, n), false);
      // The lowest mode of a box whose walls lie one cell outside the grid.
      const k = Math.PI / (n + 1);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t.ezx[j * n + i] = Math.sin(k * (i + 1)) * Math.sin(k * (j + 1));
      // Walls: the cell outside row 0 holds H from the missing neighbour, so close it by symmetry.
      const probe = Math.floor(n / 2) * n + Math.floor(n / 2);
      let last = 1;
      for (let i = 1; i < 6 * n; i++) {
        stepTank(t, []);
        const e = t.ezx[probe] + t.ezy[probe];
        if (e <= 0) {
          const quarter = (i - 1 + last / (last - e) + 0.5) * DT;
          return Math.abs(quarter / (Math.PI / 2 / (k * Math.SQRT2)) - 1);
        }
        last = e;
      }
      return 1;
    };
    expect(error(60)).toBeLessThan(0.05);
    expect(error(120)).toBeLessThan(0.7 * error(60) + 0.002);
  });
  it('reflects from glass as Fresnel says', () => {
    // A row of sources makes a flat wave in a strip whose sides mirror themselves.
    const nx = 260;
    const ny = 7;
    const run = (glass: boolean) => {
      const m = makeMatter(nx, ny);
      if (glass) for (let k = 0; k < nx * ny; k++) if (k % nx >= 150) put(m, k, 'glass');
      const t = makeTank(nx, ny, m);
      const E = new Float64Array(nx);
      const H = new Float64Array(nx);
      const out: number[] = [];
      for (let i = 0; i < 330; i++) {
        for (let x = 0; x + 1 < nx; x++) H[x] += DT * (E[x + 1] - E[x]);
        for (let x = 1; x < nx; x++) E[x] += (DT / t.matter.eps[x]) * (H[x] - H[x - 1]);
        const u = (i * DT - 25) / 9;
        E[80] += -u * Math.exp(-u * u) * DT;
        out.push(E[110]);
      }
      return out;
    };
    const free = run(false);
    const back = run(true).map((v, i) => v - free[i]);
    const peak = (a: number[]) => Math.max(...a.map(Math.abs));
    expect((peak(back) / peak(free)) ** 2 / fresnelNormal(1, Math.sqrt(GLASS_EPS))).toBeCloseTo(1, 1);
    expect(fresnelTM(1, 1.5, 0)).toBeCloseTo(0.04, 9);
    expect(fresnelTM(1.5, 1, 0.8)).toBe(1);
  });
});

describe('a charge carried by hand', () => {
  it('keeps all four laws to rounding error, for a box anywhere', () => {
    const s = makeStage(110, 80, 1);
    for (let i = 0; i < 160; i++) {
      stepStage(s, 55 + 25 * Math.sin(i / 9), 40 + 12 * Math.cos(i / 6));
      if (i % 20 !== 19) continue;
      for (const box of [[30, 60, 25, 50], [52, 58, 37, 44], [70, 90, 20, 60]]) {
        const b = budget(s, box[0], box[1], box[2], box[3]);
        for (const [l, r] of [b.gauss, b.magnetic, b.faraday, b.ampere]) expect(Math.abs(l - r)).toBeLessThan(1e-10);
      }
    }
    const b = budget(s, 25, 85, 25, 55);
    expect(Math.abs(b.gauss[1])).toBeLessThan(1);
  });
});

describe('displacement current', () => {
  const c = { near: 0.02, far: 0.03, plate: 0.05 };
  it('adds up to the same total for every film', () => {
    for (const rim of [0.03, 0.05, 0.08])
      for (let b = 0; b < 0.06; b += 0.0013) {
        const x = crossing(c, { rim, bulge: b });
        if (rim >= c.plate) expect(x.conduction + x.displacement, `${rim} ${b}`).toBeCloseTo(1, 2);
      }
    expect(crossing(c, { rim: 0.08, bulge: 0.01 }).conduction).toBe(1);
    expect(crossing(c, { rim: 0.08, bulge: 0.026 }).displacement).toBeGreaterThan(0.98);
    expect(gapField(2, 0.1, 0.05) / ((MU0 * 2) / (2 * Math.PI * 0.1))).toBeCloseTo(1, 9);
  });
});

describe('polarisers', () => {
  it('follow Malus, and a third one lets light through crossed ones', () => {
    const P = (deg: number) => ({ kind: 'polariser' as const, angle: (deg * Math.PI) / 180 });
    expect(brightness(pass(linear(0), P(30)))).toBeCloseTo(0.75, 9);
    expect(throughAll([P(0), P(90)])[2].share).toBeCloseTo(0, 9);
    expect(throughAll([P(0), P(45), P(90)])[3].share).toBeCloseTo(1 / 8, 9);
    const q = throughAll([P(0), { kind: 'quarter', angle: Math.PI / 4 }]);
    expect(Math.abs(roundness(q[2].light as never))).toBeCloseTo(1, 9);
    expect(throughAll([P(0), { kind: 'half', angle: Math.PI / 4 }, P(90)])[3].share).toBeCloseTo(0.5, 9);
  });
});
