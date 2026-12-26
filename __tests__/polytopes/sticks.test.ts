import { describe, expect, it } from 'vitest';
import { BUNDLES, boxesOf, boxFaces, sumOfSticks } from '@/lib/polytopes/sticks';
import { counts, meshFromPoints, nameOf, volume } from '@/lib/polytopes/solids';
import { random, solve, sub, type Vec } from '@/lib/polytopes/vec';

const sums = (v: readonly Vec[]) => Array.from({ length: 2 ** v.length }, (_, s) => v.reduce<number[]>((p, x, i) => ((s >> i) & 1 ? p.map((c, k) => c + x[k]) : p), [0, 0, 0]));
const loose = (n: number, seed: number) => {
  const rnd = random(seed);
  return Array.from({ length: n }, () => [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
};
describe('sums of sticks', () => {
  const cases = [...BUNDLES.map((b) => ({ name: b.id, sticks: b.sticks })), ...[4, 5, 6].map((n) => ({ name: `${n} loose`, sticks: loose(n, n) }))];
  it.each(cases)('$name: faces and boxes agree with the hull of all sums', ({ sticks }) => {
    const m = meshFromPoints(sums(sticks));
    expect(sumOfSticks(sticks)).toHaveLength(m.faces.length);
    expect(sumOfSticks(sticks).map((f) => f.length).sort()).toEqual(m.faces.map((f) => f.length).sort());
    const boxes = boxesOf(sticks);
    expect(boxes.reduce((s, b) => s + b.volume, 0)).toBeCloseTo(volume(m), 8);
    // Points thrown into the solid lie in exactly one box.
    const rnd = random(3);
    for (let t = 0; t < 200; t++) {
      const p = sticks.reduce<number[]>((s, v) => {
        const r = rnd();
        return s.map((c, k) => c + r * v[k]);
      }, [0, 0, 0]);
      const holding = boxes.filter((b) => {
        const e = b.sticks.map((i) => sticks[i]);
        const x = solve([0, 1, 2].map((r) => e.map((v) => v[r])), sub(p, b.base))!;
        return x.every((v) => v > 0 && v < 1);
      });
      expect(holding).toHaveLength(1);
    }
    expect(boxFaces(boxes[0], sticks)).toHaveLength(6);
  });
  it('makes the solids it names', () => {
    const f = (id: string) => sumOfSticks(BUNDLES.find((b) => b.id === id)!.sticks).map((l) => l.length);
    expect(f('cube')).toEqual(Array(6).fill(4));
    expect(f('rhombic')).toEqual(Array(12).fill(4));
    expect(f('thirty')).toEqual(Array(30).fill(4));
    expect(f('swap').filter((v) => v === 6)).toHaveLength(8);
    const m = meshFromPoints(sums(BUNDLES[2].sticks));
    expect(counts(m)).toEqual({ V: 24, E: 36, F: 14 });
    expect(nameOf(m)?.name).toMatch(/truncated octahedron/i);
  });
  it('has n(n − 1) faces for sticks at loose directions', () => {
    for (const n of [3, 5, 8]) expect(sumOfSticks(loose(n, 40 + n))).toHaveLength(n * (n - 1));
  });
});
