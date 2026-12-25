import type { Spec } from './series';

/** The objects a specification describes, written out one by one, to set beside the numbers of the counting machine. */

export type Thing =
  | { kind: 'atom' }
  /** One of several marks without size, from a number in the rule. */
  | { kind: 'mark'; index: number }
  | { kind: 'row'; parts: Thing[] }
  | { kind: 'seq' | 'set' | 'distinct' | 'cycle'; parts: Thing[] };

/** ● for an atom, letters for marks, [ ] for a list, { } for a set, ⟨ ⟩ for a ring. */
export function thingText(t: Thing): string {
  switch (t.kind) {
    case 'atom': return '●';
    case 'mark': return 'abcdefghijklmnopqrstuvwxyz'[t.index] ?? `(${t.index + 1})`;
    case 'row': return t.parts.map(thingText).join('');
    default: {
      const inner = t.parts.map(thingText).join(' ');
      return t.kind === 'seq' ? `[${inner}]` : t.kind === 'cycle' ? `⟨${inner}⟩` : `{${inner}}`;
    }
  }
}

class TooMany extends Error {}

/** All objects of one size, or null when making them would take more than `budget` steps. The rules must be ones that `countSpec` accepts. */
export function listObjects(spec: Spec, size: number, budget = 60_000): Thing[] | null {
  type Node = NonNullable<ReturnType<Spec['rules']['get']>>;
  const smallest = new Map<string, number>(spec.names.map((k) => [k, Infinity]));
  const least = (n: Node): number => {
    switch (n.kind) {
      case 'number': return n.value === BigInt(0) ? Infinity : 0;
      case 'atom': return 1;
      case 'name': return smallest.get(n.name)!;
      case 'sum': return Math.min(...n.parts.map(least));
      case 'product': return n.parts.reduce((s, p) => s + least(p), 0);
      case 'build': return n.how === 'cycle' ? least(n.of) : 0;
    }
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, rule] of spec.rules) {
      const v = least(rule);
      if (v < smallest.get(name)!) {
        smallest.set(name, v);
        changed = true;
      }
    }
  }
  let work = 0;
  const spend = () => {
    if (++work > budget) throw new TooMany();
  };
  const memo = new Map<Node, (Thing[] | undefined)[]>();
  const make = (n: Node, s: number): Thing[] => {
    if (s < least(n)) return [];
    const known = memo.get(n) ?? [];
    memo.set(n, known);
    return (known[s] ??= build(n, s));
  };
  const build = (n: Node, s: number): Thing[] => {
    spend();
    switch (n.kind) {
      case 'number': {
        if (s) return [];
        if (n.value > BigInt(200)) throw new TooMany();
        return n.value === BigInt(1) ? [{ kind: 'row', parts: [] }] : Array.from({ length: Number(n.value) }, (_, index): Thing => ({ kind: 'mark', index }));
      }
      case 'atom': return s === 1 ? [{ kind: 'atom' }] : [];
      case 'name': return make(spec.rules.get(n.name)!, s);
      case 'sum': return n.parts.flatMap((p) => make(p, s));
      case 'product': {
        const rest = n.parts.map((_, i) => n.parts.slice(i + 1).reduce((t, p) => t + least(p), 0));
        const out: Thing[] = [];
        const go = (i: number, left: number, parts: Thing[]) => {
          spend();
          if (i === n.parts.length) {
            if (left === 0) out.push({ kind: 'row', parts });
            return;
          }
          for (let k = i === n.parts.length - 1 ? left : least(n.parts[i]); k + rest[i] <= left; k++) for (const t of make(n.parts[i], k)) go(i + 1, left - k, [...parts, t]);
        };
        go(0, s, []);
        return out;
      }
      case 'build': {
        const items = Array.from({ length: s }, (_, i) => make(n.of, i + 1).map((thing) => ({ thing, size: i + 1 }))).flat();
        const out: Thing[] = [];
        const go = (from: number, left: number, chosen: number[]) => {
          spend();
          if (left === 0) {
            // A ring is listed once, in the turn that comes first.
            if (n.how === 'cycle' && (!chosen.length || chosen.some((_, r) => compare([...chosen.slice(r), ...chosen.slice(0, r)], chosen) < 0))) return;
            out.push({ kind: n.how, parts: chosen.map((i) => items[i].thing) });
            return;
          }
          for (let i = from; i < items.length && items[i].size <= left; i++) go(n.how === 'set' ? i : n.how === 'distinct' ? i + 1 : 0, left - items[i].size, [...chosen, i]);
        };
        go(0, s, []);
        return out;
      }
    }
  };
  try {
    return make(spec.rules.get(spec.names[0])!, size);
  } catch (e) {
    if (e instanceof TooMany) return null;
    throw e;
  }
}

const compare = (a: readonly number[], b: readonly number[]): number => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};
