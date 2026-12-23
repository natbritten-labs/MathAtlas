import { describe, expect, it } from 'vitest';
import { claimedBoundExcludes, claimedConstantLogs, CONSEQUENCES, STATEMENT_FILES, STATUS_BOARD, STATUS_DATE } from '@/lib/abc/status';
import { ellStar, isOddPrime, IUT_EVENTS, PROOF_CHAIN, thetaScaleFactor, thetaScaleFactorBySum } from '@/lib/abc/iut';
import { ABC_PAGES } from '@/lib/abc-conjecture-config';
import { RECORD_TRIPLES } from '@/lib/abc/records';

const slugs = new Set(ABC_PAGES.map((p) => p.slug));

describe('the status board', () => {
  it('marks the December 2026 Lean proofs as checked, not as refereed theorems', () => {
    expect(STATUS_DATE).toBe('2026-12-23');
    const checked = STATUS_BOARD.filter((s) => s.kind === 'checked');
    expect(checked.map((s) => s.id)).toEqual(['abc', 'openai', 'alpoge', 'beal']);
    for (const s of checked) expect(s.detail).toMatch(/refereed?/);
    expect(STATUS_BOARD.find((s) => s.id === 'powerful')!.kind).toBe('claimed');
    expect(STATUS_BOARD.find((s) => s.id === 'iut')!.kind).toBe('disputed');
  });

  it('links only to lessons that exist', () => {
    for (const s of STATUS_BOARD) if (s.lesson) expect(slugs.has(s.lesson), s.id).toBe(true);
    for (const c of CONSEQUENCES) if (c.lesson) expect(slugs.has(c.lesson), c.id).toBe(true);
  });

  it('lists the 41 statement files read from the archive, each with one sorry', () => {
    expect(STATEMENT_FILES).toHaveLength(41);
    expect(STATEMENT_FILES.reduce((s, f) => s + f[1], 0)).toBe(7424);
    expect(STATEMENT_FILES.every((f) => f[2] === 1)).toBe(true);
    expect(new Set(STATEMENT_FILES.map((f) => f[0])).size).toBe(41);
  });
});

describe('the claimed explicit constant', () => {
  it('is a tower of three twos', () => {
    expect(claimedConstantLogs(0)).toMatchObject({ epsilon: 1, log2log2log2K: 90 });
    expect(claimedConstantLogs(9).log2log2log2K).toBe(198);
    expect(claimedConstantLogs(Number.NaN).log2log2log2K).toBe(90);
    expect(claimedConstantLogs(1e9).log2log2log2K).toBe(12 * 1000 + 90);
  });

  it('never rules out a triple anyone can write down', () => {
    for (const r of RECORD_TRIPLES.slice(0, 20)) {
      const l2c = Math.log2(Number(r.c));
      const l2r = Math.log2(Number(r.rad));
      for (const n of [0, 5, 50]) expect(claimedBoundExcludes(l2c, l2r, n)).toBe(false);
    }
    // Even log₂ c = 10^300 is nowhere near log₂ K.
    expect(claimedBoundExcludes(1e300, 1, 0)).toBe(false);
  });
});

describe('the IUT record and the hexagon arithmetic', () => {
  it('has dated events in order', () => {
    const dates = IUT_EVENTS.map((e) => e.date);
    expect([...dates].sort()).toEqual(dates);
    expect(IUT_EVENTS.every((e) => e.source.length > 0)).toBe(true);
  });

  it('computes the scale factor (1/ℓ*)(1² + … + ℓ*²)', () => {
    for (const ell of [3, 5, 7, 11, 13, 101]) expect(thetaScaleFactor(ell)).toBeCloseTo(thetaScaleFactorBySum(ell), 12);
    expect(ellStar(13)).toBe(6);
    expect(thetaScaleFactor(13)).toBeCloseTo(91 / 6, 12);
    expect(thetaScaleFactor(3)).toBe(1);
    expect(isOddPrime(97)).toBe(true);
    expect(isOddPrime(2)).toBe(false);
    expect(isOddPrime(91)).toBe(false);
  });

  it('places the disagreement at Corollary 3.12 only', () => {
    const disputed = PROOF_CHAIN.filter((s) => Object.values(s.status).some((v) => v !== 'not disputed'));
    expect(disputed.map((s) => s.id)).toEqual(['cor-312']);
  });
});
