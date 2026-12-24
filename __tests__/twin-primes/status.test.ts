import { describe, expect, it } from 'vitest';
import { BOUND_STEPS, CLAIMED_BOUNDS, CLAIM_ANATOMY, LOWEST_CLAIM, PARITY_BARRIER, STATUS_BOARD, STATUS_DATE, STATUS_DATE_TEXT, bestBound } from '@/lib/twin-primes/status';
import { NAMED_TUPLES, narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { isAdmissible } from '@/lib/twin-primes/admissible';
import { TWIN_PRIMES_PAGES } from '@/lib/twin-primes-config';

describe('where it stands', () => {
  it('is dated 24 December 2026 and calls the conjecture open', () => {
    expect(STATUS_DATE).toBe('2026-12-24');
    expect(STATUS_DATE_TEXT).toBe('24 December 2026');
    expect(STATUS_BOARD.find((s) => s.id === 'conjecture')?.kind).toBe('open');
    expect(STATUS_BOARD.filter((s) => s.kind === 'claimed').map((s) => s.id)).toEqual(['axiom-212', 'openai-186', 'later-claims']);
    expect(STATUS_BOARD.find((s) => s.id === 'stadlmann')?.kind).toBe('preprint');
  });

  it('links only to lessons that exist', () => {
    const slugs = new Set(TWIN_PRIMES_PAGES.map((p) => p.slug));
    for (const s of STATUS_BOARD) if (s.lesson) expect(slugs.has(s.lesson), s.id).toBe(true);
  });

  it('has every bound in the k ≤ 342 range equal to H(k), the narrowest admissible k-tuple', () => {
    for (const s of BOUND_STEPS) {
      if (s.k && s.k <= 342) expect(narrowestWidth(s.k), s.who).toBe(s.bound);
    }
    // Zhang's 70 million came from k = 3.5 million without optimising the tuple.
    expect(BOUND_STEPS[0]).toMatchObject({ bound: 70_000_000, k: 3_500_000 });
  });

  it('lists every claim in date order, each matching the narrowest tuple of its size', () => {
    const dates = CLAIMED_BOUNDS.map((c) => c.date);
    expect([...dates].sort()).toEqual(dates);
    for (const c of CLAIMED_BOUNDS) {
      expect(c.date <= STATUS_DATE, c.who).toBe(true);
      expect(c.bound, c.who).toBeLessThan(246);
      expect(narrowestWidth(c.k), c.who).toBe(c.bound + (c.spanMinusTwo ? 2 : 0));
    }
    // Every 2026 step on the ladder is in the list.
    for (const s of BOUND_STEPS.filter((b) => b.kind === 'claimed' || b.kind === 'preprint')) {
      expect(CLAIMED_BOUNDS.some((c) => c.bound === s.bound && c.k === s.k), s.who).toBe(true);
    }
  });

  it('gives the best bound under each assumption', () => {
    expect(bestBound('none').bound).toBe(246);
    expect(bestBound('claims').bound).toBe(LOWEST_CLAIM.bound);
    expect(LOWEST_CLAIM).toMatchObject({ bound: 156, k: 34 });
    expect(bestBound('eh').bound).toBe(12);
    expect(bestBound('geh').bound).toBe(PARITY_BARRIER);
  });

  it('rechecks the tuple behind each anatomy, and marks the 2026 claims as resting on assumed inputs', () => {
    for (const a of CLAIM_ANATOMY) {
      const t = NAMED_TUPLES.find((n) => n.id === a.id);
      expect(t, a.id).toBeDefined();
      expect(isAdmissible(t!.tuple)).toBe(true);
      expect(a.inputs[0].status).toBe('checked-here');
      expect(a.inputs.some((i) => i.status === 'assumed')).toBe(true);
    }
    // The bound each tuple gives matches the step on the ladder.
    for (const id of ['polymath-246', 'axiom-212', 'openai-186'] as const) {
      const t = NAMED_TUPLES.find((n) => n.id === id)!.tuple;
      expect(BOUND_STEPS.some((s) => s.k === t.length && s.bound === t[t.length - 1])).toBe(true);
    }
  });
});
