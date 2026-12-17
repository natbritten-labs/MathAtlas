import { describe, expect, it } from 'vitest';
import { covers, kmapLayout, minimalSop, segmentTable, SEGMENTS, type Cell } from '@/lib/computers/boolean';
import { kmapGroups, multiOutputCost } from '@/lib/computers/kmap';

describe('K-map groups', () => {
  it('covers exactly the implicant’s cells, for every implicant of 2–4 variables', () => {
    for (const n of [2, 3, 4]) {
      const { cells } = kmapLayout(n);
      for (let mask = 0; mask < 1 << n; mask++)
        for (let value = 0; value < 1 << n; value++) {
          if (value & mask) continue;
          const imp = { value, mask };
          const inPieces = new Set<number>();
          for (const p of kmapGroups(imp, n)) for (let r = p.r0; r <= p.r1; r++) for (let c = p.c0; c <= p.c1; c++) inPieces.add(cells[r][c]);
          const expected = cells.flat().filter((m) => covers(imp, m));
          expect([...inPieces].sort((a, b) => a - b)).toEqual(expected.sort((a, b) => a - b));
        }
    }
  });

  it('draws the four corners of a 4-variable map as four open pieces', () => {
    // B̄·D̄ covers rows 0, 2, 8, 10: the four corners.
    const pieces = kmapGroups({ value: 0, mask: 0b1010 }, 4);
    expect(pieces).toHaveLength(4);
    expect(pieces[0].open).toEqual({ top: true, bottom: false, left: true, right: false });
  });
});

describe('multi-output cost', () => {
  it('shares inverters and product terms', () => {
    // Y1 = A·B̄ + C, Y2 = A·B̄: one NOT (B), one AND shared, one OR.
    const t = { value: 0b100, mask: 0b001 };
    const c = { value: 0b001, mask: 0b110 };
    expect(multiOutputCost([[t, c], [t]], 3)).toEqual({ nots: 1, ands: 1, ors: 1, gates: 3, inputs: 5, sharedTerms: 1 });
  });

  it('prices the minimal seven-segment decoder below the canonical one', () => {
    const minimal = SEGMENTS.map((s) => minimalSop(segmentTable(s), 4));
    const canonical = SEGMENTS.map((s) => segmentTable(s).flatMap((v: Cell, i) => (v === 1 ? [{ value: i, mask: 0 }] : [])));
    const m = multiOutputCost(minimal, 4);
    const k = multiOutputCost(canonical, 4);
    expect(m.gates).toBeLessThan(k.gates);
    // Canonical: every digit 0–9 is lit somewhere, so ten distinct 4-literal ANDs.
    expect(k.ands).toBe(10);
  });

  it('counts gate inputs, which favour the minimised decoder even with A–F defined', () => {
    const full = (s: (typeof SEGMENTS)[number]) => segmentTable(s, 15);
    const minimal = SEGMENTS.map((s) => minimalSop(full(s), 4));
    const canonical = SEGMENTS.map((s) => full(s).flatMap((v: Cell, i) => (v === 1 ? [{ value: i, mask: 0 }] : [])));
    const m = multiOutputCost(minimal, 4);
    const k = multiOutputCost(canonical, 4);
    expect(m.inputs).toBeLessThan(k.inputs);
  });
});
