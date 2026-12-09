import { describe, expect, it } from 'vitest';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { convergentTable, dirichletHits, MAX_SWEEP_Q, nearestFraction, sweep } from '@/lib/diophantine/approx';
import { farey, newInFarey, neighboursUnimodular, sternBrocotPath, sternBrocotTree } from '@/lib/diophantine/farey';

const B = (n: number) => BigInt(n);

describe('nearest fractions and Dirichlet hits', () => {
  it('finds 22/7 and 355/113 for π', () => {
    const pi = numberValue('pi', 60);
    const f7 = nearestFraction(pi, 7);
    expect(f7.p).toBe(B(22));
    expect(f7.signed).toBeCloseTo(Math.PI - 22 / 7, 14);
    expect(f7.scaled).toBeCloseTo(49 * Math.abs(Math.PI - 22 / 7), 10);
    expect(nearestFraction(pi, 113).p).toBe(B(355));
  });

  it('clamps junk denominators', () => {
    const a = numberValue('sqrt2', 60);
    expect(nearestFraction(a, Number.NaN).q).toBe(1);
    expect(nearestFraction(a, 0).q).toBe(1);
    expect(nearestFraction(a, 1e12).q).toBe(MAX_SWEEP_Q);
    expect(Number.isFinite(nearestFraction(a, 1e12).scaled)).toBe(true);
  });

  it('counts the q with q²|α − p/q| < 1, convergents among them', () => {
    const pts = sweep(numberValue('phi', 60), 1000);
    const hits = dirichletHits(pts);
    // Every Fibonacci denominator up to 1000 qualifies (14 of them from 1 to 987, with 1 twice as q).
    expect(hits).toBeGreaterThanOrEqual(14);
    expect(hits).toBeLessThan(200);
  });
});

describe('convergent table', () => {
  it('alternates sides and passes Legendre’s test', () => {
    const rows = convergentTable(numberValue('pi', 200), numberCF('pi', 200), 30);
    expect(rows.slice(0, 4).map((r) => `${r.p}/${r.q}`)).toEqual(['3/1', '22/7', '333/106', '355/113']);
    rows.forEach((r, i) => {
      expect(r.side).toBe(i % 2 === 0 ? 1 : -1);
      expect(r.scaled).toBeLessThan(1);
      expect(Number.isFinite(r.log10err)).toBe(true);
    });
    // 355/113 is famously close: q²|π − 355/113| ≈ 0.0034.
    expect(rows[3].scaled).toBeCloseTo(0.00340, 4);
    expect(rows[3].legendre).toBe(true);
  });

  it('stops where the precision ends and survives junk', () => {
    const rows = convergentTable(numberValue('e', 30), numberCF('e', 30), 1000);
    expect(rows.length).toBeGreaterThan(3);
    expect(rows.every((r) => 2 * Math.log10(Number(r.q)) + 8 <= 30)).toBe(true);
    expect(convergentTable(numberValue('e', 60), numberCF('e', 60), Number.NaN)).toHaveLength(1);
  });
});

describe('Farey levels and the Stern–Brocot tree', () => {
  it('lists the fractions new at each level', () => {
    expect(newInFarey(6).map((f) => `${f.p}/${f.q}`)).toEqual(['1/6', '5/6']);
    expect(newInFarey(1)).toHaveLength(2);
    expect(newInFarey(Number.NaN)).toHaveLength(2);
    expect(neighboursUnimodular(farey(30))).toBe(true);
    expect(neighboursUnimodular([{ p: 0, q: 1 }, { p: 2, q: 3 }])).toBe(false);
  });

  it('builds the tree in number-line order and contains the path', () => {
    const t = sternBrocotTree(4);
    expect(t).toHaveLength(31);
    for (let i = 1; i < t.length; i++) expect(t[i].p / t[i].q).toBeGreaterThan(t[i - 1].p / t[i - 1].q);
    expect(t.find((n) => n.depth === 0)).toMatchObject({ p: 1, q: 1 });
    const path = sternBrocotPath([1, 2, 2, 2], 5);
    for (const s of path.steps) expect(t.some((n) => n.p === s.node.p && n.q === s.node.q)).toBe(true);
    expect(sternBrocotTree(100)).toHaveLength(2 ** 10 - 1);
    expect(sternBrocotTree(Number.NaN)).toHaveLength(1);
  });
});

describe('best approximations by brute force', () => {
  it('agrees with the convergents and semiconvergents', async () => {
    const { bestApproximationsFirstKind, bruteBestFirstKind } = await import('@/lib/diophantine/approx');
    for (const id of ['pi', 'e', 'cbrt2', 'log2'] as const) {
      const a = numberValue(id, 80);
      const brute = bruteBestFirstKind(a, 5000).map((b) => `${b.p}/${b.q}`);
      const fast = bestApproximationsFirstKind(a, numberCF(id, 80), B(5000)).map((b) => `${b.p}/${b.q}`);
      expect(brute, id).toEqual(fast);
    }
    expect(bruteBestFirstKind(numberValue('pi', 60), Number.NaN)).toHaveLength(1);
  });
});
