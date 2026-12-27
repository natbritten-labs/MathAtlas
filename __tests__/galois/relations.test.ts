import { describe, expect, it } from 'vitest';
import { RELATIONS } from '@/components/GaloisTheory/Group/relations';
import { readElt } from '@/lib/galois/elements';
import { galoisField } from '@/lib/galois/fields';
import { allPerms } from '@/lib/galois/symmetric';

const holds = (id: keyof typeof RELATIONS, rule: string, p: readonly number[]) => {
  const F = galoisField(RELATIONS[id].id);
  const letters = Object.fromEntries(F.roots.map((_, i) => ['ABCDEF'[i], F.roots[p[i]]]));
  const [a, b] = rule.split('=').map((s) => readElt(s, F.tower, letters));
  if ('error' in a || 'error' in b) throw new Error(rule);
  return F.tower.eq(a.e, b.e);
};
describe('relations between roots', () => {
  it.each(Object.keys(RELATIONS))('%s: the listed rules single out the Galois group', (id) => {
    const F = galoisField(RELATIONS[id].id);
    const group = new Set(F.group.perms!.map((p) => p.join()));
    for (const p of allPerms(F.roots.length)) expect(RELATIONS[id].rules.every((r) => holds(id, r, p)), `${id} ${p.join()}`).toBe(group.has(p.join()));
  });
});
it('reads numbers of a field', () => {
  const F = galoisField('d4');
  const t = F.tower;
  const l = { i: t.gen(0), r: t.gen(1) };
  const show = (s: string) => { const v = readElt(s, t, l); return 'e' in v ? t.show(v.e) : 'error'; };
  expect(show('(1+i)^2')).toBe('2i');
  expect(show('1/(1+r)')).toBe('−1 + ∜2 − ∜2^{2} + ∜2^{3}');
  expect(show('r^4 - 2')).toBe('0');
  for (const bad of ['', '1/0', 'x', '(1', '2^', 'r^-0)', '1/(r^4-2)']) expect(show(bad)).toBe('error');
});
