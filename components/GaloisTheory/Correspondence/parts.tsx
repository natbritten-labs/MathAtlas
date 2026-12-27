import { plain } from '@/lib/galois/exact';
import type { Correspondence, FieldId, GaloisField } from '@/lib/galois/fields';
import type { Complex } from '@/lib/complex/arithmetic';
import { seeded } from '@/lib/group-theory/perm';
import { asGroup } from '@/lib/group-theory/finite';
import { describe } from '@/lib/group-theory/catalogue';
import { disc, fade, INK, line, ring, SMALL, tags } from '../shared/kit';

export const CHOICES: { value: FieldId; label: string }[] = [
  { value: 'd4', label: 'x^{4} − 2' }, { value: 's3', label: 'x^{3} − 2' }, { value: 'v', label: '√2 and √3' }, { value: 'c3', label: 'x^{3} − 3x + 1' },
  { value: 'z7', label: '7-gon' }, { value: 'z15', label: '15-gon' }, { value: 'z17', label: '17-gon' }, { value: 'z24', label: '24-gon' }, { value: 'q8', label: 'Dedekind’s field' }, { value: 'f20', label: 'x^{5} − 2' },
];
export const kindOf = (F: GaloisField, H: readonly number[]) => (H.length === 1 ? 'e' : describe(H.length === F.group.n ? F.group : asGroup(F.group, H).group));
/** Where a node sits: groups with the largest on top, fields the same way, so one is the other upside down. */
export const nodeAt = (L: Correspondence, i: number, w: number, h: number, fields: boolean): [number, number] => {
  const { x, y } = L.place[i];
  const up = fields ? 1 - y : y;
  return [26 + x * (w - 52), h - 34 - up * (h - 68)];
};
export const nearest = (L: Correspondence, x: number, y: number, w: number, h: number, fields: boolean): number | null => {
  let [best, d] = [-1, 34];
  L.subgroups.forEach((_, i) => { const [a, b] = nodeAt(L, i, w, h, fields); const e = Math.hypot(a - x, b - y); if (e < d) [best, d] = [i, e]; });
  return best < 0 ? null : best;
};
const isIn = (a: readonly number[], b: readonly number[]) => a.every((v) => b.includes(v));
export function drawLattice(ctx: CanvasRenderingContext2D, L: Correspondence, names: readonly string[], w: number, h: number, { fields, chosen, other, moved }: { fields: boolean; chosen: number; other?: number | null; moved?: readonly number[] }) {
  const colour = fields ? INK.one : INK.two;
  const at = (i: number) => nodeAt(L, i, w, h, fields);
  const S = L.subgroups;
  L.below.forEach((bs, i) => bs.forEach((b) => {
    // Lit: everything between the chosen one and the bottom of its own lattice.
    const lit = fields ? isIn(S[chosen], S[b]) : isIn(S[i], S[chosen]);
    const [p, q] = [at(i), at(b)];
    line(ctx, p[0], p[1], q[0], q[1], lit ? fade(colour, 0.9) : 'rgba(148, 163, 184, 0.28)', lit ? 2.4 : 1.2);
  }));
  S.forEach((H, i) => {
    const [x, y] = at(i);
    const lit = fields ? isIn(S[chosen], H) : isIn(H, S[chosen]);
    const normal = L.families[L.family[i]].length === 1;
    const r = i === chosen ? 9 : 6.5;
    disc(ctx, x, y, r + 2, INK.background);
    if (normal) disc(ctx, x, y, r, lit ? colour : fade(colour, 0.4));
    else { disc(ctx, x, y, r, INK.background); ring(ctx, x, y, r - 1, lit ? colour : fade(colour, 0.5), 2.4); }
    if (i === chosen) ring(ctx, x, y, 14, INK.exact, 2);
    if (i === other) ring(ctx, x, y, 14, INK.out, 2);
  });
  const tag = tags(ctx, w);
  const order = S.map((_, i) => i).sort((a, b) => Number(b === chosen) - Number(a === chosen) || Number(b === other) - Number(a === other) || Number(moved?.includes(b)) - Number(moved?.includes(a)) || L.families[L.family[a]].length - L.families[L.family[b]].length);
  for (const i of order) { const [x, y] = at(i); const up = L.place[i].y === (fields ? 0 : 1); tag(plain(names[i]), x, y + (up ? -20 : 21), i === chosen ? INK.exact : i === other ? INK.out : INK.dim, 'center', SMALL); }
}
/** Every small whole-number combination of a basis, as points of the plane. */
export function cloud(F: GaloisField, basis: readonly (readonly { n: bigint; d: bigint }[])[], reach: number, limit = 2400): Complex[] {
  const v = basis.map((b) => F.tower.value(b));
  const out: Complex[] = [];
  const most = v.length <= 1 ? 6 : v.length === 2 ? 14 : v.length === 3 ? 5 : 2;
  const every = (2 * most + 1) ** v.length;
  const random = seeded(5);
  // All small combinations where that is possible, and otherwise a sample of them.
  for (let i = 0; i < Math.min(every, 9000) && out.length < limit; i++) {
    let [re, im, code] = [0, 0, i];
    for (const z of v) {
      const c = every <= 9000 ? (code % (2 * most + 1)) - most : Math.floor(random() * (2 * most + 1)) - most;
      code = Math.floor(code / (2 * most + 1));
      re += c * z.re;
      im += c * z.im;
    }
    if (Math.hypot(re, im) <= reach * 1.5) out.push({ re, im });
  }
  return out;
}
