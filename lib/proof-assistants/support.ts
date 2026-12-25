/** What each theorem of a file stands on, laid out in rows, each name above everything it uses. */
import { assumptions } from './elaborate';
import type { Kernel } from './kernel';
import { constants } from './term';

interface Support {
  name: string;
  axiom: boolean;
  uses: string[];
  assumes: string[];
  depth: number;
}
/** One place in a row: a name, or a gap kept free so that a line on its way further down does not run behind a box. */
export interface Slot {
  id: string;
  name?: string;
}
const lane = (to: string, row: number) => `${to} @${row}`;
export function support(kernel: Kernel, names: readonly string[]) {
  const wanted = new Set(names);
  for (const n of names) for (const a of assumptions(kernel, n)) wanted.add(a);
  // Kernel order: whatever something uses comes before it.
  const nodes: Support[] = [];
  for (const [name, e] of kernel.env) {
    if (!wanted.has(name)) continue;
    const used = new Set([...constants(e.type), ...(e.value ? constants(e.value) : []), ...(e.family?.ctors.flatMap((c) => [...constants(c.type)]) ?? [])]);
    const uses = nodes.filter((n) => used.has(n.name)).map((n) => n.name);
    const depth = uses.length ? 1 + Math.max(...nodes.filter((n) => uses.includes(n.name)).map((n) => n.depth)) : e.kind === 'axiom' ? 0 : 1;
    nodes.push({ name, axiom: e.kind === 'axiom', uses, assumes: assumptions(kernel, name), depth });
  }
  const below = (name: string): string[] => [...new Set([name, ...(nodes.find((n) => n.name === name)?.uses.flatMap(below) ?? [])])];
  // Leave out the bottom row when nothing is assumed.
  const low = Math.min(...nodes.map((n) => n.depth));
  for (const n of nodes) n.depth -= low;
  const at = new Map(nodes.map((n) => [n.name, n]));
  const rows: Slot[][] = Array.from({ length: Math.max(0, ...nodes.map((n) => n.depth)) + 1 }, () => []);
  for (const n of nodes) rows[n.depth].push({ id: n.name, name: n.name });
  /** The slots a line passes through, from the upper name to the lower. Lines to the same name share their way. */
  const route = (from: string, to: string): string[] => {
    const [a, b] = [at.get(from)!.depth, at.get(to)!.depth];
    return [from, ...Array.from({ length: a - b - 1 }, (_, i) => lane(to, a - 1 - i)), to];
  };
  const links = new Map<string, Set<string>>();
  for (const n of nodes) for (const u of n.uses) {
    const way = route(n.name, u);
    way.slice(1).forEach((id, i) => {
      const row = rows[at.get(n.name)!.depth - 1 - i];
      if (!row.some((s) => s.id === id)) row.push({ id });
      for (const [x, y] of [[way[i], id], [id, way[i]]]) links.set(x, (links.get(x) ?? new Set()).add(y));
    });
  }
  // Move each slot towards the middle of what it is joined to, up and down a few times, so that fewer lines cross.
  for (let pass = 0; pass < 6; pass++) {
    const order = rows.map((_, i) => i);
    for (const r of pass % 2 ? order.reverse() : order) {
      const beside = [rows[r - 1], rows[r + 1]].flatMap((row) => row?.map((s, i) => [s.id, (i + 0.5) / row.length] as const) ?? []);
      const where = new Map(beside);
      const middle = new Map(rows[r].map((s, i) => {
        const xs = [...(links.get(s.id) ?? [])].flatMap((id) => where.get(id) ?? []);
        return [s.id, xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : (i + 0.5) / rows[r].length];
      }));
      rows[r].sort((a, b) => middle.get(a.id)! - middle.get(b.id)!);
    }
  }
  return { nodes, rows, route, below };
}
