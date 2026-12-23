import { describe, expect, it } from 'vitest';
import { PlaneSolver, V_LIMIT, densityMoments, fillScene, makeScene, maxStep, paint } from '@/lib/quantum-mechanics/plane';
import { freeSpread } from '@/lib/quantum-mechanics/line';
import { transmission } from '@/lib/quantum-mechanics/barriers';
import { H2M, HBAR, kineticEnergy, speedOf, waveNumber } from '@/lib/quantum-mechanics/units';

const run = (s: PlaneSolver, t: number) => s.step(Math.round(t / s.dt));

describe('the solver in the plane', () => {
  it('keeps the total probability', () => {
    const scene = makeScene({ nx: 120, ny: 80, h: 0.15, mass: 1 });
    fillScene(scene, (x, y) => (x > 10 ? 0.4 : 0) + 0.02 * (y - 6) ** 2, (x, y) => Math.abs(x - 13) < 0.3 && Math.abs(y - 6) > 1);
    const s = new PlaneSolver(scene);
    s.launch({ x: 5, y: 6, sx: 1, sy: 1, kx: 2, ky: 0.3 });
    expect(s.norm()).toBeCloseTo(1, 2);
    const n0 = s.norm();
    s.step(3000);
    expect(s.norm()).toBeCloseTo(n0, 4);
  });
  it('moves a free packet at its group velocity and spreads it exactly', () => {
    const scene = makeScene({ nx: 320, ny: 160, h: 0.1, mass: 1 });
    const s = new PlaneSolver(scene);
    s.launch({ x: 9, y: 8, sx: 1, sy: 1.4, kx: 2, ky: 0 });
    run(s, 50);
    const m = densityMoments(s.density(), scene);
    // The five-point grid slows a wave by the factor sin(kh)/kh.
    expect(m.x).toBeCloseTo(9 + speedOf(2) * 50 * (Math.sin(0.2) / 0.2), 1);
    expect(m.y).toBeCloseTo(8, 3);
    expect(m.sy / freeSpread(1.4, 50)).toBeCloseTo(1, 2);
    expect(m.sx / freeSpread(1, 50)).toBeCloseTo(1, 1);
  });
  it('sends the right share through a barrier', () => {
    const scene = makeScene({ nx: 500, ny: 40, h: 0.1, mass: 1 });
    // Eight cells thick, uniform across the strip.
    for (let j = 0; j < 40; j++) for (let i = 250; i < 258; i++) scene.V[j * 500 + i] = 0.3;
    const s = new PlaneSolver(scene);
    const k0 = waveNumber(0.25);
    const sx = 3;
    // The lowest mode across the strip costs the same energy on both sides, so only motion along x matters.
    s.launch({ x: 12, y: 2, sx, sy: 0.6, kx: k0, ky: 0 });
    run(s, 26 / speedOf(k0));
    const d = s.density();
    let through = 0;
    for (let j = 0; j < 40; j++) for (let i = 258; i < 500; i++) through += d[j * 500 + i] * 0.01;
    let mean = 0;
    let total = 0;
    for (let z = -3; z <= 3; z += 0.05) {
      const k = k0 + z / (2 * sx);
      const g = Math.exp(-z * z / 2);
      mean += g * transmission(kineticEnergy(k), [{ w: 0.8, V: 0.3 }]).T;
      total += g;
    }
    expect(through).toBeCloseTo(mean / total, 1);
  });
  it('brings a packet in a round bowl back after one period', () => {
    const hw = 0.12;
    const scene = makeScene({ nx: 120, ny: 120, h: 0.12, mass: 1 });
    fillScene(scene, (x, y) => ((hw * hw) / (4 * H2M)) * ((x - 7.2) ** 2 + (y - 7.2) ** 2), null);
    const s = new PlaneSolver(scene);
    s.launch({ x: 6, y: 7.2, sx: 0.5, sy: 0.6, kx: 0, ky: 0.6 });
    const before = s.density();
    run(s, (2 * Math.PI * HBAR) / hw);
    const after = s.density();
    let overlap = 0;
    for (let k = 0; k < before.length; k++) overlap += Math.sqrt(before[k] * after[k]) * scene.h ** 2;
    expect(overlap).toBeGreaterThan(0.99);
  });
  it('shows the norm that an absorbing edge takes away', () => {
    const scene = makeScene({ nx: 160, ny: 80, h: 0.2, mass: 1 });
    const s = new PlaneSolver(scene);
    s.setAbsorber(4, 0.5);
    s.launch({ x: 16, y: 8, sx: 1.2, sy: 1.2, kx: 2.5, ky: 0 });
    const n0 = s.norm();
    run(s, 10);
    expect(s.norm()).toBeGreaterThan(0.99 * n0);
    run(s, 180);
    expect(s.norm()).toBeLessThan(0.05);
  });
  it('stays stable at its largest step with the strongest potential, and refuses a larger step', () => {
    const scene = makeScene({ nx: 60, ny: 60, h: 0.1, mass: 1 });
    fillScene(scene, (x, y) => ((Math.floor(x * 5) + Math.floor(y * 5)) % 2 ? V_LIMIT : -V_LIMIT), null);
    const s = new PlaneSolver(scene, 100);
    expect(s.dt).toBe(maxStep(scene, V_LIMIT));
    s.launch({ x: 3, y: 3, sx: 0.5, sy: 0.5, kx: 5, ky: 5 });
    s.step(5000);
    expect(s.norm()).toBeGreaterThan(0.8);
    expect(s.norm()).toBeLessThan(1.2);
  });
  it('paints walls and potentials within limits, and erases them', () => {
    const scene = makeScene({ nx: 20, ny: 20, h: 0.5, mass: 1 });
    paint(scene, 5, 5, 1, { kind: 'wall' });
    expect(scene.wall[10 * 20 + 10]).toBe(1);
    paint(scene, 5, 5, 1, { kind: 'potential', V: 99 });
    expect(scene.wall[10 * 20 + 10]).toBe(0);
    expect(scene.V[10 * 20 + 10]).toBe(V_LIMIT);
    paint(scene, 5, 5, 3, { kind: 'erase' });
    expect(scene.V.every((v) => v === 0)).toBe(true);
    expect(() => paint(scene, -50, 900, 3, { kind: 'wall' })).not.toThrow();
  });
});
