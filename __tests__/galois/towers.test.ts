import { describe as suite, expect, it } from 'vitest';
import { brick, CARDS, floorsOf } from '@/components/GaloisTheory/Fields/monomials';
import { kindOfNest } from '@/components/GaloisTheory/Fields/nested';
import { deg, poly } from '@/lib/galois/exact';
import { findGroup } from '@/lib/galois/finder';

const value = (t: string) => t.split(' + ').reduce((s, p) => { const m = /^(\d*)(?:√(\d+))?(\/2)?$/.exec(p)!; return s + ((m[1] ? Number(m[1]) : 1) * (m[2] ? Math.sqrt(Number(m[2])) : 1)) / (m[3] ? 2 : 1); }, 0);
const card = (n: string) => CARDS.find((c) => c.name === n)!;
suite('towers and nested roots', () => {
  it('counts degrees floor by floor, whatever the order', () => {
    const all = (ns: string[]) => floorsOf(ns.map(card)).map((f) => f.degree);
    expect(all(['√2', '√3', '√6'])).toEqual([2, 2, 1]);
    expect(all(['∜2', '√2'])).toEqual([4, 1]);
    expect(all(['√2', '∜2'])).toEqual([2, 2]);
    expect(all(['⁶√2', '∛2', '√2'])).toEqual([6, 1, 1]);
    expect(all(['√2', '⁶√2'])).toEqual([2, 3]);
    expect(all(['∛2', '⁶√2'])).toEqual([3, 2]);
    expect(all(['√3', 'i', '√−3'])).toEqual([2, 2, 1]);
    expect(all(['∜2', '√3', '√5', 'i', '∛2']).reduce((a, b) => a * b)).toBe(96);
    expect(floorsOf([card('√2'), card('∜2')])[1].power).toBe('√2');
    expect(floorsOf([card('√2'), card('⁶√2')])[1].power).toBe('√2');
  });
  it('names each brick once', () => {
    const top = floorsOf(['∜2', '√3', '√5', 'i', '∛2'].map(card)).at(-1)!.basis;
    expect(new Set(top.map(brick)).size).toBe(96);
  });
  it('untangles nested roots correctly and agrees with the group finder', () => {
    for (const n of [2, 3, 5, 6]) for (let a = 1; a <= 9; a++) for (let b = 1; b <= 4; b++) {
      const k = kindOfNest(a, b, n);
      if (k.flat) expect(value(k.text), `${a} ${b} ${n} ${k.text}`).toBeCloseTo(Math.sqrt(a + b * Math.sqrt(n)), 9);
      const g = findGroup(poly(a * a - n * b * b, 0, -2 * a, 0, 1));
      if ('error' in g) throw new Error(g.error);
      const want = { inside: 'C_{2}', plain: 'V_{4}', ring: 'C_{4}', tangled: 'D_{4}' }[k.kind];
      if (k.kind === 'inside') expect(Math.max(...g.factors.map(deg))).toBe(2);
      else expect(g.name, `${a} ${b} ${n}`).toBe(want);
    }
  });
});
