import { describe, expect, it } from 'vitest';
import {
  heightOf,
  leanLists,
  periodSize,
  signsBoundSize,
  skolemBoundSize,
  skolemExplicitExact,
  slog2,
  slog2FromLog2,
  slog2Tower,
  towerExact,
} from '@/lib/skolem/claim';
import { SKOLEM_POSITIVITY_PARTS, SKOLEM_PROBLEM_PARTS, STATEMENTS_ARCHIVE, STATUS_BOARD, STATUS_DATE, TIMELINE } from '@/lib/skolem/status';
import { SKOLEM_PAGES } from '@/lib/skolem-problem-config';

describe('the bounds in SkolemProblem.lean', () => {
  it('tower is as defined: tower(0, x) = x, tower(h + 1, x) = 2^tower(h, x)', () => {
    expect(towerExact(0, 7)).toBe(BigInt(7));
    expect(towerExact(1, 3)).toBe(BigInt(8));
    expect(towerExact(3, 2)).toBe(BigInt(65536));
    expect(towerExact(4, 2)?.toString(2).length).toBe(65537);
    expect(towerExact(5, 2)).toBeNull();
  });

  it('skolemExplicit with a low tower, by hand, matches the exact evaluator', () => {
    // N = 1, M = 1, inner tower height 0 and constant 0: F = 1, P = 4! = 24,
    // R = 1·2²⁴·48·(1·(1·2)¹)¹, 2^2^tower(0, 3) = 256,
    // T = 2·(2·256)·(1 + 24·2 + R + 2·(2·2)·3) + R + 1, B = 2·(24·(T + 1)) + 1 + 24.
    const R = BigInt(2) ** BigInt(24) * BigInt(96);
    const T = BigInt(1024) * (BigInt(73) + R) + R + BigInt(1);
    const B = BigInt(48) * (T + BigInt(1)) + BigInt(25);
    expect(skolemExplicitExact(1, 1, { height: 0, constant: 0 })).toBe(B);
  });

  it('the size estimate agrees with exact values wherever they can be computed', () => {
    for (const [N, M, height, constant] of [
      [1, 0, 0, 0],
      [1, 1, 0, 5],
      [1, 3, 0, 13],
      [1, 20, 0, 9],
      [1, 2, 1, 1],
      [2, 0, 0, 0],
    ] as const) {
      const exact = skolemExplicitExact(N, M, { height, constant })!;
      expect(exact, `${N} ${M}`).not.toBeNull();
      const est = skolemBoundSize(N, M, { height, constant });
      // log₂ B = tower(height + 1, x) + δ
      const top = Number(towerExact(height + 1, est.x));
      const log2B = exact.toString(2).length - 1;
      expect(Math.abs(top + est.delta - log2B), `${N} ${M} ${height} ${constant}`).toBeLessThan(1.01);
    }
  });

  it('the real bound: a tower of six 2s on x = 2N + N! + 440', () => {
    expect(skolemBoundSize(1, 1).x).toBe(443);
    expect(skolemBoundSize(3, 5).x).toBe(452);
    expect(skolemBoundSize(5, 5).x).toBe(570);
    expect(skolemBoundSize(6, 1).x).toBe(1172);
    expect(skolemBoundSize(4, 2).height).toBe(6);
    // log₁₀ six times: about 0.30103·x − 0.52139.
    expect(skolemBoundSize(1, 1).iteratedLog10).toBeCloseTo(132.835, 3);
    // The correction δ is huge but far below tower(5, x), whose log₂ is tower(4, x) > 2^2^2^443.
    for (let N = 1; N <= 8; N++) {
      for (const M of [0, 1, 20, 1e6]) {
        const b = skolemBoundSize(N, M);
        expect(Number.isFinite(b.log2log2Delta), `${N} ${M}`).toBe(true);
        expect(b.log2log2Delta).toBeLessThan(1e6);
      }
    }
    // For N = 3 and M ≥ 1, δ ≈ P·log₂(M + 1): its log₂ is log₂ P ≈ 8.47 × 10⁸.
    expect(skolemBoundSize(3, 1).log2Delta).toBeCloseTo(periodSize(3).log2P, 0);
  });

  it('skolemPeriod(N) = ((2·N!)^(N!+1))!', () => {
    expect(periodSize(1).exact).toBe(BigInt(24));
    const f64 = Array.from({ length: 64 }, (_, i) => BigInt(i + 1)).reduce((a, b) => a * b, BigInt(1));
    expect(periodSize(2).exact).toBe(f64);
    // 12⁷ = 35,831,808; log₂((12⁷)!) by Stirling.
    expect(periodSize(3).log2Base).toBeCloseTo(7 * Math.log2(12), 10);
    expect(periodSize(3).log2P / Math.log2(10)).toBeGreaterThan(2.5e8);
    expect(periodSize(3).log2P / Math.log2(10)).toBeLessThan(2.6e8);
    expect(periodSize(6).log2P).toBe(Infinity);
    expect(Number.isFinite(periodSize(8).log2log2P)).toBe(true);
  });

  it('signsExplicit is a tower of seven 2s on k! + H + 490', () => {
    expect(signsBoundSize(3, 10)).toMatchObject({ x: 506, height: 7 });
    expect(signsBoundSize(5, 0).x).toBe(610);
    expect(Number.isFinite(signsBoundSize(NaN, Infinity).x)).toBe(true);
  });

  it('the super-logarithm adds one per exponential', () => {
    for (const y of [0.5, 1, 3, 17, 1000]) expect(slog2(2 ** y)).toBeCloseTo(1 + slog2(y), 10);
    expect(slog2(1)).toBe(0);
    expect(slog2(2)).toBe(1);
    expect(slog2(4)).toBe(2);
    expect(slog2(16)).toBe(3);
    expect(slog2(65536)).toBe(4);
    expect(slog2FromLog2(65536)).toBeCloseTo(5, 12);
    expect(slog2Tower(6, 443)).toBeGreaterThan(9);
    expect(slog2Tower(6, 443)).toBeLessThan(10);
    expect(slog2(0)).toBe(-1);
    expect(slog2(NaN)).toBe(-1);
  });

  it('reads N, M and the two list conventions from a recurrence', () => {
    expect(heightOf([2, -4, 4], [0, 0, 1])).toBe(4);
    const lists = leanLists([2, -4, 4], [0, 0, 1]);
    expect(lists.recSeqList).toEqual([[2, -4, 4], [0, 0, 1]]);
    expect(lists.listRecurrence).toEqual([[4, -4, 2], [0, 0, 1]]);
  });
});

describe('the status board', () => {
  it('is dated and well formed', () => {
    expect(STATUS_DATE).toBe('2026-12-09');
    expect(STATEMENTS_ARCHIVE.sha256).toMatch(/^[0-9a-f]{64}$/);
    const ids = STATUS_BOARD.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const slugs = new Set(SKOLEM_PAGES.map((p) => p.slug));
    for (const s of STATUS_BOARD) {
      expect(s.summary.length).toBeGreaterThan(10);
      expect(s.source.length).toBeGreaterThan(5);
      if (s.lesson) expect(slugs.has(s.lesson), s.id).toBe(true);
    }
    for (const k of ['decidable', 'proved', 'conditional', 'open', 'claimed']) expect(STATUS_BOARD.some((s) => s.kind === k), k).toBe(true);
  });

  it('lists the seven conjuncts of SkolemProblem.lean in order', () => {
    expect(SKOLEM_PROBLEM_PARTS.map((p) => p.name)).toEqual([
      'SkolemDecidable',
      'SkolemZeroSet',
      'skolemBound_explicit',
      'computable_skolemExplicit',
      'positivityDecision',
      'skolemZerosPeriodic_explicit',
      'positivity_explicit',
    ]);
    expect(SKOLEM_POSITIVITY_PARTS.find((p) => p.name === 'PositivityOrderFive')?.standing).toBe('known');
  });

  it('has a timeline in order from 1934 to 2026', () => {
    expect(TIMELINE[0].year).toBe(1934);
    expect(TIMELINE[TIMELINE.length - 1].year).toBe(2026);
    for (let i = 1; i < TIMELINE.length; i++) expect(TIMELINE[i].year).toBeGreaterThanOrEqual(TIMELINE[i - 1].year);
  });
});
