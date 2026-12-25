/** What each theorem of a file stands on, laid out in rows with the assumptions at the bottom. */
import { assumptions } from './elaborate';
import type { Kernel } from './kernel';
import { constants } from './term';

export interface Support {
  name: string;
  axiom: boolean;
  uses: string[];
  assumes: string[];
  depth: number;
  column: number;
}
export function support(kernel: Kernel, names: readonly string[]) {
  const wanted = new Set(names);
  for (const n of names) for (const a of assumptions(kernel, n)) wanted.add(a);
  // Kernel order: whatever something uses comes before it.
  const nodes: Support[] = [];
  const wide: number[] = [];
  for (const [name, e] of kernel.env) {
    if (!wanted.has(name)) continue;
    const used = new Set([...constants(e.type), ...(e.value ? constants(e.value) : []), ...(e.family?.ctors.flatMap((c) => [...constants(c.type)]) ?? [])]);
    const uses = nodes.filter((n) => used.has(n.name)).map((n) => n.name);
    const depth = uses.length ? 1 + Math.max(...nodes.filter((n) => uses.includes(n.name)).map((n) => n.depth)) : e.kind === 'axiom' ? 0 : 1;
    const column = wide[depth] ?? 0;
    wide[depth] = column + 1;
    nodes.push({ name, axiom: e.kind === 'axiom', uses, assumes: assumptions(kernel, name), depth, column });
  }
  const below = (name: string): string[] => [...new Set([name, ...(nodes.find((n) => n.name === name)?.uses.flatMap(below) ?? [])])];
  const depth = Math.max(0, ...nodes.map((n) => n.depth));
  return { nodes, wide: Array.from({ length: depth + 1 }, (_, i) => wide[i] ?? 1), depth, below };
}
