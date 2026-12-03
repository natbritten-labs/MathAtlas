import { describe, expect, it } from 'vitest';
import {
  GOODWIN_DEFAULTS as P,
  conserved,
  derivative,
  equilibrium,
  orbitPeriod,
  smallCyclePeriod,
  step,
  trajectory,
} from '@/lib/economics/cycles-and-chaos/goodwin';

describe('the Goodwin growth cycle', () => {
  it('has its centre where both shares stop changing', () => {
    // u* = 1 − 3·0.05, v* = 0.63/0.7
    const e = equilibrium(P);
    expect(e.u).toBeCloseTo(0.85, 12);
    expect(e.v).toBeCloseTo(0.9, 12);
    const d = derivative(e, P);
    expect(d.u).toBeCloseTo(0, 12);
    expect(d.v).toBeCloseTo(0, 12);
  });

  it('moves anticlockwise round the centre with employment on the horizontal axis', () => {
    // high employment pushes the wage share up; a high wage share pulls employment down
    expect(derivative({ u: 0.85, v: 0.95 }, P).u).toBeGreaterThan(0);
    expect(derivative({ u: 0.9, v: 0.9 }, P).v).toBeLessThan(0);
  });

  it('conserves H along RK4 orbits and drifts outward under Euler', () => {
    const start = { u: 0.8, v: 0.92 };
    const h0 = conserved(start, P);
    const rk = trajectory(start, P, 60, 0.05);
    for (const s of rk) expect(conserved(s, P)).toBeCloseTo(h0, 8);
    const eu = trajectory(start, P, 60, 0.05, 'euler');
    expect(conserved(eu[eu.length - 1], P)).toBeGreaterThan(h0 + 1e-4);
    // H is smallest at the centre
    expect(conserved(equilibrium(P), P)).toBeLessThan(h0);
  });

  it('spirals in when the wage share is pulled toward its centre', () => {
    const start = { u: 0.8, v: 0.92 };
    const path = trajectory(start, P, 120, 0.05, 'rk4', 0.5);
    // H falls at κ(u − u*)²/σ until the economy rests at the centre
    for (let i = 1; i < path.length; i++) expect(conserved(path[i], P)).toBeLessThanOrEqual(conserved(path[i - 1], P) + 1e-12);
    const end = path[path.length - 1];
    expect(end.u).toBeCloseTo(0.85, 6);
    expect(end.v).toBeCloseTo(0.9, 6);
  });

  it('cycles in about 15 years near the centre, longer for wide orbits', () => {
    // a = 1/3 − 0.05, c = 0.63: 2π/√(0.28333·0.63) = 14.87
    expect(smallCyclePeriod(P)).toBeCloseTo(14.8717, 3);
    expect(orbitPeriod({ u: 0.85, v: 0.905 }, P)).toBeCloseTo(smallCyclePeriod(P), 1);
    expect(orbitPeriod({ u: 0.7, v: 0.9 }, P)).toBeGreaterThan(smallCyclePeriod(P));
  });

  it('steps exactly back to the start after one period, to integration accuracy', () => {
    const start = { u: 0.78, v: 0.9 };
    const T = orbitPeriod(start, P, 0.001);
    let s = start;
    const n = Math.round(T / 0.001);
    for (let i = 0; i < n; i++) s = step(s, P, T / n);
    expect(s.u).toBeCloseTo(start.u, 3);
    expect(s.v).toBeCloseTo(start.v, 3);
  });
});
