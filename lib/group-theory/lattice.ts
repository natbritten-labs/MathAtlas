/** Where to draw the subgroups of a group: one row for each size, with conjugate subgroups side by side. */
import { allSubgroups, conjugates, covers, keyOf, type FiniteGroup, type Subgroup } from './finite';

export interface Lattice {
  subgroups: readonly Subgroup[];
  /** For each subgroup, those directly below it. */
  below: number[][];
  /** The family of conjugates that each subgroup belongs to; a normal subgroup is alone in its family. */
  family: number[];
  families: number[][];
  /** From 0 (the identity alone) at the bottom to 1 at the top, and from 0 to 1 across. */
  place: { x: number; y: number }[];
  rows: number[][];
}
const made = new WeakMap<FiniteGroup, Lattice>();
export function lattice(G: FiniteGroup): Lattice {
  const old = made.get(G);
  if (old) return old;
  const subgroups = allSubgroups(G);
  const index = new Map(subgroups.map((H, i) => [keyOf(H), i]));
  const family = new Array<number>(subgroups.length).fill(-1);
  const families: number[][] = [];
  subgroups.forEach((H, i) => {
    if (family[i] >= 0) return;
    const members = conjugates(G, H).map((K) => index.get(keyOf(K))!);
    members.forEach((m) => (family[m] = families.length));
    families.push(members);
  });
  const below: number[][] = subgroups.map(() => []);
  covers(subgroups).forEach((above, i) => above.forEach((j) => below[j].push(i)));
  const sizes = [...new Set(subgroups.map((H) => H.length))].sort((a, b) => a - b);
  const rows = sizes.map((s) => subgroups.flatMap((H, i) => (H.length === s ? [i] : [])));
  const x = new Array<number>(subgroups.length).fill(0.5);
  const spread = (row: number[]) => row.forEach((i, k) => (x[i] = (k + 0.5) / row.length));
  rows.forEach(spread);
  const joined: number[][] = subgroups.map(() => []);
  below.forEach((bs, i) => bs.forEach((b) => {
    joined[i].push(b);
    joined[b].push(i);
  }));
  const middle = (is: readonly number[]) => is.reduce((s, i) => s + x[i], 0) / Math.max(1, is.length);
  // Slide each family towards the subgroups it is joined to, a few times over, to have fewer crossings.
  for (let round = 0; round < 12; round++) for (const row of round % 2 ? rows : [...rows].reverse()) {
    const want = new Map(row.map((i) => [i, middle(joined[i])]));
    const fam = new Map(row.map((i) => [family[i], middle(families[family[i]].flatMap((j) => joined[j]))]));
    row.sort((i, j) => fam.get(family[i])! - fam.get(family[j])! || family[i] - family[j] || want.get(i)! - want.get(j)! || i - j);
    spread(row);
  }
  const place = subgroups.map((H, i) => ({ x: x[i], y: G.n === 1 ? 0 : sizes.indexOf(H.length) / (sizes.length - 1) }));
  const out = { subgroups, below, family, families, place, rows };
  made.set(G, out);
  return out;
}

/** For each size, how many subsets containing e there are and how many of them are subgroups, found by testing every subset. For groups of at most 16 elements. */
export function huntBySize(G: FiniteGroup): { size: number; tried: number; found: number }[] {
  const n = G.n;
  const out = Array.from({ length: n + 1 }, (_, size) => ({ size, tried: 0, found: 0 }));
  for (let mask = 1; mask < 1 << n; mask += 2) {
    const S: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) S.push(i);
    out[S.length].tried++;
    if (S.every((a) => S.every((b) => mask & (1 << G.mul[a * n + b])))) out[S.length].found++;
  }
  return out.slice(1);
}
