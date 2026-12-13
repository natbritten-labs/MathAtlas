import { describe, expect, it } from 'vitest';
import { checkSumFormula, evaluate, formatExpPoly, formatRational, isZero, parseExpression, shift, type ExpPoly } from '@/lib/proofs/inductionAlgebra';
import { SUM_PRESETS, claimHolds, horseStep, runDominoes, stepValid, stepValidFrom, type DominoClaimId } from '@/lib/proofs/induction';

function parse(src: string): ExpPoly {
  const r = parseExpression(src);
  if (!r.ok) throw new Error(`${src}: ${r.error}`);
  return r.expr;
}

const value = (e: ExpPoly, k: number) => formatRational(evaluate(e, k));

describe('parsing formulas', () => {
  it('reads polynomials with implicit multiplication and unicode', () => {
    expect(formatExpPoly(parse('n(n+1)/2'))).toBe('k²/2 + k/2');
    expect(formatExpPoly(parse('(n+1)²'), 'n')).toBe('n² + 2·n + 1');
    expect(value(parse('2n − 3·n'), 5)).toBe('−5');
    expect(value(parse('n^0'), 7)).toBe('1');
    expect(value(parse('2^-2'), 0)).toBe('1/4');
  });

  it('reads exponentials with linear exponents', () => {
    const e = parse('2^(n+1) - 1');
    expect(formatExpPoly(e)).toBe('2·2^k − 1');
    expect(value(e, 10)).toBe('2047');
    expect(value(parse('3^(2n)'), 2)).toBe('81');
    expect(value(parse('2^(n-3)'), 3)).toBe('1');
  });

  it('rejects bad input with a message rather than throwing', () => {
    for (const bad of ['', ' ', 'abc', 'x+1', 'n+i', '1/0', '()', '√2', '3.5', '(n+1', 'n+1)', 'n^n', 'n^13', '(1/2)^n', '2^(n^2)', 'n/n', '1e9', '9'.repeat(30), 'n^-1', '0^n', '101^n', '20^(6n)', '+', 'n'.repeat(200)]) {
      const r = parseExpression(bad);
      expect(r.ok, bad).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    }
  });

  it('accepts the awkward inputs that are valid formulas', () => {
    expect(parseExpression('0').ok).toBe(true);
    expect(parseExpression('-1').ok).toBe(true);
    expect(parseExpression('-0').ok).toBe(true);
    expect(parseExpression('99999999999').ok).toBe(true);
  });

  it('caps degrees as polynomials are multiplied', () => {
    expect(parseExpression('(n+1)^12').ok).toBe(true);
    expect(parseExpression('(n+1)^12 * n').ok).toBe(false);
  });
});

describe('the shift k ↦ k + 1', () => {
  it('agrees with evaluation at k + 1', () => {
    const e = parse('3n^4 - n/7 + 5*2^n + n*3^(n+1)');
    const s = shift(e);
    for (let k = 0; k < 12; k++) expect(evaluate(s, k)).toEqual(evaluate(e, k + 1));
  });
});

describe('checking summation formulas', () => {
  it('proves every correct preset symbolically and matches its table', () => {
    for (const p of SUM_PRESETS.filter((p) => !p.id.includes('fails'))) {
      const c = checkSumFormula(parse(p.summand), parse(p.closed), p.start);
      expect(c.baseHolds, p.id).toBe(true);
      expect(c.stepHolds, p.id).toBe(true);
      expect(isZero(c.residual)).toBe(true);
      expect(c.firstFailure).toBeNull();
    }
  });

  it('finds the step working but the base failing for (n² + n + 1)/2', () => {
    const c = checkSumFormula(parse('i'), parse('(n^2+n+1)/2'), 1);
    expect(c.baseHolds).toBe(false);
    expect(formatRational(c.baseLeft)).toBe('3/2');
    expect(c.stepHolds).toBe(true);
    expect(c.firstFailure).toBe(1);
  });

  it('finds the base working but the step failing for Σ i³ = n²', () => {
    const c = checkSumFormula(parse('i^3'), parse('n^2'), 1);
    expect(c.baseHolds).toBe(true);
    expect(c.stepHolds).toBe(false);
    expect(formatExpPoly(c.residual)).toBe('k³ + 3·k² + k');
    expect(c.stepZeros).toEqual([]);
    expect(c.firstFailure).toBe(2);
  });

  it('rejects a formula that agrees with the sum for five rows, by its step', () => {
    const preset = SUM_PRESETS.find((q) => q.id === 'late-fails')!;
    const c = checkSumFormula(parse(preset.summand), parse(preset.closed), preset.start);
    expect(c.baseHolds).toBe(true);
    expect(c.rows.slice(0, 5).every((r) => r.equal)).toBe(true);
    expect(c.firstFailure).toBe(6);
    expect(c.stepHolds).toBe(false);
    expect(c.stepZeros).toEqual([1, 2, 3, 4]);
  });

  it('the symbolic step agrees with the exact step at every k, on random formulas', () => {
    // Soundness check: the step is declared to hold exactly when g(k) + f(k + 1) = g(k + 1) for
    // k = 0 … 30, computed in exact rationals, so a false step is never accepted.
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const atoms = ['n', '2^n', '3^n', 'n^2', 'n^3', '1', '2^(n+1)', 'n*2^n', '1/2', '(n+1)', '4^n'];
    const term = () => `${Math.floor(rand() * 5) - 2}*${atoms[Math.floor(rand() * atoms.length)]}*${atoms[Math.floor(rand() * atoms.length)]}`;
    let accepted = 0;
    for (let t = 0; t < 600; t++) {
      const fs = `${term()} + ${term()}`;
      const gs = rand() < 0.5 ? `${term()} + ${term()} + ${term()}` : fs;
      const f = parseExpression(fs);
      const g = parseExpression(gs);
      if (!f.ok || !g.ok) continue;
      const c = checkSumFormula(f.expr, g.expr, 0);
      let exact = true;
      for (let k = 0; k <= 30 && exact; k++) {
        const lhs = evaluate(g.expr, k);
        const add = evaluate(f.expr, k + 1);
        const rhs = evaluate(g.expr, k + 1);
        exact = lhs.n * add.d * rhs.d + add.n * lhs.d * rhs.d === rhs.n * lhs.d * add.d;
      }
      expect(c.stepHolds, `${fs} | ${gs}`).toBe(exact);
      if (c.stepHolds) accepted++;
    }
    expect(accepted).toBeGreaterThan(0);
  });

  it('reports isolated k where a wrong step happens to hold', () => {
    // g(n) = n² claimed for Σ (2i − 1) starting at 1, but with summand 3i − 2: residual 3(k+1) − 2 − (2k + 1) = k.
    const c = checkSumFormula(parse('3i - 2'), parse('n^2'), 0);
    expect(c.stepZeros).toEqual([0]);
  });

  it('sums of powers match the OEIS', () => {
    // A000330 (square pyramidal numbers) and A000537 (sums of cubes).
    const sq = checkSumFormula(parse('i^2'), parse('n(n+1)(2n+1)/6'), 1);
    expect(sq.rows.map((r) => formatRational(r.sum))).toEqual(['1', '5', '14', '30', '55', '91', '140', '204', '285', '385']);
    const cu = checkSumFormula(parse('i^3'), parse('(n(n+1)/2)^2'), 1);
    expect(cu.rows.map((r) => formatRational(r.sum)).slice(0, 6)).toEqual(['1', '9', '36', '100', '225', '441']);
  });
});

describe('dominoes', () => {
  const params = { b: 2, p: 2, tenths: 5 };
  const ids: DominoClaimId[] = ['power-beats-poly', 'factorial-beats-power', 'bernoulli', 'never-even'];

  it('computes 2ⁿ > n² exactly', () => {
    const truth = Array.from({ length: 8 }, (_, n) => claimHolds('power-beats-poly', n, params));
    expect(truth).toEqual([true, true, false, false, false, true, true, true]);
    expect(stepValidFrom('power-beats-poly', params)).toBe(3);
  });

  it('every valid step is sound: P(k) and a valid step give P(k + 1)', () => {
    for (const id of ids)
      for (let b = 2; b <= 5; b++)
        for (let p = 1; p <= 6; p++)
          for (const tenths of [-30, -15, -10, -5, 0, 5, 30])
            for (let k = 0; k < 40; k++) {
              const ps = { b, p, tenths };
              if (stepValid(id, k, ps) && claimHolds(id, k, ps)) expect(claimHolds(id, k + 1, ps), `${id} ${b} ${p} ${tenths} ${k}`).toBe(true);
            }
  });

  it('the step threshold is where validity begins and stays', () => {
    for (let b = 2; b <= 5; b++)
      for (let p = 1; p <= 6; p++) {
        const ps = { b, p, tenths: 0 };
        const k0 = stepValidFrom('power-beats-poly', ps)!;
        expect(stepValid('power-beats-poly', k0, ps)).toBe(true);
        if (k0 > 1) expect(stepValid('power-beats-poly', k0 - 1, ps)).toBe(false);
        for (let k = k0; k < k0 + 50; k++) expect(stepValid('power-beats-poly', k, ps)).toBe(true);
      }
  });

  it('n! > 2ⁿ is proved from n = 4', () => {
    const run = runDominoes('factorial-beats-power', params, 4, 21);
    expect(run.provedForAll).toBe(true);
    expect(run.fallen.slice(4).every(Boolean)).toBe(true);
  });

  it('chains stop where the step fails', () => {
    const run = runDominoes('power-beats-poly', params, 0, 21);
    // The step bᵏ⁺¹ > b·kᵖ ≥ (k + 1)ᵖ is unavailable at k = 0, 1, 2, although P(1) happens to be true.
    expect(run.fallen.slice(0, 3)).toEqual([true, false, false]);
    expect(run.stopsAt).toBe(1);
    expect(runDominoes('power-beats-poly', params, 5, 21).provedForAll).toBe(true);
  });

  it('suggests a base where P is true and the step works, not just where the step works', () => {
    // The step for 2ⁿ > n² works from k = 3, but P(3) and P(4) are false: the working base is 5.
    expect(runDominoes('power-beats-poly', params, 0, 21).workingBase).toBe(5);
    expect(runDominoes('power-beats-poly', params, 3, 21).workingBase).toBe(5);
    expect(runDominoes('power-beats-poly', params, 7, 21).workingBase).toBe(7);
    expect(runDominoes('never-even', params, 0, 21).workingBase).toBeNull();
    expect(runDominoes('bernoulli', { ...params, tenths: -30 }, 0, 21).workingBase).toBeNull();
    for (const id of ['power-beats-poly', 'factorial-beats-power'] as DominoClaimId[])
      for (let b = 2; b <= 5; b++)
        for (let p = 1; p <= 6; p++) {
          const w = runDominoes(id, { b, p, tenths: 0 }, 0, 21).workingBase;
          if (w !== null) expect(runDominoes(id, { b, p, tenths: 0 }, w, 21).provedForAll, `${id} ${b} ${p}`).toBe(true);
        }
  });

  it('a step that always works proves nothing without a base', () => {
    const run = runDominoes('never-even', params, 0, 21);
    expect(run.stepAlwaysValid).toBe(true);
    expect(run.provedForAll).toBe(false);
    expect(run.truth.some(Boolean)).toBe(false);
  });

  it('Bernoulli fails for x = −3 at n = 5 and the step is unavailable', () => {
    const ps = { b: 2, p: 2, tenths: -30 };
    expect(claimHolds('bernoulli', 4, ps)).toBe(true);
    expect(claimHolds('bernoulli', 5, ps)).toBe(false);
    expect(stepValidFrom('bernoulli', ps)).toBeNull();
    expect(runDominoes('bernoulli', { ...ps, tenths: -10 }, 0, 21).provedForAll).toBe(true);
  });
});

describe('all horses are the same colour', () => {
  it('breaks only at the overlap line when k = 1', () => {
    const lines = horseStep([0, 1]);
    expect(lines.map((l) => l.status)).toEqual(['holds', 'holds', 'holds', 'broken', 'false']);
  });

  it('for k ≥ 2 a mixed herd fails the hypothesis, not the step', () => {
    const lines = horseStep([0, 0, 1]);
    expect(lines[3].status).toBe('holds');
    expect(lines.some((l) => l.status === 'hypothesis-fails')).toBe(true);
    expect(horseStep([2, 2, 2, 2]).every((l) => l.status === 'holds')).toBe(true);
  });
});
