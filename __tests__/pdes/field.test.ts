import { describe, expect, it } from 'vitest';
import { dabField, EXCITABLE, FIRE, FLAME, GRAY_SCOTT, HEAT, newField, QUANTUM, RULES, SAFE, sampleField, SCHNAKENBERG, stepField, UNMIX, WAVE, type Field, type Rule } from '@/lib/pdes/field';

const total = (f: Field, c = 0) => {
  let s = 0;
  for (let i = c; i < f.state.length; i += 4) s += f.state[i];
  return s;
};
const fill = (nx: number, ny: number, start: (x: number, y: number) => number[], material: (x: number, y: number) => number[] = () => [1]) => {
  const f = newField(nx, ny);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      f.state.set(start(x, y), 4 * (y * nx + x));
      f.material.set(material(x, y), 4 * (y * nx + x));
    }
  return f;
};

describe('equations on a grid', () => {
  it.each(RULES.map((r) => [r.name, r] as [string, Rule]))('%s stays finite at its safe setting', (_n, rule) => {
    const f = sampleField(28, 20);
    stepField(f, rule, SAFE[rule.name], 200);
    expect(f.state.every(Number.isFinite)).toBe(true);
  });
  it('heat: a cosine fades at the exact rate, twice as fine four times as well, and no heat is lost', () => {
    const run = (n: number) => {
      const f = fill(n, 4, (x) => [Math.cos((Math.PI * (x + 0.5)) / n)]);
      const steps = Math.round((0.1 * n * n) / 0.2);
      stepField(f, HEAT, [0.2], steps);
      return Math.abs(f.state[0] / Math.cos(Math.PI / (2 * n)) - Math.exp(-0.1 * Math.PI ** 2));
    };
    expect(run(10) / run(20)).toBeGreaterThan(3.5);
    const f = fill(24, 18, (x, y) => [x < 5 && y < 6 ? 1 : 0], (x, y) => [x === 12 && y > 4 ? 0 : x > 12 ? 0.1 : 1]);
    const before = total(f);
    stepField(f, HEAT, [0.24], 3000);
    expect(total(f)).toBeCloseTo(before, 1);
    expect(Math.max(...f.state)).toBeLessThanOrEqual(1);
  });
  it('heat: a held wall stays, and backwards it explodes', () => {
    const f = fill(20, 4, () => [0], (x) => [1, x === 0 || x === 19 ? 1 : 0]);
    for (let y = 0; y < 4; y++) f.state[4 * (20 * y + 19)] = 1;
    stepField(f, HEAT, [0.24], 6000);
    expect(f.state[4 * 9]).toBeCloseTo(9 / 19, 3);
    const g = fill(20, 20, (x, y) => [Math.sin(x) * Math.cos(2 * y)]);
    stepField(g, HEAT, [-0.2], 60);
    expect(Math.max(...g.state.map(Math.abs))).toBeGreaterThan(1e6);
  });
  it('waves: a standing wave keeps its time, and energy its size', () => {
    const n = 40;
    const f = fill(n, 4, (x) => {
      const v = Math.cos((Math.PI * (x + 0.5)) / n);
      return [v, v];
    });
    const w = 2 * Math.asin(Math.sqrt(0.25) * Math.sin(Math.PI / (2 * n)));
    // Starting from rest one step ago shifts the clock by half a step.
    stepField(f, WAVE, [0.25, 0], 500);
    expect(f.state[0] / Math.cos(Math.PI / (2 * n))).toBeCloseTo(Math.cos(w * 500.5) / Math.cos(w / 2), 2);
    const g = fill(30, 30, (x, y) => [Math.exp(-((x - 9) ** 2 + (y - 11) ** 2) / 6), Math.exp(-((x - 9) ** 2 + (y - 11) ** 2) / 6)], (x, y) => [x === 20 && y !== 8 ? 0 : 1]);
    stepField(g, WAVE, [0.4, 0], 3000);
    expect(Math.max(...g.state.map(Math.abs))).toBeLessThan(1.2);
  });
  it('Schrödinger: nothing is lost', () => {
    const f = fill(32, 32, (x, y) => {
      const a = Math.exp(-((x - 16) ** 2 + (y - 16) ** 2) / 30);
      return [a * Math.cos(x), a * Math.sin(x)];
    });
    for (let i = 0; i < 32 * 32; i++) f.material.set([i % 32 === 20 ? 3 : 0, 0, 0, (i % 32 % 2) + 2 * (Math.floor(i / 32) % 2)], 4 * i);
    stepField(f, QUANTUM, [0.28, 0.28], 1);
    const before = total(f, 2);
    stepField(f, QUANTUM, [0.28, 0.28], 2000);
    expect(total(f, 2) / before).toBeCloseTo(1, 4);
  });
  it('Schrödinger: a plane wave keeps its clock, twice as well with steps half as long', () => {
    const n = 32;
    const k = (2 * Math.PI * 3) / n;
    const miss = (dt: number) => {
      const f = fill(n, n, (x) => [Math.cos(k * x), Math.sin(k * x)]);
      for (let i = 0; i < n * n; i++) f.material.set([0, 0, 0, (i % n % 2) + 2 * (Math.floor(i / n) % 2)], 4 * i);
      stepField(f, QUANTUM, [dt, dt], Math.round(5.6 / dt));
      const angle = -5.6 * (2 - 2 * Math.cos(k));
      let worst = 0;
      for (let x = 0; x < n; x++) worst = Math.max(worst, Math.hypot(f.state[4 * x] - Math.cos(k * x + angle), f.state[4 * x + 1] - Math.sin(k * x + angle)));
      return worst;
    };
    const [a, b] = [miss(0.28), miss(0.14)];
    expect(a).toBeLessThan(0.05);
    expect(a / b).toBeGreaterThan(3.4);
  });
  it('un-mixing keeps the mixture and separates it; a flame front stays lively and bounded', () => {
    const f = fill(32, 32, (x, y) => [0.1 * Math.sin(1.3 * x) * Math.cos(0.9 * y) + 0.05 * Math.sin(0.4 * x)]);
    const before = total(f);
    stepField(f, UNMIX, [0.03, 0.5], 20000);
    expect(total(f)).toBeCloseTo(before, 1);
    expect(Math.max(...f.state.filter((_, i) => i % 4 === 0))).toBeGreaterThan(0.8);
    const g = fill(48, 48, (x, y) => [0.2 * Math.sin(0.5 * x) * Math.cos(0.4 * y)]);
    stepField(g, FLAME, [0.02, 1, 0.0025, 0.9995], 40000);
    const us = g.state.filter((_, i) => i % 4 === 0);
    expect(Math.max(...us)).toBeLessThan(40);
    expect(Math.max(...us) - Math.min(...us)).toBeGreaterThan(1);
  });
  it('a fire runs at 2√(rD), a little less on a grid with a smallest number', () => {
    const D = 0.2;
    const r = 0.01;
    const f = fill(600, 2, (x) => [x < 6 ? 1 : 0]);
    stepField(f, FIRE, [D, r, 0, 0, 1, 1e-30], 1);
    for (let t = 2; t <= 4000; t++) stepField(f, FIRE, [D, r, 0, 0, t, 1e-30], 1);
    const [a, b] = [f.state[4 * 200 + 1], f.state[4 * 300 + 1]];
    const speed = 100 / (b - a);
    expect(speed / (2 * Math.sqrt(D * r))).toBeGreaterThan(0.93);
    expect(speed / (2 * Math.sqrt(D * r))).toBeLessThan(1.01);
  });
  it('an excitable sheet passes on a push above the threshold only', () => {
    const run = (size: number) => {
      const f = fill(120, 2, (x) => [x < 6 ? size : 0]);
      let far = 0;
      for (let k = 0; k < 1500; k++) {
        stepField(f, EXCITABLE, [0.02 / 0.25, 0.02, 0.75, 0.02, 0.05], 1);
        far = Math.max(far, f.state[4 * 100]);
      }
      return far;
    };
    expect(run(1)).toBeGreaterThan(0.8);
    expect(run(0.02)).toBeLessThan(0.05);
  });
  it('brushes set and add', () => {
    const f = fill(20, 20, () => [0]);
    dabField(f, { from: [5, 5], to: [12, 5], radius: 2, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0] });
    expect(f.state[4 * (5 * 20 + 9)]).toBe(1);
    dabField(f, { from: [9, 5], to: [9, 5], radius: 2, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0], add: true });
    expect(f.state[4 * (5 * 20 + 9)]).toBe(2);
    expect(SCHNAKENBERG.edge).toBe('wrap');
    expect(GRAY_SCOTT.passes).toBe(1);
  });
});
