import { describe, expect, it } from 'vitest';
import {
  AREA_LABELS,
  AS_OF,
  BOUND_FAMILIES,
  IMPLICATIONS,
  NODES,
  STATUS_CARDS,
  type Area,
  type Status,
  bestBound,
  consequences,
  dateValue,
  filterCards,
  strongerThan,
} from '@/lib/kakeya/status';
import { R3_BOUNDS } from '@/lib/kakeya/history';

describe('the status board', () => {
  it('every card has an id, a source, a valid date no later than the board, and a known status', () => {
    const ids = new Set<string>();
    for (const c of STATUS_CARDS) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(c.source.trim().length).toBeGreaterThan(5);
      expect(c.summary.trim().length).toBeGreaterThan(10);
      expect(Number.isFinite(dateValue(c.date))).toBe(true);
      expect(dateValue(c.date)).toBeLessThanOrEqual(dateValue(AS_OF));
      expect(['proved', 'checked', 'unverified', 'data']).toContain(c.status);
      expect(Object.keys(AREA_LABELS)).toContain(c.area);
    }
  });

  it('unverified claims say so, and date from 2026', () => {
    const claims = STATUS_CARDS.filter((c) => c.status === 'unverified');
    expect(claims.length).toBeGreaterThanOrEqual(2);
    for (const c of claims) {
      expect(c.summary.toLowerCase()).toContain('unverified');
      expect(c.date.startsWith('2026')).toBe(true);
    }
  });

  it('records the 2025 proof in ℝ³, and the re-checked Lean proof behind the maximal problem', () => {
    const set = STATUS_CARDS.find((c) => c.id === 'three-set')!;
    expect(set.status).toBe('proved');
    expect(set.source).toContain('2502.17655');
    for (const id of ['three-maximal', 'all-claim', 'restriction', 'bochner-riesz']) expect(STATUS_CARDS.find((c) => c.id === id)!.status).toBe('checked');
    expect(STATUS_CARDS.find((c) => c.id === 'all-claim')!.source).toContain('MathVet');
  });

  it('parses dates and rejects nonsense', () => {
    expect(dateValue('2025-02-24')).toBeGreaterThan(dateValue('2025-02'));
    expect(dateValue('2025')).toBe(dateValue('2025-01-01'));
    expect(dateValue('2025-13')).toBeNaN();
    expect(dateValue('soon')).toBeNaN();
  });

  it('filters and sorts newest first', () => {
    const all = filterCards(STATUS_CARDS, new Set<Status>(['proved', 'checked', 'unverified', 'data']), new Set(Object.keys(AREA_LABELS) as Area[]));
    expect(all.length).toBe(STATUS_CARDS.length);
    for (let i = 1; i < all.length; i++) expect(dateValue(all[i - 1].date)).toBeGreaterThanOrEqual(dateValue(all[i].date));
    expect(filterCards(STATUS_CARDS, new Set(), new Set(['plane']))).toEqual([]);
    expect(filterCards(STATUS_CARDS, new Set<Status>(['proved']), new Set<Area>(['plane'])).map((c) => c.id).sort()).toEqual(['plane-maximal', 'plane-set']);
  });
});

describe('dimension bounds', () => {
  it('agrees with the ℝ³ history where the formulas overlap', () => {
    const byFormula = new Map(R3_BOUNDS.filter((b) => b.formulaText).map((b) => [b.formulaText!.replace(/\s/g, ''), b]));
    for (const f of BOUND_FAMILIES) {
      const h = byFormula.get(f.formulaText.replace(/\s/g, ''));
      if (h?.formula) for (let n = 3; n <= 12; n++) expect(f.value(n)).toBeCloseTo(h.formula(n), 12);
    }
    expect(BOUND_FAMILIES.find((f) => f.id === 'wolff')!.value(3)).toBe(2.5);
  });

  it('the best bounds are full dimension for n ≤ 3, 3.059 for n = 4, and below n beyond', () => {
    expect(bestBound(2, 'Hausdorff')!.value).toBe(2);
    expect(bestBound(3, 'Hausdorff')!.value).toBe(3);
    expect(bestBound(4, 'Hausdorff')!.value).toBe(3.059);
    for (let n = 5; n <= 12; n++) {
      const h = bestBound(n, 'Hausdorff')!;
      const m = bestBound(n, 'Minkowski')!;
      expect(h.value).toBeLessThan(n);
      expect(m.value).toBeGreaterThanOrEqual(h.value);
      expect(h.value).toBeGreaterThanOrEqual((n + 2) / 2);
    }
    // Up to n = 12 Wolff's Hausdorff bound is not beaten (Katz–Tao's 6n/11 + 5/11 ties it at n = 12);
    // Katz–Tao's Minkowski bound (4n + 3)/7 ties at n = 8 and is ahead from n = 9.
    for (let n = 5; n <= 12; n++) expect(bestBound(n, 'Hausdorff')!.family.id).toBe('wolff');
    expect(bestBound(8, 'Minkowski')!.family.id).toBe('wolff');
    expect(bestBound(9, 'Minkowski')!.family.id).toBe('katz-tao-m');
    expect(BOUND_FAMILIES.find((f) => f.id === 'katz-tao-h')!.value(12)).toBeCloseTo(7, 12);
  });
});

describe('implications', () => {
  it('only links known statements, without cycles', () => {
    const ids = new Set(NODES.map((n) => n.id));
    for (const e of IMPLICATIONS) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
      expect(e.source.length).toBeGreaterThan(5);
      expect(strongerThan(e.from).has(e.to)).toBe(false);
    }
  });

  it('propagates assumptions along the edges', () => {
    expect([...consequences(['restriction'])].sort()).toEqual(['kakeya-minkowski', 'kakeya-set', 'nikodym', 'restriction']);
    const ls = consequences(['local-smoothing']);
    expect(ls.has('restriction')).toBe(true);
    expect(ls.has('kakeya-set')).toBe(true);
    expect(ls.has('kakeya-maximal')).toBe(true);
    // Local smoothing ⇒ Bochner–Riesz ⇒ restriction ⇒ Kakeya is standard; only the edge into the
    // Kakeya maximal conjecture rests on the October 2026 manuscript.
    const standard = consequences(['local-smoothing'], false);
    expect(standard.has('restriction')).toBe(true);
    expect(standard.has('nikodym')).toBe(true);
    expect(standard.has('kakeya-maximal')).toBe(false);
    expect(IMPLICATIONS.filter((e) => e.basis === 'claimed').map((e) => e.to)).toEqual(['kakeya-maximal']);
    expect([...consequences([])]).toEqual([]);
    expect([...consequences(['nikodym'])]).toEqual(['nikodym']);
  });

  it('finds what implies the Kakeya set conjecture', () => {
    const s = strongerThan('kakeya-set');
    for (const id of ['local-smoothing', 'bochner-riesz', 'restriction', 'kakeya-maximal'] as const) expect(s.has(id)).toBe(true);
    expect(s.has('nikodym')).toBe(false);
  });
});
