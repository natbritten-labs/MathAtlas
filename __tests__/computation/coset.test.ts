import { describe, expect, it } from 'vitest';
import { CosetEnumeration, GROUP_PRESETS, PresentationError, TrivialitySearch, enumerateCosets, expandWord, freeReduce, parsePresentation } from '@/lib/computation/coset';
import { MORTALITY_PRESETS, MortalitySearch, determinant, multiply, parseMatrices } from '@/lib/computation/mortality';

const order = (rels: string) => enumerateCosets(parsePresentation(rels)).progress;

describe('coset enumeration', () => {
  it('finds the orders of finite groups', () => {
    const cases: [string, number][] = [
      ['a^2, b^3, (ab)^2', 6],
      ['a^2, b^3, (ab)^3', 12],
      ['a^2, b^3, (ab)^4', 24],
      ['a^2, b^3, (ab)^5', 60],
      ['a^2, b^2, (ab)^6', 12],
      ['a^7', 7],
      ['a^2, b^3, c^5, abc', 60],
      ['aba^-1 = b^2, bab^-1 = a^2', 1],
    ];
    for (const [r, n] of cases) {
      const p = order(r);
      expect(p.status, r).toBe('closed');
      expect(p.live, r).toBe(n);
    }
  });

  it('gives up on infinite groups at its cap', () => {
    for (const r of ['ab = ba', 'bab^-1 = a^2', 'a^3, b^3, (ab)^3']) expect(enumerateCosets(parsePresentation(r), 3000).progress.status, r).toBe('gave-up');
  });

  it('decides words in a finite group', () => {
    const { enumeration } = enumerateCosets(parsePresentation('a^2, b^3, (ab)^5'));
    expect(enumeration.isIdentity(expandWord('(ab)^5'))).toBe(true);
    expect(enumeration.isIdentity('ab')).toBe(false);
    expect(enumeration.isIdentity('aa')).toBe(true);
    expect(enumeration.isIdentity('bbb')).toBe(true);
    const open = new CosetEnumeration(parsePresentation('ab = ba'), 100);
    expect(open.isIdentity('ab')).toBeNull();
  });

  it('expands words and presentations', () => {
    expect(expandWord('(ab)^3')).toBe('ababab');
    expect(expandWord('a^-2 b')).toBe('AAb');
    expect(expandWord('b a⁻¹')).toBe('bA');
    expect(freeReduce('abBAa')).toBe('a');
    expect(parsePresentation('ab = ba').relators).toEqual(['abAB']);
    for (const bad of ['', '(ab', 'a^x', 'a^99', 'ab)', 'a = b = c', 'abcde', 'a^1 = a']) expect(() => parsePresentation(bad), bad).toThrow(PresentationError);
  });

  it('proves short words trivial by inserting relators, and gives up otherwise', () => {
    for (const g of GROUP_PRESETS.filter((g) => g.id !== 'bs')) {
      const s = new TrivialitySearch(parsePresentation(g.relators), expandWord(g.word), 24, 60_000);
      let p = s.advance(1e9);
      while (p.status === 'searching') p = s.advance(1e9);
      expect(p.status, g.id).toBe('trivial');
      const chain = p.chain!;
      expect(chain[chain.length - 1]).toBe('');
    }
    // ab is not trivial in ℤ², so the search can only give up.
    const s = new TrivialitySearch(parsePresentation('ab = ba'), 'ab', 10, 5000);
    let p = s.advance(500);
    while (p.status === 'searching') p = s.advance(500);
    expect(p.status).toBe('gave-up');
  });
});

describe('matrix mortality', () => {
  const solve = (text: string, cap = 50_000) => {
    const s = new MortalitySearch(parseMatrices(text), cap);
    let p = s.advance(1e9);
    while (p.status === 'searching') p = s.advance(1e9);
    return { p, ms: parseMatrices(text) };
  };

  it('finds shortest zero products and checks them', () => {
    const want: Record<string, string> = { short: 'mortal', invertible: 'immortal', stuck: 'gave-up', long: 'mortal' };
    for (const pr of MORTALITY_PRESETS) {
      const { p, ms } = solve(pr.text, 20_000);
      expect(p.status, pr.id).toBe(want[pr.id]);
      if (p.product) {
        const prod = p.product.map((i) => ms[i]).reduce((a, b) => multiply(a, b));
        expect(prod.flat().every((x) => x === 0)).toBe(true);
      }
    }
    expect(solve(MORTALITY_PRESETS.find((p) => p.id === 'short')!.text).p.product).toEqual([0, 1, 0]);
    expect(solve(MORTALITY_PRESETS.find((p) => p.id === 'long')!.text).p.product!.length).toBe(18);
  });

  it('a finite set of products with no zero is a proof', () => {
    // A projection and a swap generate finitely many products, and one is zero; a projection alone never is.
    expect(solve('1 0; 0 0').p.status).toBe('immortal');
    expect(determinant([[1, 2], [3, 4]])).toBe(-2);
    expect(determinant([[2, 0, 0], [0, 3, 0], [0, 0, 4]])).toBe(24);
  });

  it('rejects malformed matrices', () => {
    for (const bad of ['', '1 2 3', '1 0; 0', '1 0; 0 1\n1 0 0; 0 1 0; 0 0 1', 'a b; c d', '100 0; 0 1', '1 0; 0 1\n'.repeat(7)]) expect(() => parseMatrices(bad), bad).toThrow();
  });
});
