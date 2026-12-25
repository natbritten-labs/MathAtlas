import { describe, expect, it } from 'vitest';
import { checkFile, arithmeticKernel } from '@/lib/proof-assistants/session';
import { support } from '@/lib/proof-assistants/support';

const file = (text: string) => {
  const r = checkFile(text, arithmeticKernel());
  expect(r.lines.every((l) => l.ok)).toBe(true);
  return support(r.kernel, r.lines.map((l) => l.name));
};
const ladder = `axiom a : 0 = 1
theorem b : 0 = 1 := a
theorem c : 0 = 1 := trans b (trans (symm a) a)
theorem d : 0 = 1 := trans c (trans (symm a) b)`;

describe('what a theorem rests on, as a picture', () => {
  it('keeps a free slot in every row a line crosses', () => {
    const g = file(ladder);
    const row = (id: string) => g.rows.findIndex((r) => r.some((s) => s.id === id));
    for (const n of g.nodes) for (const u of n.uses) {
      const way = g.route(n.name, u);
      expect([way[0], way.at(-1)]).toEqual([n.name, u]);
      way.forEach((id, i) => expect(row(id)).toBe(row(n.name) - i));
      for (const id of way.slice(1, -1)) expect(g.rows.flat().find((s) => s.id === id)!.name).toBeUndefined();
    }
    expect(g.route('d', 'a')).toHaveLength(4);
  });
  it('has no empty rows, and copes with an empty file', () => {
    const g = file('theorem t : 0 = 0 := Eq.refl');
    expect(g.rows.map((r) => r.length)).toEqual([1]);
    expect(support(arithmeticKernel(), []).nodes).toEqual([]);
  });
});
