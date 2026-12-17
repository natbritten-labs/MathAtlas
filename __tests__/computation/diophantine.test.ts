import { describe, expect, it } from 'vitest';
import { BOOKER_33, DIOPHANTINE_PRESETS, DiophantineSearch, ModularSearch, PolyError, evaluate, parseEquation, polyToString, shell } from '@/lib/computation/diophantine';

const run = <T extends { status: string }>(s: { advance: (b: number) => T }) => {
  let p = s.advance(1e9);
  while (p.status === 'searching') p = s.advance(1e9);
  return p;
};

describe('Diophantine equations', () => {
  it('parses and expands', () => {
    expect(polyToString(parseEquation('x^2 - 2y^2 = 1'))).toBe('x^2 - 2y^2 - 1 = 0');
    expect(polyToString(parseEquation('(x+y)^2 - 3xy = 2(x-1)'))).toBe('x^2 - xy + y^2 - 2x + 2 = 0');
    expect(polyToString(parseEquation('x³ + y³ + z³ = 33'))).toBe('x^3 + y^3 + z^3 - 33 = 0');
    expect(() => parseEquation('b*a - a b')).toThrow(PolyError);
  });

  it('reports parse errors with positions', () => {
    for (const bad of ['', 'x^', '(x', 'x^100', 'a+b+c+d+e', '3=3', 'x $ y', '(x+y+z+1)^12', 'x = 1 = 2', '1'.repeat(40) + 'x']) {
      expect(() => parseEquation(bad), bad).toThrow(PolyError);
    }
  });

  it('enumerates each shell exactly once', () => {
    for (const dim of [1, 2, 3])
      for (const r of [0, 1, 2, 3]) {
        const pts = [...shell(dim, r)].map((p) => p.join(','));
        expect(new Set(pts).size).toBe(pts.length);
        expect(pts.length).toBe((2 * r + 1) ** dim - (r ? (2 * r - 1) ** dim : 0));
      }
  });

  it('finds Pell solutions and the three cubes for 29', () => {
    const pell = run(new DiophantineSearch(parseEquation('x^2 - 2y^2 = 1'), 100, 50));
    const sols = pell.solutions.map((s) => s.join(','));
    for (const s of ['1,0', '3,2', '17,12', '99,70']) expect(sols).toContain(s);
    const p = parseEquation('x^3 + y^3 + z^3 = 29');
    const c = new DiophantineSearch(p, 5).advance(1e9);
    expect(c.solutions.length).toBeGreaterThan(0);
    for (const s of c.solutions) expect(evaluate(p, s.map(BigInt))).toBe(BigInt(0));
  });

  it('is exact past 2^53', () => {
    // x^4 - 10^16 = 0 has the root 10^4; y^4 = 10^16 + 1 has none.
    const p = new DiophantineSearch(parseEquation('x^4 = 10000000000000000'), 10_001).advance(1e9);
    expect(p.solutions.map((s) => s[0]).sort((a, b) => a - b)).toEqual([-10000, 10000]);
    expect(new DiophantineSearch(parseEquation('x^4 = 10000000000000001'), 10_001).advance(1e9).solutions).toEqual([]);
  });

  it('proves no solutions by a modulus where there is one', () => {
    const want: Record<string, number | null> = { 'two-squares': 4, 'cubes-4': 9, 'three-squares': 8, pell: null, 'cubes-29': null, 'cubes-33': null };
    for (const pr of DIOPHANTINE_PRESETS) {
      const m = run(new ModularSearch(parseEquation(pr.equation)));
      if (want[pr.id] === null) expect(m.status, pr.id).toBe('gave-up');
      else {
        expect(m.status, pr.id).toBe('obstruction');
        expect(m.modulus).toBe(want[pr.id]);
      }
    }
  });

  it('Booker’s solution for 33 checks out, beyond any box the page searches', () => {
    expect(evaluate(parseEquation('x^3 + y^3 + z^3 = 33'), [...BOOKER_33])).toBe(BigInt(0));
    const p = new DiophantineSearch(parseEquation('x^3 + y^3 + z^3 = 33'), 30).advance(1e9);
    expect(p.status).toBe('gave-up');
    expect(p.solutions).toEqual([]);
  });
});
