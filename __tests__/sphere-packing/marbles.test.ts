import { describe, expect, it } from 'vitest';
import { KEPLER_DENSITY, KISSING_RECORDS, RANDOM_CLOSE_PACKING_DENSITY } from '@/lib/sphere-packing/constants';
import { densityNear, Marbles, PYRAMID, pyramidSites } from '@/lib/sphere-packing/marbles';

const sites = pyramidSites(PYRAMID);
const stacked = Float32Array.from(sites.flatMap((s) => [s.x, s.y, s.z]));
const far = (a: number, b: number, p: ArrayLike<number>) => Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);

describe('the pyramid', () => {
  it('has as many marbles as the square pyramidal number, and the captions say so', () => {
    expect(sites).toHaveLength((PYRAMID * (PYRAMID + 1) * (2 * PYRAMID + 1)) / 6);
    expect(sites).toHaveLength(1 + 649);
  });

  it('has no overlaps, and twelve contacts for every marble with others all round it', () => {
    const kissing = KISSING_RECORDS.find((r) => r.dimension === 3)!.upper;
    sites.forEach((s, i) => {
      let touching = 0;
      sites.forEach((t, j) => {
        if (i === j) return;
        const d = Math.hypot(s.x - t.x, s.y - t.y, s.z - t.z);
        expect(d).toBeGreaterThan(2 - 1e-9);
        if (d < 2 + 1e-9) {
          touching++;
          expect(t.family).not.toBe(s.family);
        }
      });
      expect(touching).toBeLessThanOrEqual(kissing);
      const across = PYRAMID - s.layer;
      const inside = s.layer > 0 && across > 2 && Math.max(Math.abs(s.x), Math.abs(s.z)) < across - 1.5;
      expect(touching === kissing).toBe(inside);
    });
  });

  it('fills π/√18 of the space, wherever inside it that is measured', () => {
    for (const [at, wide, tall] of [[[0, 4.4, 0], 7, 3.4], [[1.3, 5, -0.7], 5, 3.5], [[-2, 4.6, 1.1], 5, 3]] as [[number, number, number], number, number][]) {
      expect(densityNear(stacked, sites.length, at, wide, tall)).toBeCloseTo(KEPLER_DENSITY, 3);
    }
  });

  it('agrees with throwing points at random and counting those inside a marble', () => {
    // One cell of the crystal that repeats: 2 × 2 across, two layers high, well inside the pile
    let hits = 0;
    const tries = 40000;
    for (let n = 1; n <= tries; n++) {
      const [x, y, z] = [2 * ((n * 0.8191725134) % 1), 3 + 2 * Math.SQRT2 * ((n * 0.6710436067) % 1), 2 * ((n * 0.5497004779) % 1)];
      if (sites.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 + (s.z - z) ** 2 < 1)) hits++;
    }
    expect(hits / tries).toBeCloseTo(KEPLER_DENSITY, 2);
  });
});

describe('densityNear', () => {
  it('gives π/6 for marbles on a plain cubic grid', () => {
    const p: number[] = [];
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) p.push(2 * x, 2 * y, 2 * z);
    expect(densityNear(new Float32Array(p), p.length / 3, [0.3, 0.8, 0.1], 7, 6)).toBeCloseTo(Math.PI / 6, 3);
  });
});

describe('the poured heap', () => {
  it('settles near 64%, with about six contacts a marble, however the pour is ordered', () => {
    const n = sites.length;
    for (const stride of [1, 389, 211]) {
      const marbles = new Marbles(n);
      let poured = 0;
      for (let tick = 1; tick < 60 * 13; tick++) {
        for (; poured < n && poured < (tick / 390) * n; poured++) marbles.pour((poured * stride) % n, poured);
        marbles.step(1 / 60, 5);
      }
      const density = densityNear(marbles.positions, n, [0, 4.4, 0], 7, 3.4);
      expect(Math.abs(density - RANDOM_CLOSE_PACKING_DENSITY)).toBeLessThan(0.025);
      expect(density).toBeLessThan(KEPLER_DENSITY - 0.07);
      let [contacts, inside, closest] = [0, 0, 2];
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) closest = Math.min(closest, far(i, j, marbles.positions));
        const [x, y, z] = marbles.positions.slice(3 * i, 3 * i + 3);
        if (Math.hypot(x, z) > 6 || y < 2 || y > 7) continue;
        contacts += marbles.touching(i).length;
        inside++;
      }
      expect(closest).toBeGreaterThan(1.9);
      expect(contacts / inside).toBeGreaterThan(5);
      expect(contacts / inside).toBeLessThan(8);
    }
  });
});

describe('sorting', () => {
  it('draws marbles to their places in the pyramid', () => {
    const marbles = new Marbles(sites.length);
    sites.forEach((s, i) => {
      marbles.put(i, s.x * 1.2, s.y * 1.2, s.z * 1.2);
      marbles.pull.x.set([s.x, s.y, s.z], 3 * i);
      marbles.pull.strength[i] = 1;
    });
    for (let tick = 0; tick < 240; tick++) marbles.step(1 / 60, 5);
    sites.forEach((_, i) => { for (let a = 0; a < 3; a++) expect(Math.abs(marbles.positions[3 * i + a] - stacked[3 * i + a])).toBeLessThan(0.03); });
  });
});
