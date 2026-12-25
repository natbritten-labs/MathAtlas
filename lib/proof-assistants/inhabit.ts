/** Which types have members, and how many. */
import type { Expr } from './parser';

/** The number of members of a type built from →, ∧ and ∨, when each letter stands for a type of a given size. */
export function members(e: Expr, sizes: Record<string, number>): number {
  switch (e.k) {
    case 'name':
      if (e.name === 'False') return 0;
      if (e.name === 'True') return 1;
      if (Object.hasOwn(sizes, e.name)) return sizes[e.name];
      break;
    case 'arrow': return members(e.b, sizes) ** members(e.a, sizes); // 0 ** 0 is 1: there is one function from nothing to nothing
    case 'not': return members(e.a, sizes) === 0 ? 1 : 0;
    case 'op': {
      const [a, b] = [members(e.a, sizes), members(e.b, sizes)];
      if (e.op === '∧') return a * b;
      if (e.op === '∨') return a + b;
      if (e.op === '↔') return b ** a * a ** b;
    }
  }
  throw new Error('use only the letters A, B and C with →, ∧, ∨, ↔, ¬, True and False');
}
export type Simple = { k: 'atom'; name: string } | { k: 'to'; a: Simple; b: Simple };
export function simple(e: Expr): Simple {
  if (e.k === 'arrow') return { k: 'to', a: simple(e.a), b: simple(e.b) };
  if (e.k === 'name' && /^[A-D]$/.test(e.name)) return { k: 'atom', name: e.name };
  throw new Error('use only the letters A to D and arrows');
}
export const letters = (t: Simple): string[] => [...new Set(t.k === 'atom' ? [t.name] : [...letters(t.a), ...letters(t.b)])].sort();
const LOCALS = 'xyzuvwpqrst';
/**
 * Every program of a type made of letters and arrows, up to a given number of uses of variables. The programs are fully
 * worked out and written in one standard way, so that two different ones really do different things.
 */
export function programs(t: Simple, uses: number, cap = 200): string[] {
  type Local = { name: string; t: Simple };
  const sameAs = (a: Simple, b: Simple): boolean => (a.k === 'atom' ? b.k === 'atom' && a.name === b.name : b.k === 'to' && sameAs(a.a, b.a) && sameAs(a.b, b.b));
  const make = (goal: Simple, ctx: Local[], n: number): string[] => {
    const names: string[] = [];
    let g = goal;
    while (g.k === 'to') {
      const name = LOCALS[ctx.length] ?? `x${ctx.length}`;
      ctx = [...ctx, { name, t: g.a }];
      names.push(name);
      g = g.b;
    }
    const wrap = (s: string) => (names.length ? `fun ${names.join(' ')} => ${s}` : s);
    const out: string[] = [];
    for (const v of ctx) {
      const args: Simple[] = [];
      let r = v.t;
      while (r.k === 'to') {
        args.push(r.a);
        r = r.b;
      }
      if (!sameAs(r, g)) continue;
      const fill = (i: number, left: number): string[][] => {
        if (i === args.length) return left === 0 ? [[]] : [];
        const all: string[][] = [];
        for (let k = 1; k <= left - (args.length - i - 1); k++)
          for (const a of make(args[i], ctx, k)) for (const rest of fill(i + 1, left - k)) {
            all.push([a, ...rest]);
            if (all.length > cap) return all;
          }
        return all;
      };
      for (const xs of fill(0, n - 1)) out.push(wrap([v.name, ...xs.map((x) => (x.includes(' ') ? `(${x})` : x))].join(' ')));
      if (out.length > cap) break;
    }
    return out;
  };
  return Array.from({ length: uses }, (_, i) => make(t, [], i + 1)).flat().slice(0, cap);
}
