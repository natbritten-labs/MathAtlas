import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/qft/numerics';
import { alignment, findVortices, needleEnergy, stepNeedles, waveRate, type Turning } from '@/lib/qft/needles';

const still = (width: number, height: number, at: (x: number, y: number) => number = () => 0): Turning => {
  const angle = new Float64Array(width * height);
  for (let i = 0; i < angle.length; i++) angle[i] = at(i % width, Math.floor(i / width));
  return { width, height, angle, rate: new Float64Array(width * height) };
};
const hot = (size: number, seed: number) => {
  const rng = makeRng(seed);
  return still(size, size, () => 2 * Math.PI * rng.uniform());
};
/** The same count another way: multiply unit complex numbers round a square and add up the arguments */
const windingByHand = (t: Turning, x: number, y: number) => {
  const corner = (i: number, j: number) => {
    const a = t.angle[((y + j) % t.height) * t.width + ((x + i) % t.width)];
    return [Math.cos(a), Math.sin(a)];
  };
  const round = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1), corner(0, 0)];
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const [[a, b], [c, d]] = [round[i], round[i + 1]];
    sum += Math.atan2(a * d - b * c, a * c + b * d);
  }
  return sum / (2 * Math.PI);
};
const net = (t: Turning) => findVortices(t).reduce((n, v) => n + v.winding, 0);

describe('vortices', () => {
  it('are found exactly where a sum round each square says they are', () => {
    const t = hot(24, 5);
    const found = new Map(findVortices(t).map((v) => [`${v.x},${v.y}`, v.winding]));
    expect(found.size).toBeGreaterThan(100); // random angles give a vortex in one square of three
    expect(found.size / 24 ** 2).toBeCloseTo(1 / 3, 1);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const w = windingByHand(t, x, y);
      expect(Math.abs(w - Math.round(w))).toBeLessThan(1e-9);
      expect(found.get(`${x + 0.5},${y + 0.5}`) ?? 0).toBe(Math.round(w) + 0);
    }
  });
  it('do not care which way the whole table is turned', () => {
    const t = hot(16, 9);
    const before = findVortices(t);
    t.angle.forEach((a, i) => { t.angle[i] = a + 1.234; });
    expect(findVortices(t)).toEqual(before);
  });
  it('come and go only in opposite pairs', () => {
    const t = hot(40, 2);
    const rng = makeRng(3);
    let last = findVortices(t).length;
    const first = last;
    let changes = 0;
    for (let i = 0; i < 1500; i++) {
      stepNeedles(t, { friction: 0.6, temperature: 0.05 }, 0.2, rng);
      const now = findVortices(t).length;
      expect(net(t)).toBe(0);
      expect(Math.abs(now - last) % 2).toBe(0);
      if (now !== last) changes++;
      last = now;
    }
    expect(changes).toBeGreaterThan(20);
    expect(last).toBeLessThan(first / 20);
  });
  it('attract their opposites and vanish together', () => {
    const [a, b] = [[11.5, 15.5], [19.5, 15.5]];
    const t = still(32, 32, (x, y) => Math.atan2(y - a[1], x - a[0]) - Math.atan2(y - b[1], x - b[0]));
    expect(findVortices(t).filter((v) => Math.abs(v.y - 15.5) < 1)).toEqual([{ x: 11.5, y: 15.5, winding: 1 }, { x: 19.5, y: 15.5, winding: -1 }]);
    const rng = makeRng(1);
    for (let i = 0; i < 1500; i++) stepNeedles(t, { friction: 1, temperature: 0 }, 0.2, rng);
    expect(findVortices(t)).toEqual([]);
    expect(alignment(t)).toBeGreaterThan(0.99);
  });
});

describe('the rule', () => {
  it('only loses energy when there is friction and no noise', () => {
    const t = hot(24, 7);
    const rng = makeRng(1);
    let before = needleEnergy(t);
    for (let i = 0; i < 600; i++) {
      stepNeedles(t, { friction: 1, temperature: 0 }, 0.05, rng);
      const now = needleEnergy(t);
      expect(now).toBeLessThan(before + 1e-9);
      before = now;
    }
  });
  it('keeps its energy when there is no friction', () => {
    const t = hot(24, 7);
    const start = needleEnergy(t);
    for (let i = 0; i < 2000; i++) stepNeedles(t, { friction: 0, temperature: 0 }, 0.02, makeRng(1));
    expect(Math.abs(needleEnergy(t) / start - 1)).toBeLessThan(0.002);
  });
  it.each([[1, 0], [2, 1], [5, 3], [16, 16]])('swings a gentle wave (%i, %i) at the rate the grid allows', (m, n) => {
    const size = 32;
    const [kx, ky] = [(2 * Math.PI * m) / size, (2 * Math.PI * n) / size];
    const t = still(size, size, (x, y) => 1e-3 * Math.cos(kx * x + ky * y));
    const dt = 0.01;
    const rng = makeRng(1);
    const crossings: number[] = [];
    let was = t.angle[0];
    for (let i = 1; crossings.length < 5; i++) {
      stepNeedles(t, { friction: 0, temperature: 0 }, dt, rng);
      if (was > 0 !== t.angle[0] > 0) crossings.push((i - 1 + was / (was - t.angle[0])) * dt);
      was = t.angle[0];
    }
    const measured = (4 * Math.PI) / (crossings[4] - crossings[0]);
    // Independently, from the lattice wave equation: ω² = 4 − 2 cos kx − 2 cos ky
    expect(measured).toBeCloseTo(Math.sqrt(4 - 2 * Math.cos(kx) - 2 * Math.cos(ky)), 3);
    expect(waveRate(kx, ky)).toBeCloseTo(measured, 3);
  });
  it('sends long waves along at one step of the grid in one unit of time', () => {
    expect(waveRate(0.05, 0) / 0.05).toBeCloseTo(1, 3);
    expect(waveRate(0.03, 0.04) / 0.05).toBeCloseTo(1, 3);
  });
});

/** Metropolis sampling of the same energy, which knows nothing about time, rates or friction */
const sampled = (size: number, temperature: number, seed: number) => {
  const rng = makeRng(seed);
  const a = new Float64Array(size * size);
  let [sum, taken] = [0, 0];
  for (let sweep = 0; sweep < 16000; sweep++) {
    for (let i = 0; i < a.length; i++) {
      const [x, y] = [i % size, Math.floor(i / size)];
      const near = [y * size + ((x + 1) % size), y * size + ((x + size - 1) % size), ((y + 1) % size) * size + x, ((y + size - 1) % size) * size + x];
      const tried = a[i] + (rng.uniform() - 0.5) * 2.4;
      let cost = 0;
      for (const j of near) cost += Math.cos(a[i] - a[j]) - Math.cos(tried - a[j]);
      if (cost <= 0 || rng.uniform() < Math.exp(-cost / temperature)) a[i] = tried;
    }
    if (sweep > 1000) { sum += alignment({ width: size, height: size, angle: a }); taken++; }
  }
  return sum / taken;
};

describe('the needles at a temperature', () => {
  it.each([[0.4, 0.03], [1.3, 0.03]])('agree as much as in a Monte Carlo run at T = %f', (temperature, within) => {
    const size = 12;
    const t = still(size, size);
    const rng = makeRng(11);
    let [sum, taken] = [0, 0];
    for (let i = 0; i < 60000; i++) {
      stepNeedles(t, { friction: 0.5, temperature }, 0.2, rng);
      if (i > 3000) { sum += alignment(t); taken++; }
    }
    const direct = sampled(size, temperature, 4);
    expect(Math.abs(sum / taken - direct)).toBeLessThan(within);
    if (temperature < 0.8) expect(direct).toBeGreaterThan(0.8);
    else expect(direct).toBeLessThan(0.45);
  }, 30000);
});
