import { describe, expect, it } from 'vitest';
import { DERIVATIONS, auditDerivation, fmt, solveByDividing, solveBySquaring, squaredQuadratic } from '@/lib/proofs/falseProofs';

const byId = (id: string) => DERIVATIONS.find((d) => d.id === id)!;

describe('false derivations, evaluated', () => {
  it('2 = 1 breaks at the division by a − b', () => {
    const audit = auditDerivation(byId('one-equals-two'), { a: 3, b: 0 });
    expect(audit.params).toEqual({ a: 3, b: 3 });
    expect(audit.lines.slice(0, 4).every((l) => l.holds)).toBe(true);
    expect(audit.firstFalse).toBe(4);
    expect(audit.firstIllegal).toBe(4);
    expect(audit.lines[4].illegal).toMatch(/dividing by 0/);
  });

  it('with a = b = 0 the false line moves but the illegal step does not', () => {
    const audit = auditDerivation(byId('one-equals-two'), { a: 0, b: 0 });
    expect(audit.firstIllegal).toBe(4);
    expect(audit.lines[4].holds).toBe(true);
    expect(audit.firstFalse).toBe(6);
    expect(audit.lines[6].illegal).toMatch(/b = 0/);
  });

  it('a = b breaks at the square root unless a = b already', () => {
    const audit = auditDerivation(byId('all-numbers-equal'), { a: 4, b: 5 });
    expect(audit.firstFalse).toBe(3);
    expect(audit.firstIllegal).toBe(3);
    expect(audit.lines[2].lhs).toBe(0.25);
    expect(audit.lines[3].illegal).toMatch(/u = −1\/2 and w = 1\/2/);
    const same = auditDerivation(byId('all-numbers-equal'), { a: 2, b: 2 });
    expect(same.firstFalse).toBe(-1);
    expect(same.firstIllegal).toBe(-1);
  });

  it('a = −a uses √(x²) = x, and a = 0 trips on the division instead', () => {
    expect(auditDerivation(byId('number-is-its-negative'), { a: 5, b: 0 }).firstIllegal).toBe(1);
    const zero = auditDerivation(byId('number-is-its-negative'), { a: 0, b: 0 });
    expect(zero.firstFalse).toBe(2);
    expect(zero.firstIllegal).toBe(2);
  });

  it('−a = a breaks where √x · √y = √(xy) is used on negatives', () => {
    const audit = auditDerivation(byId('product-of-roots'), { a: 1, b: 0 });
    expect(audit.firstFalse).toBe(2);
    expect(audit.firstIllegal).toBe(2);
    expect(auditDerivation(byId('product-of-roots'), { a: 0, b: 0 }).firstFalse).toBe(-1);
  });

  it('every slider extreme stays finite', () => {
    for (const d of DERIVATIONS) {
      for (const a of [-9, 0, 9]) {
        for (const b of [-9, 0, 9]) {
          for (const l of auditDerivation(d, { a, b }).lines) {
            expect(Number.isFinite(l.lhs) && Number.isFinite(l.rhs)).toBe(true);
          }
        }
      }
    }
  });

  it('prints halves and quarters as fractions', () => {
    expect(fmt(-0.5)).toBe('−1/2');
    expect(fmt(0.25)).toBe('1/4');
    expect(fmt(-0)).toBe('0');
    expect(fmt(-3)).toBe('−3');
  });
});

describe('one-way steps', () => {
  it('squaring √(x + 2) = x gains the root −1', () => {
    const run = solveBySquaring(2, 0);
    expect(run.disc).toBe(9);
    expect(run.candidates.map((c) => [c.exact, c.solves])).toEqual([
      ['−1', false],
      ['2', true],
    ]);
    expect(squaredQuadratic(2, 0)).toBe('x² − x − 2 = 0');
  });

  it('decides each candidate exactly, agreeing with substitution', () => {
    for (let a = -10; a <= 10; a++) {
      for (let b = -10; b <= 10; b++) {
        for (const c of solveBySquaring(a, b).candidates) {
          const x = c.value;
          const ok = x + a >= -1e-9 && Math.abs(Math.sqrt(Math.max(0, x + a)) - (x - b)) < 1e-9;
          expect(c.solves).toBe(ok);
        }
      }
    }
  });

  it('handles a double root and no roots', () => {
    expect(solveBySquaring(-1, 0).candidates).toEqual([]);
    const double = solveBySquaring(-2, 1.75);
    expect(double.disc).toBe(0);
    expect(solveBySquaring(-3, 3).candidates.map((c) => c.solves)).toEqual([true, true]);
  });

  it('dividing by x loses the root 0', () => {
    expect(solveByDividing(4)).toEqual({ divided: [4], actual: [0, 4] });
    expect(solveByDividing(-3)).toEqual({ divided: [-3], actual: [-3, 0] });
    expect(solveByDividing(0)).toEqual({ divided: [0], actual: [0] });
  });
});
