import { describe, expect, it } from 'vitest';
import { boxMass, course, findKnots, MIX, waveSizes } from '@/lib/cosmology/room';
import { sigma8 } from '@/lib/cosmology/structure';
import { growth, OURS } from '@/lib/cosmology/universe';
import { ripplesOf } from '@/lib/cosmology/web';

describe('the course from the young universe to today', () => {
  const plan = course(80);
  it('makes a gentle ripple grow as the growth equation says', () => {
    // While shifts are small, the force on a particle is its own shift
    let x = plan.shift;
    let p = plan.pace;
    const now = growth(OURS, [1])[0].d;
    growth(OURS, plan.a).forEach(({ d }, i) => {
      expect(Math.abs(x / (d / now) - 1)).toBeLessThan(0.006);
      if (i === 80) return;
      x += plan.drift[i] * p;
      p += plan.kick[i] * x;
    });
  });
  it('starts when the universe is 50 million years old and ends today', () => {
    expect(plan.a[0]).toBeCloseTo(0.02);
    expect(plan.a[80]).toBeCloseTo(1);
    // In the matter era t = 2/(3 H0 √Ωm) a^1.5, a little less with radiation
    expect(plan.age[0]).toBeCloseTo((2 / 3) * (977.792 / OURS.h0 / Math.sqrt(OURS.matter)) * 0.02 ** 1.5, 2);
    expect(plan.age[80]).toBeGreaterThan(13.7);
    expect(plan.age[80]).toBeLessThan(13.85);
  });
});

it('gives the waves the sizes that Planck measured', () => {
  const [width, most, samples] = [100, 128, 256];
  const sizes = waveSizes(width, most, samples);
  const variance = ripplesOf(OURS, MIX);
  for (const i of [0, 60, 170, 255]) {
    const n = most ** (i / (samples - 1));
    expect((sizes[i] ** 2 * 4 * Math.PI * n ** 3) / variance((2 * Math.PI * n) / width)).toBeCloseTo(1, 4);
  }
  // Planck 2018: 0.811
  expect(Math.abs(sigma8(variance) - 0.811)).toBeLessThan(0.03);
});

it('weighs a box from the critical density', () => {
  // ρ = 3 H0² / 8πG, with G in Mpc (km/s)² per sun
  const h0 = OURS.h0;
  const density = (3 * h0 * h0 * OURS.matter) / (8 * Math.PI * 4.30092e-9);
  expect(boxMass(100) / (density * (100 / MIX.h) ** 3)).toBeCloseTo(1, 2);
});

describe('finding knots', () => {
  const n = 16;
  const heaps: [number, number, number, number][] = [[3, 4, 5, 400], [15, 8, 8, 900], [9, 9, 2, 200]];
  const matter = (i: number) => {
    const c = [i % n, Math.floor(i / n) % n, Math.floor(i / n ** 2)];
    return 1 + heaps.reduce((s, [x, y, z, m]) => s + (c[0] === x && c[1] === y && c[2] === z ? m : 0) + (c[0] === (x + 1) % n && c[1] === y && c[2] === z ? m : 0), 0);
  };
  it('finds each heap once, heaviest first, even across the edge of the box', () => {
    const knots = findKnots(matter, n, 2, 10);
    expect(knots).toHaveLength(3);
    // Two equal cells side by side have their middle on the wall between them: here, the edge of the box
    const [x, y, z] = knots[0].at;
    expect(Math.min(x, 1 - x)).toBeLessThan(0.004);
    expect(y).toBeCloseTo(8.5 / n);
    expect(z).toBeCloseTo(8.5 / n);
    expect(knots[1].at[0]).toBeCloseTo(4 / n, 2);
    const total = n ** 3 + 2 * 1500;
    expect(knots[2].share).toBeCloseTo((400 + 33) / total, 5);
  });
});
