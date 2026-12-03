import { describe, it, expect } from 'vitest';
import {
  DELTOID_AREA,
  cantorIntervals,
  deltoidNeedle,
  dvirBound,
  kahaneArea,
  kahaneOffset,
  kahaneWitness,
  kakeyaPlane,
  kakeyaSpace,
  directionCount,
} from '@/lib/frontier-geometry/kakeya';

describe('turning a needle in a deltoid', () => {
  it('has area π/8 for a unit needle', () => {
    expect(DELTOID_AREA).toBeCloseTo(Math.PI / 8, 12);
  });

  it('keeps the needle at length 1 and points it along α', () => {
    for (const alpha of [0, 0.3, 1.1, 2.9]) {
      const [p, q] = deltoidNeedle(alpha);
      expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeCloseTo(1, 12);
      const angle = Math.atan2(p[1] - q[1], p[0] - q[0]);
      expect(Math.cos(angle - alpha)).toBeCloseTo(1, 10);
    }
  });
});

describe('Kahane’s Besicovitch set', () => {
  it('builds 2^k Cantor intervals of length 4^-k', () => {
    const c = cantorIntervals(3);
    expect(c).toHaveLength(8);
    for (const [a, b] of c) expect(b - a).toBeCloseTo(1 / 64, 12);
  });

  it('starts at area 3/4 and shrinks at every stage', () => {
    expect(kahaneArea(0)).toBeCloseTo(0.75, 6);
    let previous = Infinity;
    for (let k = 0; k <= 5; k++) {
      const a = kahaneArea(k, 256);
      expect(a).toBeLessThan(previous);
      previous = a;
    }
    expect(previous).toBeLessThan(0.4);
  });

  it('still contains a segment for every offset in [−1, 1/2]', () => {
    // Base-4 digits of x must all be 0 or 3 (to the precision the witness carries).
    const inCantor = (x: number, depth = 20) => {
      for (let i = 0; i < depth; i++) {
        x *= 4;
        const d = Math.min(3, Math.floor(x + 1e-9));
        if (d !== 0 && d !== 3) return false;
        x = Math.max(0, x - d);
      }
      return true;
    };
    for (const offset of [-1, -0.73, -0.2, 0, 0.31, 0.5]) {
      const { x, y } = kahaneWitness(offset);
      expect(kahaneOffset(x, y)).toBeCloseTo(offset, 9);
      expect(inCantor(x)).toBe(true);
      expect(inCantor(y)).toBe(true);
    }
  });
});

describe('finite-field Kakeya sets', () => {
  it.each([3, 5, 7, 11, 13])('F_%i² has a line in every direction and about half the plane', (q) => {
    const { points, lines } = kakeyaPlane(q);
    expect(lines).toHaveLength(directionCount(q, 2));
    expect(points.size).toBeGreaterThanOrEqual(dvirBound(q, 2));
    expect(points.size).toBeLessThanOrEqual((q * (q + 1)) / 2 + q);
  });

  it.each([3, 5, 7, 11])('F_%i³ has a line in every direction and beats Dvir’s bound', (q) => {
    const { points, lines, directions } = kakeyaSpace(q);
    expect(lines).toHaveLength(directionCount(q, 3));
    const seen = new Set(directions.map((d) => d.join(',')));
    expect(seen.size).toBe(directionCount(q, 3));
    for (let i = 0; i < lines.length; i++) {
      expect(new Set(lines[i]).size).toBe(q);
      for (const p of lines[i]) expect(points.has(p)).toBe(true);
    }
    expect(points.size).toBeGreaterThanOrEqual(dvirBound(q, 3));
    expect(points.size).toBeLessThan(q ** 3);
  });

  it('checks each line really points in its stated direction', () => {
    const q = 7;
    const { lines, directions } = kakeyaSpace(q);
    const dec = (p: number) => [Math.floor(p / (q * q)), Math.floor(p / q) % q, p % q];
    lines.forEach((line, i) => {
      const [a, b] = [dec(line[0]), dec(line[1])];
      const step = a.map((v, j) => (((b[j] - v) % q) + q) % q);
      // step must be a nonzero multiple of the direction
      const d = directions[i];
      const k = d.findIndex((v) => v !== 0);
      const scale = (step[k] * modInverse(d[k], q)) % q;
      expect(scale).not.toBe(0);
      d.forEach((v, j) => expect((v * scale) % q).toBe(step[j]));
    });
  });
});

function modInverse(a: number, q: number): number {
  for (let x = 1; x < q; x++) if ((a * x) % q === 1) return x;
  throw new Error('no inverse');
}
