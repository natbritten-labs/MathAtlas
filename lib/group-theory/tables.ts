/** Every group table on a small set of letters, with the first letter as the identity. */
import { describe, groupsOfOrder } from './catalogue';
import type { FiniteGroup } from './finite';

export interface TableSet {
  n: number;
  tables: Uint8Array[];
  /** Which group each table belongs to, as an index into `kinds`. */
  kind: Uint8Array;
  kinds: string[];
}
/** All orders of 0 … n − 1 that leave 0 in place. */
function* arrangements(n: number, head: number[] = [0]): Generator<number[]> {
  if (head.length === n) return yield head;
  for (let v = 1; v < n; v++) if (!head.includes(v)) yield* arrangements(n, [...head, v]);
}
const relabel = (G: FiniteGroup, p: readonly number[]) => {
  const out = new Uint8Array(G.n * G.n);
  for (let a = 0; a < G.n; a++) for (let b = 0; b < G.n; b++) out[p[a] * G.n + p[b]] = p[G.mul[a * G.n + b]];
  return out;
};
const made = new Map<number, TableSet>();
/** All tables of groups with n elements. For n up to 8 there are at most 2,760. */
export function allTables(n: number): TableSet {
  const old = made.get(n);
  if (old) return old;
  const tables: Uint8Array[] = [];
  const kind: number[] = [];
  const kinds: string[] = [];
  groupsOfOrder(n).forEach((G, k) => {
    kinds.push(describe(G));
    const seen = new Set<string>();
    for (const p of arrangements(n)) {
      const t = relabel(G, p);
      const key = String.fromCharCode(...t);
      if (seen.has(key)) continue;
      seen.add(key);
      tables.push(t);
      kind.push(k);
    }
  });
  const set = { n, tables, kind: Uint8Array.from(kind), kinds };
  made.set(n, set);
  return set;
}

/** Tables that agree with what has been filled in (−1 is blank), and for each box the letters still possible, as bits. */
export function consistent(set: TableSet, filled: readonly number[]): { count: number; options: Uint16Array; kinds: number[] } {
  const N = set.n * set.n;
  const options = new Uint16Array(N);
  const kinds = new Set<number>();
  const given = filled.flatMap((v, i) => (v >= 0 ? [i] : []));
  let count = 0;
  set.tables.forEach((t, k) => {
    for (const i of given) if (t[i] !== filled[i]) return;
    count++;
    kinds.add(set.kind[k]);
    for (let i = 0; i < N; i++) options[i] |= 1 << t[i];
  });
  return { count, options, kinds: [...kinds] };
}
