/** Every way to take a finite group apart, one largest normal subgroup at a time. */
import { describe } from './catalogue';
import { identity } from './perm';
import { asGroup, classes, contains, keyOf, maximalNormals, quotient, type FiniteGroup, type Subgroup } from './finite';

export interface Routes {
  nodes: { members: Subgroup; name: string }[];
  /** From a subgroup to a largest normal subgroup of it, with the name of the simple quotient. */
  edges: { from: number; to: number; factor: string }[];
  /** For each node, how many routes lead from it down to the identity. */
  ways: number[];
}
export function routes(G: FiniteGroup): Routes {
  const nodes: Routes['nodes'] = [];
  const index = new Map<string, number>();
  const visit = (H: Subgroup) => {
    const key = keyOf(H);
    let i = index.get(key);
    if (i === undefined) {
      i = nodes.length;
      index.set(key, i);
      nodes.push({ members: H, name: describe(asGroup(G, H).group) });
    }
    return i;
  };
  visit(identity(G.n));
  const edges: Routes['edges'] = [];
  for (let i = 0; i < nodes.length; i++) {
    const H = nodes[i].members;
    if (H.length === 1) continue;
    const { group, members } = asGroup(G, H);
    const at = new Map(members.map((m, k) => [m, k]));
    for (const K of maximalNormals(G, H)) {
      const inside = K.map((k) => at.get(k)!).sort((a, b) => a - b);
      edges.push({ from: i, to: visit(K), factor: describe(quotient(group, inside).Q) });
    }
  }
  const ways = nodes.map(() => 0);
  nodes.map((_, i) => i).sort((a, b) => nodes[a].members.length - nodes[b].members.length).forEach((i) => {
    ways[i] = nodes[i].members.length === 1 ? 1 : edges.filter((e) => e.from === i).reduce((s, e) => s + ways[e.to], 0);
  });
  return { nodes, edges, ways };
}

export interface Union {
  /** Which classes, as bits; the identity is class 0 and always in. */
  mask: number;
  size: number;
  /** The size divides the order. */
  divides: boolean;
  /** The union really is a subgroup, and so a normal one. */
  subgroup: boolean;
}
/** Every union of conjugacy classes that contains the identity. A normal subgroup must be one of them. */
export function classUnions(G: FiniteGroup, normal: readonly Subgroup[]): Union[] {
  const cs = classes(G);
  const masks = new Set(normal.map((N) => cs.reduce((m, c, i) => (contains(N, [c[0]]) ? m | (1 << i) : m), 0)));
  const out: Union[] = [];
  for (let mask = 1; mask < 1 << cs.length; mask += 2) {
    const size = cs.reduce((s, c, i) => (mask & (1 << i) ? s + c.length : s), 0);
    out.push({ mask, size, divides: G.n % size === 0, subgroup: masks.has(mask) });
  }
  return out;
}
