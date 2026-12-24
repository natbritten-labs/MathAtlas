import { describe, expect, it } from 'vitest';
import { KNOWN, classify } from '@/components/Fractals/Inside/AreaEstimate';
import { escapeDouble } from '@/lib/fractals/escape';

describe('counting the area of the Mandelbrot set', () => {
  const N = 300;
  const counts = [0, 0, 0];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < 2 * N; i++) {
      const [x, y] = [-2 + (2.5 * (i + 0.5)) / (2 * N), (1.2 * (j + 0.5)) / N];
      const kind = classify(x, y, 1000);
      counts[kind]++;
      if (kind === 1 && (i + j) % 7 === 0) expect(escapeDouble(0, 0, x, y, 500)).toBeLessThan(0);
    }
  }
  const area = (n: number) => (2 * 2.5 * 1.2 * n) / (2 * N * N);
  it('finds the exact area of the body and the disc', () => {
    expect(KNOWN).toBeCloseTo((3 * Math.PI) / 8 + Math.PI / 16, 12);
    expect(area(counts[1])).toBeCloseTo(KNOWN, 2);
  });
  it('comes close to the published 1.5066 on a grid', () => {
    expect(area(counts[1] + counts[2])).toBeGreaterThan(1.5);
    expect(area(counts[1] + counts[2])).toBeLessThan(1.53);
  });
});
