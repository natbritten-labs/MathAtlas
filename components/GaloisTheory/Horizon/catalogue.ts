import { primitive, readPoly, type Rat } from '@/lib/galois/exact';
import { findGroup, typeShares, type Finding } from '@/lib/galois/finder';

export interface Entry {
  id: string;
  name: string;
  order: number;
  degree: number;
  /** Whole coefficients, constant term first. */
  c: bigint[];
  /** Cycle types of the group on the roots with their shares. */
  shares: [string, number][];
  /** Whether the finder proves the group. */
  proved: boolean;
  about: string;
}
const read = (s: string) => (readPoly(s, 12) as { p: Rat[] }).p;
const ones = (n: number) => Array.from({ length: n }, () => 1).join('+');
function small(id: string, s: string, about: string): Entry {
  const p = read(s);
  const g = findGroup(p) as Finding;
  return { id, name: g.name, order: g.order, degree: g.degree, c: primitive(p), shares: typeShares(g.perms).map((t) => [t.type, t.share]), proved: true, about };
}
function large(id: string, name: string, order: number, s: string | string[], shares: [string, number][], about: string): Entry {
  const c = typeof s === 'string' ? primitive(read(s)) : s.map((v) => BigInt(v));
  const n = c.length - 1;
  return { id, name, order, degree: n, c, shares: [...shares, [ones(n), 1 / order] as [string, number]].sort((a, b) => b[1] - a[1]), proved: false, about };
}
/** From arXiv:2608.08538, version of 7 October 2026. */
const M23 = ['-3150159884154', '19169943578802', '-46185312415788', '53599151839311', '-28142323927002', '1949980486716', '3961650395556', '-1023887308293', '-194398310718', '35123826654', '3700476348', '10550424369', '290615166', '-1333395744', '-42732528', '67672923', '1545462', '-1808490', '18400', '26151', '-1150', '-184', '0', '1'];
const MAKE: (() => Entry)[] = [
  () => small('c3', 'x^3 - 3x + 1', 'The smallest group of odd size above 1.'),
  () => small('d4', 'x^4 - 2', 'The symmetries of a square.'),
  () => small('a4', 'x^4 + 8x + 12', 'The turns of a tetrahedron.'),
  () => small('s4', 'x^4 - x - 1', 'Everything four roots can do. Most quartics have this group.'),
  () => small('c5', 'x^5 + x^4 - 4x^3 - 3x^2 + 3x + 1', 'It comes from the 11-gon.'),
  () => small('f20', 'x^5 - 2', 'The largest group of a quintic that roots can solve.'),
  () => small('a5', 'x^5 + 20x + 16', 'The turns of an icosahedron, the smallest simple group that is not cyclic.'),
  () => small('s5', 'x^5 - x - 1', 'Everything five roots can do.'),
  () => large('q8', 'Q_{8}', 8, 'x^8 - 72x^6 + 180x^4 - 144x^2 + 36', [['4+4', 3 / 4], ['2+2+2+2', 1 / 8]], 'The quaternion group. Dedekind found a field for it in the 1880s.'),
  () => large('l7', 'PSL(2, 7)', 168, 'x^7 - 7x + 3', [['3+3+1', 1 / 3], ['7', 2 / 7], ['4+2+1', 1 / 4], ['2+2+1+1+1', 1 / 8]], 'The second smallest simple group that is not cyclic. This short equation is due to Trinks.'),
  () => large('m12', 'M_{12}', 95040, 'x^12 - 375x^8 - 3750x^6 - 75000x^3 + 228750x^2 - 750000x + 1265625', [['2+2+2+2+2+2', 1 / 240], ['2+2+2+2+1+1+1+1', 1 / 192], ['3+3+3+1+1+1', 1 / 54], ['3+3+3+3', 1 / 36], ['4+4+2+2', 1 / 32], ['4+4+1+1+1+1', 1 / 32], ['5+5+1+1', 1 / 10], ['6+6', 1 / 12], ['6+3+2+1', 1 / 6], ['8+4', 1 / 8], ['8+2+1+1', 1 / 8], ['10+2', 1 / 10], ['11+1', 2 / 11]], 'One of the 26 sporadic simple groups. Mathieu found it in the 1860s.'),
  () => large('m23', 'M_{23}', 10200960, M23, [['2+2+2+2+2+2+2+2+1+1+1+1+1+1+1', 1 / 2688], ['3+3+3+3+3+3+1+1+1+1+1', 1 / 180], ['4+4+4+4+2+2+1+1+1', 1 / 32], ['5+5+5+5+1+1+1', 1 / 15], ['6+6+3+3+2+2+1', 1 / 12], ['7+7+7+1+1', 1 / 7], ['8+8+4+2+1', 1 / 8], ['11+11+1', 2 / 11], ['14+7+2', 1 / 7], ['15+5+3', 2 / 15], ['23', 2 / 23]], 'The last sporadic group for which no equation was known. This one was posted in August 2026.'),
];
export const IDS = ['c3', 'd4', 'a4', 's4', 'c5', 'f20', 'a5', 's5', 'q8', 'l7', 'm12', 'm23'] as const;
const made = new Map<string, Entry>();
export function entry(id: string): Entry {
  if (!made.has(id)) made.set(id, MAKE[IDS.indexOf(id as (typeof IDS)[number])]());
  return made.get(id)!;
}
