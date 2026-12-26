import { describe, expect, it } from 'vitest';
import * as N from '@/lib/number-systems/numerals';
import * as B from '@/lib/number-systems/bases';
import * as L from '@/lib/number-systems/line';
import { decimalQ, q, textQ, toNumber } from '@/lib/real-analysis/rational';

describe('old numerals', () => {
  it('writes and reads Roman numbers', () => {
    expect(N.roman(1994)).toBe('MCMXCIV');
    expect(N.plainRoman(9)).toBe('VIIII');
    for (let n = 1; n < 4000; n += 7) { expect(N.fromRoman(N.roman(n))).toBe(n); expect(N.fromRoman(N.plainRoman(n))).toBe(n); }
  });
  it('adds Roman numbers by merging letters', () => {
    for (const [a, b] of [[4, 9], [1994, 17], [444, 555], [3888, 111], [1, 1]]) expect(N.mergeRoman(a, b).at(-1)!.text).toBe(N.roman(a + b));
  });
  it('multiplies by doubling and on a lattice', () => {
    for (let a = 1; a < 90; a += 4) for (let b = 1; b < 90; b += 7) {
      expect(N.doubling(a, b).product).toBe(a * b);
      expect(N.lattice(a, b).carried.reduceRight((s, d) => 10 * s + d, 0)).toBe(a * b);
    }
  });
  it('adds in places', () => {
    for (const base of [10, 20, 60]) for (const [x, y] of [[999, 1], [3599, 3601], [0, 5], [1234, 8766]]) {
      const c = N.addPlaces(x, y, base);
      expect(c.sum.reduce((s, d) => s * base + d, 0)).toBe(x + y);
      c.sum.forEach((d, i) => expect(c.raw[i] + (c.carries[i] ?? 0) - (i ? base * c.carries[i - 1] : 0)).toBe(d));
    }
  });
  it('reads the tablet', () => {
    expect(N.TABLET / 216000).toBeCloseTo(Math.SQRT2, 5);
    expect(N.TABLET).toBe(N.bestSixties(Math.SQRT2, 3));
    expect(N.textSixties(N.sixties(30 * N.TABLET, 3))).toBe('42;25,35');
  });
});
describe('strange bases', () => {
  it('reads back what it writes', () => {
    for (const id of ['ten', 'two', 'minustwo', 'minusten', 'balanced', 'factorial', 'golden', 'twindragon'] as const)
      for (let n = B.NEGATIVES[id] ? -200 : 0; n <= 400; n++) {
        const [x, y] = B.readBack(id, B.write(id, n));
        expect(x).toBeCloseTo(n, 6);
        expect(y).toBeCloseTo(0, 9);
      }
  });
  it('uses the digits it may', () => {
    for (let n = 0; n < 500; n++) {
      expect(B.write('golden', n).digits.join('')).not.toMatch(/11/);
      expect(Math.max(...B.write('minusten', -n).digits)).toBeLessThan(10);
      const f = B.write('factorial', n);
      f.digits.forEach((d, i) => expect(d).toBeLessThanOrEqual(f.places[i]));
    }
    expect(B.write('golden', 2).digits.join('')).toBe('1001');
    expect(B.write('golden', 2).places).toEqual([1, 0, -1, -2]);
    expect(B.write('minustwo', -1).digits).toEqual([1, 1]);
    expect(B.write('twindragon', 2).digits.join('')).toBe('1100');
    expect(B.write('twindragon', -1).digits.join('')).toBe('11101');
    expect(B.readBack('golden', B.write('golden', 999999))[0]).toBeCloseTo(999999, 4);
  });
  it('counts through the plane without repeating or missing a point', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 4096; n++) { const p = B.dragonPoint(n); seen.add(p.join()); expect(B.dragonIndex(p)).toBe(n); }
    expect(seen.size).toBe(4096);
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) expect(B.dragonPoint(B.dragonIndex([x, y])).map((v) => v + 0)).toEqual([x, y]);
  });
  it('weighs with 1, 3, 9, 27', () => { for (let n = -40; n <= 40; n++) expect(B.weigh(n, 4).reduce((s, d, i) => s + d * 3 ** i, 0)).toBe(n); });
});
describe('the endless line', () => {
  const star = (id: string) => L.STARS.find((s) => s.id === id)!;
  it('knows its stars to two hundred places', () => {
    expect(L.digitsAt(L.starPlace(star('pi')), 50)).toBe('3.14159265358979323846264338327950288419716939937510');
    expect(L.digitsAt(L.starPlace(star('root2')), 40)).toBe('1.4142135623730950488016887242096980785696');
    const r = L.asQ(L.starPlace(star('root2')));
    expect(decimalQ({ n: r.n * r.n, d: r.d * r.d }, 200)).toMatch(/^(2\.0{200}|1\.9{200})$/);
    for (const s of L.STARS) expect(typeof L.starPlace(s)).toBe('bigint');
  });
  it('finds the simplest fractions in a window, in order', () => {
    const c = L.starPlace(star('pi'));
    const m = L.simplest(c, L.halfWidth(2.3), 4).sort((a, b) => a.at - b.at);
    expect(m.length).toBe(15);
    expect(m.map((v) => textQ(v.value))).toContain('22/7');
    m.forEach((v, i) => { if (i) expect(v.at).toBeGreaterThan(m[i - 1].at); expect(Math.abs(v.at)).toBeLessThanOrEqual(1); });
    const deep = L.simplest(c, L.halfWidth(190), 3);
    expect(deep.length).toBe(7);
    expect(new Set(deep.map((v) => textQ(v.value))).size).toBe(7);
  });
  it.each([0, 0.5, 3, 40.25, 200])('has a sound window at depth %s', (z) => {
    const h = L.halfWidth(z);
    expect(toNumber(L.asQ(h)) / (4 * 10 ** -z)).toBeCloseTo(1, 6);
    const c = L.starPlace(star('e'));
    expect(L.within(c + h, c, h)).toBeCloseTo(1, 9);
    const t = L.decimals(c, h, z);
    expect(t.length).toBeGreaterThan(3);
    expect(t.length).toBeLessThan(45);
    expect(L.within(L.shifted(c, h, 0.5), c, h)).toBeCloseTo(0.5, 6);
  });
  it('reads what is typed or says why not', () => {
    expect(L.readPlace('0.5')).toBe(L.placeOf(q(1, 2)));
    expect(typeof L.readPlace('sqrt(3)+1')).toBe('bigint');
    for (const s of ['', 'abc(', '10^9', '1/0', 'sqrt(-1)', 'e^e^e^e']) expect(typeof L.readPlace(s)).toBe('string');
  });
});
describe('cutting by hand', () => {
  const surd = (s: string, p: string) => { const v = L.foreverSurd(s, p)!; return `${v.a},${v.b},${v.D},${v.c}`; };
  it('turns repeated choices into roots', () => {
    expect(surd('', 'RL')).toBe('1,1,5,2');
    expect(surd('R', 'LLRR')).toBe('0,1,2,1');
    expect(surd('R', 'LRR')).toBe('0,1,3,1');
    for (const [s, p] of [['LLR', 'RRL'], ['RRRL', 'LR'], ['', 'LLLR']]) {
      const w = s + p.repeat(12);
      const c = L.cutBy(w);
      const v = L.foreverSurd(s, p)!.value;
      expect(v).toBeGreaterThan(c.lo.n / c.lo.d - 1e-12);
      expect(v).toBeLessThan(c.hi.n / c.hi.d + 1e-12);
    }
    expect(L.foreverSurd('R', 'RRR')).toBeNull();
  });
  it('sees a pattern and its continued fraction', () => {
    expect(L.repeatingTail('RLLRRLLRRLLRR')).toEqual({ start: 'R', period: 'LLRR' });
    expect(L.repeatingTail('RRRRRR')).toBeNull();
    expect(L.runLengths('RLLRR')).toEqual([1, 2, 2]);
    expect(L.runLengths('LLR')).toEqual([0, 2, 1]);
  });
});
describe('decimals with a tail', () => {
  const v = (s: string, b = 10) => { const r = L.readTail(s, b); return typeof r === 'string' ? r : textQ(r.value); };
  it('knows that 0.999… is 1', () => {
    expect(v('0.(9)')).toBe('1');
    expect(v('0.1(6)')).toBe('1/6');
    expect(v('0.(2)', 3)).toBe('1');
    expect(v('0.24(9)')).toBe('1/4');
    expect(L.otherName('0.', '9')).toBe('1');
    expect(L.otherName('0.25', '')).toBe('0.24(9)');
    expect(L.otherName('0.24', '9')).toBe('0.25');
    expect(L.otherName('1.', '')).toBe('0.(9)');
    expect(L.otherName('0.1', '6')).toBeNull();
    expect(L.otherName('0.', '')).toBeNull();
    expect(L.cutOff('0.1', '6', 6)).toBe('0.166666');
  });
  it.each(['', 'x', '0.1(', '1.2.3', '-1'])('refuses %s', (s) => expect(v(s)).toMatch(/Write it/));
  it('refuses digits the base does not have', () => expect(v('0.3', 3)).toMatch(/up to 2/));
});
