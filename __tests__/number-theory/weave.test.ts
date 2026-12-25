import { describe, expect, it } from 'vitest';
import { parseExpression, residueCounts, valueMod, valueOf, valuesUpTo, type Expression } from '@/lib/number-theory/weave';

const ok = (s: string) => { const e = parseExpression(s); if ('error' in e) throw new Error(e.error); return e as Expression; };

describe('expressions on a clock', () => {
  it('reads the usual notation', () => {
    const f: [string, (x: number, y: number) => number][] = [
      ['x^2 + y^2', (x, y) => x * x + y * y], ['2x² − 5y²', (x, y) => 2 * x * x - 5 * y * y], ['x(x+1)', (x) => x * (x + 1)],
      ['-x*y + 3', (x, y) => -x * y + 3], ['(x+y)^3 - 7', (x, y) => (x + y) ** 3 - 7], ['xy', (x, y) => x * y],
    ];
    for (const [s, g] of f) for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) {
      expect(valueOf(ok(s).node, x, y) + 0, s).toBe(g(x, y) + 0);
      for (const m of [1, 2, 7, 12]) expect(valueMod(ok(s).node, x, y, m) + 0).toBe((((g(x, y) % m) + m) % m) + 0);
    }
  });

  it('rejects what it cannot read', () => {
    for (const bad of ['', ' ', '(', ')', '()', 'x^', 'x^y', 'x^99', 'z', 'x+', '3.5', '√2', '1/0', '99999999', '((((((((((((((x']) expect(parseExpression(bad), bad).toHaveProperty('error');
  });

  it('finds the classical obstructions', () => {
    const missing = (s: string, m: number) => residueCounts(ok(s), m).flatMap((c, r) => (c ? [] : [r]));
    expect(missing('x^2', 4)).toEqual([2, 3]);
    expect(missing('x^2+y^2', 4)).toEqual([3]);
    expect(missing('x^3+y^3', 9)).toEqual([3, 4, 5, 6]);
    const hits = valuesUpTo(ok('x^2+y^2'), 50, 8);
    for (let n = 0; n <= 50; n++) if (n % 4 === 3) expect(hits.has(n)).toBe(false);
    expect(hits.get(25)).toBeDefined();
    expect(residueCounts(ok('x*y'), 6).reduce((a, b) => a + b)).toBe(36);
  });
});
