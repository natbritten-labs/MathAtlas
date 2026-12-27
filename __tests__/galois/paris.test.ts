import { describe, expect, it } from 'vitest';
import { HEAD_START, LANES, LAST_NIGHT, on, PARIS, RANGE } from '@/components/GaloisTheory/Quest/paris';

describe('three years of Galois', () => {
  it('turns dates into years', () => {
    expect(on(1831, 1, 1)).toBe(1831);
    expect(on(1832, 7, 1)).toBeCloseTo(1832 + 182 / 366, 9);
    expect(HEAD_START).toBe(499);
  });
  it('tells the moments in order and puts each on a lane', () => {
    PARIS.forEach((m, i) => { if (i) expect(m.at).toBeGreaterThan(PARIS[i - 1].at); expect(LANES[m.lane]).toBeDefined(); expect(m.when).toContain(String(Math.floor(m.at))); });
  });
  it('keeps every paper in one place at a time', () => {
    for (const { spans, dots = [] } of LANES) {
      spans.forEach((s, i) => { expect(s.to).toBeGreaterThan(s.from); if (i) expect(s.from).toBeGreaterThanOrEqual(spans[i - 1].to); expect(s.from).toBeGreaterThanOrEqual(RANGE[0]); expect(s.to).toBeLessThanOrEqual(RANGE[1]); });
      for (const d of dots) expect(d).toBeLessThan(LAST_NIGHT);
    }
  });
});
