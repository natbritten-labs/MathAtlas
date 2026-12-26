import { describe, expect, it } from 'vitest';
import { compareS, textS } from '@/lib/number-systems/surreal';
import { dayText, longSigns, plainS, walk } from '@/lib/number-systems/surreal-tree';

const paths = (() => {
  const out: string[] = [];
  const grow = (path: string, bands: number) => {
    const own = ['', '+', '-', '++', '+-', '-+', '--'].map((s) => path + s);
    out.push(...own);
    if (bands) for (const p of ['', '+', '-']) for (const j of p ? ['A', 'B'] : ['A', 'B', 'R', 'L']) grow(path + p + j, bands - 1);
  };
  grow('', 3);
  return out;
})();
/** + is above the end of a shorter row of signs, and − is below it. */
const order = (a: string, b: string) => {
  const [x, y] = [longSigns(a), longSigns(b)];
  const v = (c: string | undefined) => (c === '+' ? 1 : c === '-' ? -1 : 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (v(x[i]) !== v(y[i])) return Math.sign(v(x[i]) - v(y[i]));
  return 0;
};
describe('the tree of surreal numbers', () => {
  it('has the names one expects', () => {
    const name = (p: string) => plainS(walk(p).value);
    expect(['', '+', '-', '+-', '++', 'R', 'R+', 'R-', 'RR', 'RL', 'L', 'A', 'A+', 'A-', 'AL', 'AR', '+B', 'RA', 'RRL', 'ARR'].map(name))
      .toEqual(['0', '1', '−1', '1/2', '2', 'ω', 'ω + 1', 'ω − 1', '2ω', 'ω/2', '−ω', 'ε', '2ε', 'ε/2', 'ε²', '√ε', '1 − ε', 'ω + ε', '3ω/2', '2√ε']);
    expect(['', '++', 'R', 'R-', 'RL', 'AL+'].map((p) => dayText(walk(p)))).toEqual(['0', '2', 'ω', 'ω + 1', 'ω·2', 'ω·2 + 1']);
  });
  it('puts the numbers in the same order by value, by signs and by place on the page', () => {
    const nodes = paths.map(walk).sort((a, b) => compareS(a.value, b.value));
    expect(nodes.length).toBeGreaterThan(3000);
    for (let i = 1; i < nodes.length; i++) {
      const [a, b] = [nodes[i - 1], nodes[i]];
      const same = `${a.path} ${b.path} ${textS(a.value)} ${textS(b.value)}`;
      expect(compareS(a.value, b.value), same).toBe(-1);
      expect(order(a.path, b.path), same).toBe(-1);
      expect(a.x < b.x, same).toBe(true);
    }
  });
});
