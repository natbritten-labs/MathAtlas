import { describe, expect, it } from 'vitest';
import { makeMetric } from '@/lib/relativity/geometry';
import { demanded } from '@/lib/relativity/matter';
import { SPACETIMES } from '@/lib/relativity/presets';
import { uniformStar } from '@/lib/relativity/stars';

const metric = (id: string, change: Record<string, number> = {}) => {
  const s = SPACETIMES.find((q) => q.id === id)!;
  return makeMetric(s.coords, s.g, { ...Object.fromEntries(Object.entries(s.params).map(([k, v]) => [k, v.value])), ...change });
};
const P = 8 * Math.PI;
describe('the matter a metric needs', () => {
  it('needs nothing outside a star', () => {
    const d = demanded(metric('schwarzschild'), [0, 6, 1.1, 0])!;
    for (const v of [d.density, ...d.pressure, ...d.flow]) expect(Math.abs(v)).toBeLessThan(1e-12);
  });
  it('finds the density and pressure of a uniform star', () => {
    const d = demanded(metric('interior', { k: 20 }), [0, 4, 1.1, 0])!;
    expect(d.density * P).toBeCloseTo(3 * 0.004, 10);
    const { pressure } = uniformStar(0.4, 0.4);
    for (const p of d.pressure) expect(p / d.density).toBeCloseTo(pressure, 8);
    expect(d.light).toBeGreaterThan(0);
  });
  it('finds matter, vacuum energy and forbidden energy where they belong', () => {
    const dust = demanded(metric('flrw', { n: 2 / 3 }), [2, 0, 0, 0])!;
    expect(dust.density * P).toBeCloseTo(3 * (2 / 3 / 2) ** 2, 8);
    expect(dust.pressure[0]).toBeCloseTo(0, 8);
    const ds = demanded(metric('de-sitter'), [0, 0, 0, 0])!;
    for (const p of ds.pressure) expect(p).toBeCloseTo(-ds.density, 10);
    expect(demanded(metric('wormhole'), [0, 0.5, 1.1, 0])!.light).toBeLessThan(0);
    // Alcubierre's bubble: −v² (y² + z²) f′²/4r² / 8π, with f = exp(−r²/4).
    const v = 1.5;
    const y = 1.2;
    const x = 0.3;
    const r2 = x * x + y * y;
    const warp = demanded(metric('warp', { v }), [0, x, y, 0])!;
    expect(warp.density * P).toBeCloseTo((-(v * v) * y * y * (Math.exp(-r2 / 4) / 2) ** 2) / 4, 9);
  });
  it('finds the energy of an electric field when a charge is added', () => {
    const m = makeMetric(['t', 'r', 'theta', 'phi'], { 't,t': '-(1 - 2/r + 0.5/r^2)', 'r,r': '1/(1 - 2/r + 0.5/r^2)', 'theta,theta': 'r^2', 'phi,phi': 'r^2*sin(theta)^2' });
    const d = demanded(m, [0, 5, 1.1, 0])!;
    expect(d.density * P).toBeCloseTo(0.5 / 625, 9);
    expect(d.pressure[0]).toBeCloseTo(-d.density, 10);
    expect(d.pressure[1]).toBeCloseTo(d.density, 10);
  });
});
