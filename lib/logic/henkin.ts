/**
 * A world built out of words (Henkin 1949). Every sentence about the names so far is settled, one at a time, always so that the
 * whole can still be true together. When something is said to exist, it gets a name. At the end the names themselves are the things.
 */
import { type Formula, type Term, atom, fn, not, signature, subst } from './formula';
import { findModel, truth, type World } from './model';

export interface Book {
  theory: Formula[];
  names: string[];
  /** Sentences written down after the theory: settled facts, and what was said of each new name. */
  settled: { f: Formula; how: 'chosen' | 'forced' | 'witness' }[];
}
export type Next =
  | { kind: 'ask'; atom: Formula; yes: boolean; no: boolean }
  /** This is said to exist, and no name so far will do. */
  | { kind: 'need'; sentence: Formula; name: string; says: Formula }
  | { kind: 'done' }
  | { kind: 'stuck' };
/** Worlds with more things than this are not tried when checking that everything can still be true together. */
export const LARGEST = 6;
export const fitsTogether = (fs: readonly Formula[]): boolean => findModel(fs, LARGEST).status === 'found';

const NAMES = 'abcdefghijklmnopq'.split('');
export function openBook(theory: readonly Formula[]): Book {
  const s = signature(theory);
  const names = 'error' in s ? [] : [...s.functions.keys()].sort();
  return { theory: [...theory], names: names.length ? names : ['a'], settled: [] };
}
/** The world whose things are the names. Only facts written down are true. */
export function wordWorld(b: Book): World {
  const yes = new Set(b.settled.flatMap(({ f }) => (f.k === 'atom' ? [`${f.p}(${f.args.map((t) => t.name)})`] : [])));
  return { size: b.names.length, holds: (p, args) => yes.has(`${p}(${args.map((i) => b.names[i])})`), apply: (f) => b.names.indexOf(f) };
}
/** Statements about names, with those that need no new name first. */
export function questions(b: Book): Formula[] {
  const s = signature(b.theory);
  if ('error' in s) return [];
  const ts: Term[] = b.names.map((x) => fn(x));
  const out: { f: Formula; last: number }[] = [];
  for (const [p, n] of s.predicates) {
    if (n === 0) out.push({ f: atom(p), last: -1 });
    if (n === 1) ts.forEach((t, i) => out.push({ f: atom(p, t), last: i }));
    if (n === 2) ts.forEach((t, i) => ts.forEach((u, j) => out.push({ f: atom(p, t, u), last: Math.max(i, j) })));
  }
  return out.sort((x, y) => x.last - y.last).map((x) => x.f);
}
const text = (f: Formula) => JSON.stringify(f);

/** An existence claim the theory makes about these names that no name satisfies yet. */
function wanting(f: Formula, w: World, names: readonly string[], good: (s: Formula) => boolean, yes = true): Formula | null {
  if (truth(f, w) === yes) return null;
  const go = (g: Formula, y = yes) => wanting(g, w, names, good, y);
  const each = (g: Formula & { v: string; a: Formula }) => names.reduce<Formula | null>((r, n) => r ?? go(subst(g.a, g.v, fn(n))), null);
  switch (f.k) {
    case 'not': return go(f.a, !yes);
    case 'all': return yes ? each(f) : good(not(f)) ? not(f) : null;
    case 'ex': return yes ? (good(f) ? f : null) : each(f);
    case 'and': return go(f.a) ?? go(f.b);
    case 'or': return go(f.a) ?? go(f.b);
    case 'imp': return go(f.a, !yes) ?? go(f.b);
    case 'iff': {
      const a = truth(f.a, w);
      return go(f.a, !a) ?? go(f.b, yes ? a : !a);
    }
    default: return null;
  }
}
const all = (b: Book) => [...b.theory, ...b.settled.map((x) => x.f)];
export function next(b: Book): Next {
  const known = new Set(b.settled.map(({ f }) => text(f.k === 'not' ? f.a : f)));
  const q = questions(b).find((x) => !known.has(text(x)));
  if (q) {
    const yes = fitsTogether([...all(b), q]);
    const no = fitsTogether([...all(b), not(q)]);
    return yes || no ? { kind: 'ask', atom: q, yes, no } : { kind: 'stuck' };
  }
  const w = wordWorld(b);
  if (b.theory.every((f) => truth(f, w))) return { kind: 'done' };
  const name = NAMES.find((n) => !b.names.includes(n));
  if (!name) return { kind: 'stuck' };
  const says = (s: Formula) => (s.k === 'ex' ? subst(s.a, s.v, fn(name)) : s.k === 'not' && s.a.k === 'all' ? not(subst(s.a.a, s.a.v, fn(name))) : s);
  for (const f of b.theory) {
    const s = wanting(f, w, b.names, (x) => fitsTogether([...all(b), says(x)]));
    if (s) return { kind: 'need', sentence: s, name, says: says(s) };
  }
  return { kind: 'stuck' };
}
export const write = (b: Book, f: Formula, how: Book['settled'][number]['how']): Book => ({ ...b, settled: [...b.settled, { f, how }] });
/** Take the step that `next` proposes, with the reader’s answer if it is an open question. */
export function answer(b: Book, n: Next, yes: boolean): Book {
  if (n.kind === 'ask') return write(b, (n.yes && n.no ? yes : n.yes) ? n.atom : not(n.atom), n.yes && n.no ? 'chosen' : 'forced');
  if (n.kind === 'need') return { ...write(b, n.says, 'witness'), names: [...b.names, n.name] };
  return b;
}
