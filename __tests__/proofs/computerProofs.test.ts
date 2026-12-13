import { describe, expect, it } from 'vitest';
import { KIND_LABELS, MILESTONES } from '@/lib/proofs/data/computerProofs';

describe('computer-proof milestones', () => {
  it('are in date order, each with a source and an https link', () => {
    const years = MILESTONES.map((m) => m.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    for (const m of MILESTONES) {
      expect(KIND_LABELS[m.kind]).toBeTruthy();
      expect(m.source.length).toBeGreaterThan(10);
      expect(m.url).toMatch(/^https:\/\//);
      expect(m.when).toContain(String(m.year));
    }
  });
});
