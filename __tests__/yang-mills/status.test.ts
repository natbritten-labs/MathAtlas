import { describe, expect, it } from 'vitest';
import { REQUIREMENTS, THEORIES } from '@/lib/yang-mills/axioms';
import { SU2_4D } from '@/lib/yang-mills/data';
import { CASES, CONDITIONS, EVENTS, provenBeta, spacingFm } from '@/lib/yang-mills/status';

describe('the axiom ledger', () => {
  it('gives every theory a verdict on every requirement, and no theory all of them', () => {
    for (const t of THEORIES) {
      expect(Object.keys(t.verdicts).sort()).toEqual(REQUIREMENTS.map((r) => r.id).sort());
      expect(Object.values(t.verdicts).every((v) => v === 'yes')).toBe(false);
    }
    for (const r of REQUIREMENTS) expect(THEORIES.some((t) => t.verdicts[r.id] === 'yes')).toBe(true);
  });
});

describe('the status board', () => {
  it('is in order, with unique titles and a source for each entry', () => {
    const years = EVENTS.map((e) => e.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(new Set(EVENTS.map((e) => e.title)).size).toBe(EVENTS.length);
    for (const e of EVENTS) expect(e.source.length).toBeGreaterThan(5);
  });
  it('calls nothing from 2026 a proof, since none of it had been refereed', () => {
    for (const e of EVENTS) if (e.year >= 2026) expect(['assessed', 'preprint', 'unverified']).toContain(e.kind);
  });
  it('claims a gap in the continuum for nothing', () => {
    const ids = CONDITIONS.map((c) => c.id);
    for (const c of CASES) {
      for (const h of c.has) expect(ids).toContain(h);
      expect(c.has.includes('gap') && c.has.includes('continuum')).toBe(false);
    }
  });
});

describe('how far the proofs reach', () => {
  it('converts the proved range to Wilson’s normalisation', () => {
    expect(provenBeta(2)).toBeCloseTo(1 / 12, 12);
    expect(provenBeta(3)).toBeCloseTo(0.1875, 12);
  });
  it('gives a spacing that falls with β, joins the data and is proton-sized at the edge', () => {
    for (const n of [2, 3] as const) {
      let before = Infinity;
      for (let b = 0.02; b < 18; b *= 1.05) {
        const { fm, source } = spacingFm(n, b);
        if (source === 'between') continue;
        expect(fm).toBeLessThan(before);
        before = fm;
      }
      expect(spacingFm(n, provenBeta(n)).fm).toBeGreaterThan(0.8);
      expect(spacingFm(n, provenBeta(n)).fm).toBeLessThan(1);
    }
    const last = SU2_4D[SU2_4D.length - 1];
    expect(spacingFm(2, last.beta).fm).toBeCloseTo((last.sqrtSigma[0] * 197.327) / 440, 9);
    expect(spacingFm(2, 1).source).toBe('expansion');
    expect(spacingFm(2, 2).source).toBe('between');
  });
});
