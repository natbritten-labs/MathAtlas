/** Truth trees (Beth 1955, Hintikka 1955, Smullyan 1968): suppose the claim fails and take the supposition apart until every branch breaks. */
import { type Formula, type Term, allNames, and, fn, freshName, imp, isBinary, isQuantified, key, not, showTerm, subst } from './formula';

export interface TreeNode {
  id: number;
  parent: number;
  f: Formula;
  /** The node it was taken from; −1 for the formulas at the top. */
  from: number;
  rule: string;
}
export interface Tree {
  nodes: TreeNode[];
  children: number[][];
  /** Nodes that have been taken apart at every open end below them. */
  used: ReadonlySet<number>;
  /** Names each “for all” has been tried with, by node. */
  tried: Readonly<Record<number, readonly string[]>>;
}

export type Expansion =
  | { kind: 'straight'; adds: Formula[]; rule: string }
  | { kind: 'split'; left: Formula[]; right: Formula[]; rule: string }
  /** “For all”, usable again and again with any name. */
  | { kind: 'any'; with: (t: Term) => Formula; rule: string }
  /** “There is”, which needs a name nobody has used. */
  | { kind: 'some'; v: string; with: (t: Term) => Formula; rule: string }
  | { kind: 'none' };

export function expansion(f: Formula): Expansion {
  const pos = f.k !== 'not';
  const g = f.k === 'not' ? f.a : f;
  const rule = f.k === 'not' ? `¬${{ and: '∧', or: '∨', imp: '→', iff: '↔', not: '¬', all: '∀', ex: '∃' }[g.k as 'and'] ?? ''}` : ({ and: '∧', or: '∨', imp: '→', iff: '↔', all: '∀', ex: '∃' }[g.k as 'and'] ?? '');
  if (!pos && g.k === 'not') return { kind: 'straight', adds: [g.a], rule };
  if (g.k === 'and') return pos ? { kind: 'straight', adds: [g.a, g.b], rule } : { kind: 'split', left: [not(g.a)], right: [not(g.b)], rule };
  if (g.k === 'or') return pos ? { kind: 'split', left: [g.a], right: [g.b], rule } : { kind: 'straight', adds: [not(g.a), not(g.b)], rule };
  if (g.k === 'imp') return pos ? { kind: 'split', left: [not(g.a)], right: [g.b], rule } : { kind: 'straight', adds: [g.a, not(g.b)], rule };
  if (g.k === 'iff') return pos ? { kind: 'split', left: [g.a, g.b], right: [not(g.a), not(g.b)], rule } : { kind: 'split', left: [g.a, not(g.b)], right: [not(g.a), g.b], rule };
  if (isQuantified(g)) {
    const inst = (t: Term) => (pos ? subst(g.a, g.v, t) : not(subst(g.a, g.v, t)));
    return (g.k === 'all') === pos ? { kind: 'any', with: inst, rule } : { kind: 'some', v: g.v, with: inst, rule };
  }
  return { kind: 'none' };
}

export function startTree(fs: readonly Formula[]): Tree {
  return {
    nodes: fs.map((f, i) => ({ id: i, parent: i - 1, f, from: -1, rule: '' })),
    children: fs.map((_, i) => (i + 1 < fs.length ? [i + 1] : [])),
    used: new Set(),
    tried: {},
  };
}
/** To test an argument: the premises together with the denial of the conclusion. */
export const startArgument = (premises: readonly Formula[], conclusion: Formula): Tree => startTree([...premises, not(conclusion)]);

export function branch(t: Tree, id: number): number[] {
  const out: number[] = [];
  for (let i = id; i >= 0; i = t.nodes[i].parent) out.push(i);
  return out.reverse();
}
export const ends = (t: Tree): number[] => t.nodes.filter((n) => !t.children[n.id].length).map((n) => n.id);

/** Two nodes of a branch that contradict each other, or one that is absurd alone. */
export function clash(t: Tree, end: number): [number, number] | null {
  const seen = new Map<string, number>();
  for (const i of branch(t, end)) {
    const f = t.nodes[i].f;
    const no = f.k === 'not';
    const g = f.k === 'not' ? f.a : f;
    if (g.k === (no ? 'top' : 'bot')) return [i, i];
    if (no && g.k === 'atom' && g.p === '=' && key({ k: 'atom', p: '', args: [g.args[0]] }) === key({ k: 'atom', p: '', args: [g.args[1]] })) return [i, i];
    const other = seen.get(`${no ? '+' : '-'}${key(g)}`);
    if (other !== undefined) return [other, i];
    seen.set(`${no ? '-' : '+'}${key(g)}`, i);
  }
  return null;
}
export const openEnds = (t: Tree): number[] => ends(t).filter((e) => !clash(t, e));
export const closed = (t: Tree): boolean => openEnds(t).length === 0;

/** Names of things mentioned on the branches through a node, or one to start with. */
export function namesFor(t: Tree, id: number): Term[] {
  const out = new Map<string, Term>();
  const term = (x: Term) => {
    if (groundTerm(x)) out.set(showTerm(x), x);
    if (x.t === 'fn') x.args.forEach(term);
  };
  const go = (f: Formula) => {
    if (f.k === 'atom') f.args.forEach(term);
    if ('a' in f) go(f.a);
    if ('b' in f) go(f.b);
  };
  for (const e of openEnds(t)) {
    const b = branch(t, e);
    if (b.includes(id)) for (const i of b) go(t.nodes[i].f);
  }
  if (!out.size) out.set('a', fn('a'));
  return [...out.values()].sort((a, b) => showTerm(a).length - showTerm(b).length || showTerm(a).localeCompare(showTerm(b)));
}
const groundTerm = (t: Term): boolean => t.t === 'fn' && t.args.every(groundTerm);

/** Take one node apart at the end of every open branch through it. */
export function expand(t: Tree, id: number, name?: Term): Tree {
  const e = expansion(t.nodes[id].f);
  if (e.kind === 'none') return t;
  const nodes = [...t.nodes];
  const children = t.children.map((c) => [...c]);
  const grow = (parent: number, fs: readonly Formula[], rule: string) => {
    let at = parent;
    for (const f of fs) {
      const n = nodes.push({ id: nodes.length, parent: at, f, from: id, rule }) - 1;
      children[at].push(n);
      children.push([]);
      at = n;
    }
  };
  const used = new Set(t.used);
  let tried = t.tried;
  let given = name;
  if (e.kind === 'some') {
    const taken = new Set(t.nodes.flatMap((n) => [...allNames(n.f)]));
    given = fn('abcdefghijklmnopq'.split('').find((c) => !taken.has(c)) ?? freshName('c1', taken));
  }
  if (e.kind === 'any') {
    given ??= namesFor(t, id)[0];
    tried = { ...tried, [id]: [...(tried[id] ?? []), showTerm(given)] };
  } else used.add(id);
  for (const end of openEnds(t)) {
    if (!branch(t, end).includes(id)) continue;
    if (e.kind === 'straight') grow(end, e.adds, e.rule);
    else if (e.kind === 'split') {
      grow(end, e.left, e.rule);
      grow(end, e.right, e.rule);
    } else grow(end, [e.with(given!)], e.rule);
  }
  return { nodes, children, used, tried };
}

/** Nodes worth expanding: on an open branch and not used up. */
export function ready(t: Tree): number[] {
  const live = new Set(openEnds(t).flatMap((e) => branch(t, e)));
  return t.nodes.filter((n) => {
    if (!live.has(n.id) || t.used.has(n.id)) return false;
    const e = expansion(n.f);
    if (e.kind === 'none') return false;
    return e.kind !== 'any' || namesFor(t, n.id).some((x) => !(t.tried[n.id] ?? []).includes(showTerm(x)));
  }).map((n) => n.id);
}
/** A sensible next move: straight steps, then new names, then splits, and “for all” with the least-tried first. */
export function suggest(t: Tree): { id: number; name?: Term } | null {
  const list = ready(t);
  const of = (kind: Expansion['kind']) => list.filter((i) => expansion(t.nodes[i].f).kind === kind);
  const plain = of('straight')[0] ?? of('some')[0];
  if (plain !== undefined) return { id: plain };
  // Prefer a split with a side that closes at once.
  const splits = of('split');
  const quick = splits.find((i) => openEnds(expand(t, i)).length <= openEnds(t).length) ?? splits[0];
  if (quick !== undefined) return { id: quick };
  const any = of('any').sort((a, b) => (t.tried[a]?.length ?? 0) - (t.tried[b]?.length ?? 0))[0];
  if (any === undefined) return null;
  return { id: any, name: namesFor(t, any).find((x) => !(t.tried[any] ?? []).includes(showTerm(x))) };
}
export function finish(t: Tree, maxNodes = 160): Tree {
  let now = t;
  while (now.nodes.length < maxNodes) {
    const s = suggest(now);
    if (!s) break;
    now = expand(now, s.id, s.name);
  }
  return now;
}
/** Letters an open, finished branch makes true or false. */
export function readBranch(t: Tree, end: number): Map<string, boolean> {
  const out = new Map<string, boolean>();
  for (const i of branch(t, end)) {
    const f = t.nodes[i].f;
    if (f.k === 'atom' && !f.args.length) out.set(f.p, true);
    if (f.k === 'not' && f.a.k === 'atom' && !f.a.args.length) out.set(f.a.p, false);
  }
  return out;
}

/** The depth of the shortest truth tree without repeats, as a proof of this list of formulas being impossible; Infinity if they are possible. Other rules may be put in place of the usual ones. */
export function refutationDepth(fs: readonly Formula[], memo = new Map<string, number>(), limit = 30, rules: (f: Formula) => Expansion = expansion): number {
  const ks = [...new Set(fs.map(key))].sort();
  const id = ks.join('|');
  const known = memo.get(id);
  if (known !== undefined) return known;
  if (fs.some((f) => f.k === 'bot' || (f.k === 'not' && f.a.k === 'top') || (f.k === 'not' && ks.includes(key(f.a))))) {
    memo.set(id, 0);
    return 0;
  }
  let best = Infinity;
  if (limit > 0)
    fs.forEach((f, i) => {
      const e = rules(f);
      const rest = fs.filter((_, j) => j !== i);
      if (e.kind === 'straight') best = Math.min(best, 1 + refutationDepth([...rest, ...e.adds], memo, limit - 1, rules));
      else if (e.kind === 'split') {
        const a = refutationDepth([...rest, ...e.left], memo, limit - 1, rules);
        if (a + 1 < best) best = Math.min(best, 1 + Math.max(a, refutationDepth([...rest, ...e.right], memo, limit - 1, rules)));
      }
    });
  memo.set(id, best);
  return best;
}
export const argumentFormula = (premises: readonly Formula[], conclusion: Formula): Formula => (premises.length ? imp(premises.reduce(and), conclusion) : conclusion);
export const isLiteral = (f: Formula): boolean => f.k === 'atom' || (f.k === 'not' && f.a.k === 'atom') || !(isBinary(f) || isQuantified(f) || f.k === 'not');
