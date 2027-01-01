import { describe, expect, it } from 'vitest';
import { heavyRope, ropeOver } from '@/lib/functional-analysis/shadows';
import { along, atRest, gridOver, heightAt, sampled, settle, stepSheet, veilEnergy, type Grid, type Heights } from '@/lib/functional-analysis/veil';

const CLOTH = { taut: 9, air: 3.5, ripple: 0.05 };
/** Two balls, a post and a table */
const things = (x: number, y: number) => {
  const ball = (cx: number, cy: number, r: number) => { const d = (x - cx) ** 2 + (y - cy) ** 2; return d < r * r ? r + Math.sqrt(r * r - d) : 0; };
  return Math.max(0, ball(-0.6, 0.1, 0.4), ball(0.7, -0.3, 0.3), Math.hypot(x - 0.1, y - 0.6) < 0.1 ? 1.1 : 0);
};
const rim = (x: number, y: number) => 0.3 + 0.1 * x - 0.05 * y;
const g = gridOver(3, 2.2, 72);
const land = sampled(g, things);
const weight = 0.8;
const rest = atRest(g, things, rim, weight, 1e-10);
const bend = (u: Heights, k: number, { nx, h }: Grid) => (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * u[k]) / (h * h);
const inside = (f: (k: number) => void, { nx, ny }: Grid = g) => { for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) f(j * nx + i); };
const apart = (a: Heights, b: Heights) => a.reduce((m, v, k) => Math.max(m, Math.abs(v - b[k])), 0);
const starts = (): Heights[] => {
  const shape = (f: (x: number, y: number) => number) => sampled(g, (x, y) => {
    const edge = (1 - (x / 1.5) ** 2) * (1 - (y / (-g.y0)) ** 2);
    return edge < 1e-9 ? rim(x, y) : Math.max(things(x, y), rim(x, y) + edge * f(x, y));
  });
  return [shape(() => 3), shape((x) => 1 + Math.sin(7 * x)), shape((x, y) => 1.5 * Math.abs(Math.sin(19 * x + 8 * y) * Math.cos(23 * y - 5 * x))), shape(() => 0)];
};

describe('a sheet at rest over hidden things', () => {
  it('balances its weight where it is free, is only ever pushed upwards, and is never below them', () => {
    let [held, free] = [0, 0];
    inside((k) => {
      expect(rest[k]).toBeGreaterThanOrEqual(land[k]);
      const force = weight - bend(rest, k, g); // what the things must carry
      if (rest[k] > land[k] + 1e-9) { free++; expect(Math.abs(force)).toBeLessThan(1e-4); }
      else { held++; expect(force).toBeGreaterThan(-1e-4); }
    });
    expect(held).toBeGreaterThan(20);
    expect(free).toBeGreaterThan(1000);
  });
  it('is the same from every start, by relaxation and by moving as cloth', () => {
    for (const start of starts()) {
      expect(apart(settle(g, start, land, weight, 1e-10), rest)).toBeLessThan(1e-6);
      const [u, speed, room] = [start.slice(), new Float64Array(start.length), { was: new Float64Array(start.length), push: new Float64Array(start.length) }];
      const whole = () => veilEnergy(g, u, weight) * CLOTH.taut + (speed.reduce((s, v) => s + v * v, 0) * g.h * g.h) / 2;
      let before = whole();
      for (let n = 0; n < 600; n++) {
        stepSheet(g, u, speed, land, weight, CLOTH, 1 / 60, 40, room);
        const now = whole();
        expect(now).toBeLessThanOrEqual(before + 1e-7 * Math.abs(before) + 1e-9);
        before = now;
      }
      expect(apart(u, rest)).toBeLessThan(1e-4);
      inside((k) => expect(u[k]).toBeGreaterThanOrEqual(land[k]));
    }
  });
  it('has less energy than any other, by at least half the square of the distance', () => {
    const least = veilEnergy(g, rest, weight);
    for (const other of starts()) {
      const gap = other.map((v, k) => v - rest[k]);
      expect(veilEnergy(g, other, weight) - least).toBeGreaterThanOrEqual(veilEnergy(g, gap, 0) - 1e-6);
    }
  });
  it('is the nearest to the sheet that hangs with nothing beneath: energy is squared distance and a constant', () => {
    const free = settle(g, sampled(g, rim), new Float64Array(rest.length).fill(-1e9), weight, 1e-11);
    for (const u of [rest, ...starts()]) {
      const far = veilEnergy(g, u.map((v, k) => v - free[k]), 0);
      expect(veilEnergy(g, u, weight) - veilEnergy(g, free, weight)).toBeCloseTo(far, 5);
    }
  });
  it('allows the sheet halfway between two, whose energy the parallelogram law gives', () => {
    const [a, b] = starts();
    const half = along(a, b, 0.5, new Float64Array(a.length));
    inside((k) => expect(half[k]).toBeGreaterThanOrEqual(land[k] - 1e-12));
    const apartness = veilEnergy(g, a.map((v, k) => v - b[k]), 0);
    const mean = (veilEnergy(g, a, weight) + veilEnergy(g, b, weight)) / 2;
    expect(veilEnergy(g, half, weight)).toBeCloseTo(mean - apartness / 4, 6);
    expect(veilEnergy(g, half, weight)).toBeLessThan(mean);
  });
});

describe('sheets that are known exactly', () => {
  /**
   * A round frame of radius R at height 0 over the paraboloid top − r²/2ρ. Free, the sheet is
   * weight·r²/4 + B ln r + C; it leaves the paraboloid at the radius a where height and slope agree.
   */
  const round = (top: number, rho: number, R: number, w: number) => {
    const B = (a: number) => -a * a * (1 / rho + w / 2);
    const miss = (a: number) => top - (a * a) / (2 * rho) - ((w * (a * a - R * R)) / 4 + B(a) * Math.log(a / R));
    let [lo, hi] = [1e-4, R];
    for (let n = 0; n < 80; n++) { const mid = (lo + hi) / 2; if (miss(mid) > 0) lo = mid; else hi = mid; }
    const a = (lo + hi) / 2;
    return { a, at: (r: number) => (r < a ? top - (r * r) / (2 * rho) : (w * (r * r - R * R)) / 4 + B(a) * Math.log(r / R)) };
  };
  /** The square that is cut from the round frame is held at the exact heights along its edge */
  const error = (cells: number, w: number) => {
    const exact = round(0.6, 0.3, 1.5, w);
    const grid = gridOver(2, 2, cells);
    const ground = (x: number, y: number) => 0.6 - (x * x + y * y) / 0.6;
    const u = atRest(grid, ground, (x, y) => exact.at(Math.hypot(x, y)), w, 1e-10);
    const touch = sampled(grid, ground).filter((v, k) => u[k] - v < 1e-9).length * grid.h * grid.h;
    return { a: exact.a, off: apart(u, sampled(grid, (x, y) => exact.at(Math.hypot(x, y)))), radius: Math.sqrt(touch / Math.PI) };
  };
  it.each([0, 1.2])('agrees with the exact sheet over a paraboloid, and with its circle of contact, for weight %s', (w) => {
    const [coarse, fine] = [error(40, w), error(120, w)];
    expect(fine.off).toBeLessThan(5e-4);
    expect(fine.off).toBeLessThan(coarse.off / 2.5);
    expect(Math.abs(fine.radius - fine.a)).toBeLessThan(0.02);
  });
  it.each([0, 1.2])('agrees with it under a hoop, where the whole round frame is level, for weight %s', (w) => {
    const exact = round(0.6, 0.3, 1.5, w);
    const off = [60, 180].map((cells) => {
      const grid = gridOver(3, 3, cells, true);
      const u = atRest(grid, (x, y) => 0.6 - (x * x + y * y) / 0.6, () => 0, w, 1e-10);
      return apart(u, sampled(grid, (x, y) => { const r = Math.hypot(x, y); return r < 1.5 ? exact.at(r) : 0; }));
    });
    expect(off[1]).toBeLessThan(0.012); // the hoop runs between the places of the grid
    expect(off[1]).toBeLessThan(off[0] / 1.8);
  });
  it('agrees with the exact sheet over a ball', () => {
    // u = −B ln(r/R) leaves the ball of radius 0.5 whose middle is at −0.1
    const [radius, middle, R] = [0.5, -0.1, 2];
    const drop = (a: number) => Math.sqrt(radius * radius - a * a);
    let [lo, hi] = [1e-4, radius * 0.9999];
    for (let n = 0; n < 80; n++) { const a = (lo + hi) / 2; if (middle + drop(a) > ((a * a) / drop(a)) * Math.log(R / a)) lo = a; else hi = a; }
    const a = lo, B = (a * a) / drop(a);
    const exact = (r: number) => (r < a ? middle + Math.sqrt(radius * radius - r * r) : B * Math.log(R / r));
    const grid = gridOver(2, 2, 120);
    const ball = (x: number, y: number) => { const d = x * x + y * y; return d < radius * radius ? middle + Math.sqrt(radius * radius - d) : -5; };
    const u = atRest(grid, ball, (x, y) => exact(Math.hypot(x, y)), 0, 1e-10);
    expect(apart(u, sampled(grid, (x, y) => exact(Math.hypot(x, y))))).toBeLessThan(1e-3);
  });
  it.each([0, 6])('is the rope of the lesson over a ridge that runs straight across, for weight %s', (w) => {
    const [n, rows] = [59, 30];
    const hill = (x: number) => -0.6 + 1.3 * Math.exp(-((x - 0.28) ** 2) / 0.006) + 0.9 * Math.exp(-((x - 0.7) ** 2) / 0.012);
    const ground = Float64Array.from({ length: n }, (_, i) => hill((i + 1) / (n + 1)));
    const rope = [0, ...(w ? heavyRope(ground, w, 4000) : ropeOver(ground)), 0];
    const grid = gridOver(1, rows / (n + 1), n + 1);
    const column = (x: number) => Math.round((x - grid.x0) / grid.h);
    const ropeAt = (x: number) => rope[Math.max(0, Math.min(n + 1, column(x)))];
    const u = settle(grid, sampled(grid, (x) => Math.max(ropeAt(x), 0)).map((v, k) => (k < grid.nx || k >= grid.nx * (grid.ny - 1) ? ropeAt(grid.x0 + (k % grid.nx) * grid.h) : v)), sampled(grid, (x) => hill(x + 0.5)), w, 1e-11);
    const end = u.slice(0, grid.nx);
    expect(Math.max(...Array.from(end, (v, i) => Math.abs(v - rope[i])))).toBeLessThan(1e-9);
    const middle = u.slice(15 * grid.nx, 16 * grid.nx);
    expect(Math.max(...Array.from(middle, (v, i) => Math.abs(v - rope[i])))).toBeLessThan(1e-5);
  });
  it('comes closer and closer as the grid is refined', () => {
    const sheets = [30, 60, 120, 240].map((cells) => { const grid = gridOver(3, 2, cells); return { grid, u: atRest(grid, things, () => 0.3, weight, 1e-9) }; });
    const places = Array.from({ length: 77 }, (_, k): [number, number] => [-1.3 + 0.26 * (k % 11), -0.8 + 0.26 * Math.floor(k / 11)]);
    const last = sheets[3];
    const mean = sheets.slice(0, 3).map(({ grid, u }) => places.reduce((s, [x, y]) => s + Math.abs(heightAt(grid, u, x, y) - heightAt(last.grid, last.u, x, y)), 0) / places.length);
    expect(mean[2]).toBeLessThan(mean[0] / 2);
    expect(mean[2]).toBeLessThan(0.004);
  });
});
