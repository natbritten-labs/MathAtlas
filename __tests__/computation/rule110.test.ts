import { describe, expect, it } from 'vitest';
import { GLIDERS, countDefects, etherMask, ringPeriod, rotate, toRow, widen } from '@/lib/computation/rule110';
import { RULE110_ETHER, rowFrom, stepECA } from '@/lib/computation/cellular';

describe('Rule 110 gliders', () => {
  it('every glider comes back to itself, shifted, after its period', () => {
    // Periods and displacements as catalogued by Martínez, McIntosh and Seck Tuoh Mora (2006).
    const table: Record<string, [number, number]> = { A: [3, 2], B: [4, -2], 'B̂': [12, -6], C: [7, 0], D: [10, 2], E: [15, -4], 'Ē': [30, -8], F: [36, -4], G: [42, -14] };
    for (const g of GLIDERS) {
      const r = ringPeriod(toRow(g.ring));
      expect(r, g.name).toEqual({ period: g.period, shift: g.shift });
      expect([g.period, g.shift]).toEqual(table[g.name]);
    }
  });

  it('each ring holds one glider in the ether, at every phase', () => {
    for (const g of GLIDERS) {
      let row: Uint8Array = toRow(g.ring);
      for (let t = 0; t < g.period; t++) {
        expect(countDefects(row), `${g.name} at ${t}`).toBe(1);
        row = stepECA(row, 110);
      }
    }
  });

  it('the pure ether has no defects, and widening keeps the glider', () => {
    expect(Array.from(etherMask(rowFrom(RULE110_ETHER, 140))).every((x) => x === 0)).toBe(true);
    for (const g of GLIDERS) {
      const w = widen(toRow(g.ring), 3);
      expect(w.length).toBe(g.ring.length + 42);
      expect(ringPeriod(w)).toEqual({ period: g.period, shift: g.shift });
    }
  });

  it('rotate moves a ring to the left', () => {
    expect(Array.from(rotate(toRow('1000'), 1)).join('')).toBe('0001');
    expect(Array.from(rotate(toRow('1000'), -1)).join('')).toBe('0100');
    expect(ringPeriod(toRow('0000'))).toEqual({ period: 1, shift: 0 });
  });
});

describe('symmetry classes of elementary rules', () => {
  it('there are 88 classes under mirror and complement', async () => {
    const { equivalentRules } = await import('@/lib/computation/cellular');
    const seen = new Set<number>();
    let classes = 0;
    for (let r = 0; r < 256; r++) {
      if (seen.has(r)) continue;
      classes++;
      const e = equivalentRules(r);
      for (const x of [r, e.mirror, e.complement, e.both]) seen.add(x);
    }
    expect(classes).toBe(88);
  });
});
