// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { cx } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { circle, findSpecialPoints, turnsAlong } from '@/lib/complex/find';

const box = { left: -4, right: 4, bottom: -4, top: 4 };
const find = (s: string, b = box) =>
  findSpecialPoints(formula(s), b)
    .map((p) => `${p.order}@${(p.z.re + 0).toFixed(4)},${(p.z.im + 0).toFixed(4)}`.replace(/-0\.0000/g, '0.0000'))
    .sort();

describe('finding zeros and poles', () => {
  it.each([
    ['z', ['1@0.0000,0.0000']],
    ['(z^2-1)/(z^2+1)', ['1@1.0000,0.0000', '1@-1.0000,0.0000', '-1@0.0000,1.0000', '-1@0.0000,-1.0000']],
    ['z^3(z-2)^2/(z+i)^4', ['3@0.0000,0.0000', '2@2.0000,0.0000', '-4@0.0000,-1.0000']],
    ['sin(z)', ['1@0.0000,0.0000', '1@3.1416,0.0000', '1@-3.1416,0.0000']],
    ['sin(z)/z', ['1@3.1416,0.0000', '1@-3.1416,0.0000']],
    ['e^z', []],
    ['e^z - 1', ['1@0.0000,0.0000']],
    ['gamma(z)', ['-1@0.0000,0.0000', '-1@-1.0000,0.0000', '-1@-2.0000,0.0000', '-1@-3.0000,0.0000', '-1@-4.0000,0.0000']],
    ['log(z)', ['1@1.0000,0.0000']],
    ['(z-1)(z-1.01)', ['1@1.0000,0.0000', '1@1.0100,0.0000']],
    ['e^(1/z)', []],
    ['conj(z)', ['-1@0.0000,0.0000']],
  ])('%s', (s, want) => expect(find(s)).toEqual([...want].sort()));

  it('sees zeros on a cut or not at all, never a false one', () => {
    for (const s of ['sqrt(z)', 'sqrt(z^2-1)', 'z^(1/3)', 'log(z)^2+40']) expect(find(s)).toEqual([]);
  });

  it.each([['z^40', 40], ['z^64', 64], ['1/z^40', -40], ['z^20-1', 20]])('counts high orders: %s', (s, order) => {
    const points = findSpecialPoints(formula(s), box);
    expect(points.reduce((n, p) => n + p.order, 0)).toBe(order);
    if (s !== 'z^20-1') expect(points).toEqual([{ z: cx(0), order }]);
  });

  it('finds zeros on the edge of the view and just inside it', () => {
    expect(find('(z-4)(z+4)(z-4i)')).toHaveLength(3);
    expect(find('z-3.999')).toHaveLength(1);
    expect(find('z-4.02')).toHaveLength(0);
  });

  it('finds exactly the zeros and poles of random rational functions', () => {
    let seed = 3;
    const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let k = 0; k < 200; k++) {
      const orders = new Map<string, number>();
      let source = '1';
      for (let j = 0; j < 6; j++) {
        const [x, y] = [0, 1].map(() => (next() * 8 - 4).toFixed(1).replace('-0.0', '0.0'));
        const n = (1 + Math.floor(next() * 3)) * (next() < 0.5 ? -1 : 1);
        orders.set(`${x},${y}`, (orders.get(`${x},${y}`) ?? 0) + n);
        source += `*(z-(${x})-(${y})i)^(${n})`;
      }
      const want = [...orders].filter(([, n]) => n).map(([at, n]) => `${n}@${at.split(',').map((v) => Number(v).toFixed(4))}`);
      expect(find(source), source).toEqual(want.sort());
    }
  });

  it('works at any zoom', () => {
    expect(find('(z-1)(z-1.0001)', { left: 0.9995, right: 1.0005, bottom: -0.0005, top: 0.0005 })).toHaveLength(2);
    expect(find('z^2+1', { left: -1e3, right: 1e3, bottom: -1e3, top: 1e3 })).toHaveLength(2);
  });

  it('stays quick and bounded beside an essential singularity', () => {
    const t = performance.now();
    expect(findSpecialPoints(formula('sin(1/z)'), { left: -0.5, right: 0.5, bottom: -0.5, top: 0.5 }).length).toBeGreaterThan(10);
    expect(performance.now() - t).toBeLessThan(3000);
  });

  it('counts turns along a loop', () => {
    const f = formula('z^3/(z-3)');
    expect(turnsAlong(f.at, circle(cx(0), 1, 12))).toBe(3);
    expect(turnsAlong(f.at, circle(cx(0), 4, 12))).toBe(2);
    expect(turnsAlong(formula('sqrt(z)').at, circle(cx(0), 1, 12))).toBeNull();
  });
});
