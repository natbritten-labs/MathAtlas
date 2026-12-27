import { describe, expect, it } from 'vitest';
import { readPoly, primitive, type Rat, showP } from '@/lib/galois/exact';
import { factorQ, findGroup, primesUpTo, splitting, subgroupsOf, transitive, typeShares, type Finding } from '@/lib/galois/finder';

const read = (s: string): Rat[] => { const r = readPoly(s); if ('error' in r) throw new Error(r.error); return r.p; };
const find = (s: string): Finding => { const r = findGroup(read(s)); if ('error' in r) throw new Error(`${s}: ${r.error}`); return r; };
/** Groups from the LMFDB number field tables, from Cohen’s and Dummit’s examples, and from hand computation. */
const TABLE: [string, string][] = [
  ['x^2-2', 'C_{2}'], ['x^2-4', 'the trivial group'], ['x^3-2', 'S_{3}'], ['x^3-3x+1', 'C_{3}'], ['x^3-x^2-2x+1', 'C_{3}'], ['x^3-x-1', 'S_{3}'], ['(x^2-2)(x-3)', 'C_{2}'],
  ['x^4+x^3+x^2+x+1', 'C_{4}'], ['x^4-5x^2+5', 'C_{4}'], ['x^4+1', 'V_{4}'], ['x^4-10x^2+1', 'V_{4}'], ['x^4-2', 'D_{4}'], ['x^4-x^3+x^2+x+1', 'D_{4}'],
  ['x^4+8x+12', 'A_{4}'], ['x^4-2x^3+2x^2+2', 'A_{4}'], ['x^4-x-1', 'S_{4}'], ['x^4-x+1', 'S_{4}'], ['(x^2-2)(x^2-3)', 'V_{4}'], ['(x^2-2)(x^2-8)', 'C_{2}'], ['(x^3-2)(x-1)', 'S_{3}'],
  ['x^5+x^4-4x^3-3x^2+3x+1', 'C_{5}'], ['x^5-x^4-12x^3+21x^2+x-5', 'C_{5}'], ['x^5-5x+12', 'D_{5}'], ['x^5-x^4+2x^3-x^2+x+2', 'D_{5}'], ['x^5-2x^4+2x^3-x^2+1', 'D_{5}'],
  ['x^5-2', 'F_{20}'], ['x^5+15x+12', 'F_{20}'], ['x^5+20x+16', 'A_{5}'], ['x^5-x^4+2x^2-2x+2', 'A_{5}'], ['x^5+x^4-2x^2-2x-2', 'A_{5}'],
  ['x^5-x-1', 'S_{5}'], ['x^5-4x+2', 'S_{5}'], ['x^5-6x+3', 'S_{5}'], ['(x^3-2)(x^2+3)', 'S_{3}'], ['(x^3-2)(x^2-2)', 'S_{3} × C_{2}'], ['(x^3-3x+1)(x^2-2)', 'C_{6}'], ['(x^4-2)(x-1)', 'D_{4}'],
  ['x^5+x+1', 'S_{3} × C_{2}'], ['3x^5-15x+5', 'S_{5}'], ['x^5/2-x/3-1/7', 'S_{5}'],
];
describe('the group finder', () => {
  it.each(TABLE)('%s has group %s', (p, g) => expect(find(p).name).toBe(g));
  it('finds a group whose cycle types cover what primes show, in the right proportions', () => {
    const primes = primesUpTo(20000);
    for (const p of ['x^5-5x+12', 'x^5+20x+16', 'x^4-2', 'x^5-2', 'x^3-2']) {
      const f = find(p);
      const rows = splitting(primitive(read(p)), primes).filter((r) => r.type);
      const shares = typeShares(f.perms);
      for (const r of rows) expect(shares.map((s) => s.type)).toContain(r.type);
      for (const s of shares) expect(Math.abs(rows.filter((r) => r.type === s.type).length / rows.length - s.share)).toBeLessThan(0.03);
    }
  });
  it('factors over the fractions', () => {
    const f = factorQ(read('(x^2-2)(x^2-3)(x+1/2)')).map((q) => showP(q)).sort();
    expect(f).toEqual(['x + 1/2', 'x^{2} − 2', 'x^{2} − 3']);
    expect(factorQ(read('x^4+4')).map((q) => showP(q)).sort()).toEqual(['x^{2} + 2x + 2', 'x^{2} − 2x + 2']);
    expect(factorQ(read('x^4+1'))).toHaveLength(1);
    expect(factorQ(read('x^5-x-1'))).toHaveLength(1);
  });
  it('knows all subgroups and transitive groups', () => {
    expect([1, 2, 3, 4, 5].map((n) => subgroupsOf(n).length)).toEqual([1, 2, 6, 30, 156]);
    expect(transitive(5).map((t) => t.name)).toEqual(['S_{5}', 'A_{5}', 'F_{20}', 'D_{5}', 'C_{5}']);
    expect(transitive(4).map((t) => t.name).sort()).toEqual(['A_{4}', 'C_{4}', 'D_{4}', 'S_{4}', 'V_{4}']);
  });
  it('survives repeated roots, large numbers and nonsense', () => {
    expect(find('(x-1)^5').name).toBe('the trivial group');
    expect(find('(x^2-2)^2*x').name).toBe('C_{2}');
    expect(find('x^5-1000000x+999999').order).toBeGreaterThan(20);
    expect(findGroup(read('7'))).toHaveProperty('error');
    expect(findGroup(read('x^6-x-1'))).toHaveProperty('error');
    expect(findGroup(read('x^5-99999999999999x^4+99999999999999'))).toBeDefined();
  });
});
