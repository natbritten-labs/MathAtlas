/** Resolution (Robinson, 1965): one rule, with unification, that finds a contradiction whenever there is one. */
import { type Formula, type Term, allNames, fn, freeVars, freshName, isBinary, isQuantified, not, showTerm, subst, v } from './formula';

export interface Literal {
  yes: boolean;
  p: string;
  args: Term[];
}
interface Step {
  id: number;
  lits: Literal[];
  /** Two parents, one for merging repeated parts, none for a given clause. */
  from: number[];
  /** Index of the given sentence it came from. */
  source: number;
}
const literalText = (l: Literal): string => `${l.yes ? '' : '¬'}${l.p === '=' ? `${showTerm(l.args[0])} = ${showTerm(l.args[1])}` : l.args.length ? `${l.p}(${l.args.map((a) => showTerm(a)).join(', ')})` : l.p}`;
export const stepText = (s: { lits: readonly Literal[] }): string => (s.lits.length ? s.lits.map(literalText).join(' ∨ ') : '⊥');

/** Clauses with the same satisfiability: “there is” becomes a named thing that may depend on earlier choices (Skolem, 1920). */
export function clausify(fs: readonly Formula[]): { lits: Literal[]; source: number }[] {
  const taken = new Set(fs.flatMap((f) => [...allNames(f)]));
  let n = 0;
  const skolem = () => {
    const name = freshName(`k${++n}`, taken);
    taken.add(name);
    return name;
  };
  const out: { lits: Literal[]; source: number }[] = [];
  fs.forEach((f0, source) => {
    let u = 0;
    const go = (f: Formula, yes: boolean, scope: readonly string[]): Literal[][] => {
      if (f.k === 'not') return go(f.a, !yes, scope);
      if (f.k === 'top' || f.k === 'bot') return (f.k === 'top') === yes ? [] : [[]];
      if (f.k === 'atom') return [[{ yes, p: f.p, args: f.args }]];
      if (isQuantified(f)) {
        if ((f.k === 'all') === yes) {
          const x = `x${++u}`;
          return go(subst(f.a, f.v, v(x)), yes, [...scope, x]);
        }
        return go(subst(f.a, f.v, fn(skolem(), ...scope.map(v))), yes, scope);
      }
      if (f.k === 'iff') return go({ k: 'and', a: { k: 'imp', a: f.a, b: f.b }, b: { k: 'imp', a: f.b, b: f.a } }, yes, scope);
      if (!isBinary(f)) throw new Error('boxes and diamonds need possible worlds');
      const a = f.k === 'imp' ? not(f.a) : f.a;
      const both = (f.k === 'and') === yes;
      const [l, r] = [go(a, yes, scope), go(f.b, yes, scope)];
      if (both) return [...l, ...r];
      if (l.length * r.length > 400) throw new Error('this sentence makes too many clauses');
      return l.flatMap((x) => r.map((y) => [...x, ...y]));
    };
    const loose = [...freeVars(f0)];
    if (loose.length) throw new Error(`${loose[0]} is not bound by a quantifier`);
    for (const lits of go(f0, true, [])) out.push({ lits, source });
  });
  return out;
}

export type Unifier = Map<string, Term>;
const apply = (t: Term, s: Unifier): Term => {
  if (t.t === 'var') {
    const b = s.get(t.name);
    return b ? apply(b, s) : t;
  }
  return t.args.length ? { ...t, args: t.args.map((a) => apply(a, s)) } : t;
};
/** The most general way to make two terms the same, or null. */
export function unify(a0: Term, b0: Term, s: Unifier): Unifier | null {
  const a = apply(a0, s);
  const b = apply(b0, s);
  if (a.t === 'var' && b.t === 'var' && a.name === b.name) return s;
  const inside = (x: string, t: Term): boolean => (t.t === 'var' ? t.name === x : t.args.some((c) => inside(x, c)));
  if (a.t === 'var') return inside(a.name, b) ? null : new Map(s).set(a.name, b);
  if (b.t === 'var') return unify(b, a, s);
  if (a.name !== b.name || a.args.length !== b.args.length) return null;
  let u: Unifier | null = s;
  for (let i = 0; i < a.args.length && u; i++) u = unify(a.args[i], b.args[i], u);
  return u;
}
const unifyAll = (a: readonly Term[], b: readonly Term[], s: Unifier = new Map()) => a.reduce<Unifier | null>((u, t, i) => u && unify(t, b[i], u), s);
const termSize = (t: Term): number => (t.t === 'var' ? 1 : 1 + t.args.reduce((n, a) => n + termSize(a), 0));
const weight = (c: readonly Literal[]) => c.reduce((n, l) => n + 1 + l.args.reduce((m, t) => m + termSize(t), 0), 0);

function tidy(lits: Literal[]): Literal[] | null {
  const names = new Map<string, string>();
  const term = (t: Term): Term => {
    if (t.t === 'fn') return t.args.length ? { ...t, args: t.args.map(term) } : t;
    if (!names.has(t.name)) names.set(t.name, `${'xyzuvw'[names.size] ?? `x${names.size}`}`);
    return v(names.get(t.name)!);
  };
  const sorted = [...lits].sort((a, b) => (a.p < b.p ? -1 : a.p > b.p ? 1 : Number(b.yes) - Number(a.yes)));
  const seen = new Map<string, Literal>();
  for (const l of sorted) {
    const m = { ...l, args: l.args.map(term) };
    seen.set(literalText(m), m);
  }
  const out = [...seen.values()];
  if (out.some((l) => (!l.yes && seen.has(literalText({ ...l, yes: true }))) || (l.yes && l.p === '=' && showTerm(l.args[0]) === showTerm(l.args[1])))) return null;
  return out;
}
/** Does the first clause, with things put in for its variables, already say the second? */
export function subsumes(c: readonly Literal[], d: readonly Literal[]): boolean {
  if (c.length > d.length) return false;
  const match = (a: Term, b: Term, s: Unifier): Unifier | null => {
    if (a.t === 'var') {
      const k = s.get(a.name);
      return k ? (showTerm(k) === showTerm(b) ? s : null) : new Map(s).set(a.name, b);
    }
    if (b.t === 'var' || a.name !== b.name || a.args.length !== b.args.length) return null;
    return a.args.reduce<Unifier | null>((u, t, i) => u && match(t, b.args[i], u), s);
  };
  const go = (i: number, s: Unifier): boolean =>
    i === c.length || d.some((l) => {
      if (l.p !== c[i].p || l.yes !== c[i].yes || l.args.length !== c[i].args.length) return false;
      const u = c[i].args.reduce<Unifier | null>((m, t, j) => m && match(t, l.args[j], m), s);
      return u !== null && go(i + 1, u);
    });
  return go(0, new Map());
}

const rename = (c: readonly Literal[], mark: string) => {
  const term = (t: Term): Term => (t.t === 'var' ? v(t.name + mark) : t.args.length ? { ...t, args: t.args.map(term) } : t);
  return c.map((l) => ({ ...l, args: l.args.map(term) }));
};
const put = (c: readonly Literal[], s: Unifier) => c.map((l) => ({ ...l, args: l.args.map((t) => apply(t, s)) }));
/** One clause on its own: two parts that can be made the same become one, and a part that says “not s = t” goes when s and t can be made the same. */
function merges(c: readonly Literal[]): Literal[][] {
  const plain = c.flatMap((a, i) => {
    const u = a.p === '=' && !a.yes ? unify(a.args[0], a.args[1], new Map()) : null;
    return u ? [put(c.filter((_, k) => k !== i), u)] : [];
  });
  return c.flatMap((a, i) => c.slice(0, i).flatMap((b) => {
    const u = a.p === b.p && a.yes === b.yes ? unifyAll(a.args, b.args) : null;
    return u ? [put(c.filter((_, k) => k !== i), u)] : [];
  })).concat(plain);
}
/** Everything two clauses give together: a part of one denies a part of the other, and what is left over stays. */
function joins(c: readonly Literal[], d: readonly Literal[]): Literal[][] {
  const A = rename(c, '₁');
  const B = rename(d, '₂');
  return A.flatMap((l, i) => B.flatMap((m, j) => {
    const u = l.p === m.p && l.yes !== m.yes ? unifyAll(l.args, m.args) : null;
    return u ? [[...put(A.filter((_, k) => k !== i), u), ...put(B.filter((_, k) => k !== j), u)]] : [];
  }));
}
/** The new clauses to be had from two clauses, or from one of them alone, tidied and without repeats. */
export function resolvents(c: readonly Literal[], d: readonly Literal[] | null): Literal[][] {
  const out = new Map<string, Literal[]>();
  for (const raw of d ? joins(c, d) : merges(c)) {
    const t = tidy(raw);
    if (t) out.set(stepText({ lits: t }), t);
  }
  return [...out.values()];
}

export type Outcome = { status: 'contradiction' | 'none' | 'gave-up'; steps: Step[]; /** Steps the contradiction rests on. */ used: Set<number> };
/** Look for a contradiction, lightest clauses first. “None” means that nothing more follows, so there is no contradiction to find. */
export function refute(fs: readonly Formula[], maxSteps = 600): Outcome {
  const steps: Step[] = [];
  const waiting: number[] = [];
  const active: number[] = [];
  const dead = new Set<number>();
  let empty = -1;
  let cut = false;
  const add = (raw: Literal[], from: number[], source: number) => {
    const lits = tidy(raw);
    if (!lits || empty >= 0) return;
    if ([...active, ...waiting].some((i) => !dead.has(i) && subsumes(steps[i].lits, lits))) return;
    const id = steps.push({ id: steps.length, lits, from, source }) - 1;
    for (const i of [...active, ...waiting]) if (!dead.has(i) && subsumes(lits, steps[i].lits)) dead.add(i);
    waiting.push(id);
    if (!lits.length) empty = id;
  };
  const cs = clausify(fs);
  // Equality needs its laws spelled out.
  const usesEquality = cs.some((c) => c.lits.some((l) => l.p === '='));
  for (const c of cs) add(c.lits, [], c.source);
  if (usesEquality) for (const lits of equalityLaws(cs.map((c) => c.lits))) add(lits, [], -1);
  while (empty < 0 && steps.length < maxSteps) {
    const live = waiting.filter((i) => !dead.has(i));
    if (!live.length) break;
    // Mostly the lightest, now and then the oldest, so that nothing waits for ever.
    const g = active.length % 5 === 4 ? Math.min(...live) : live.reduce((a, b) => (weight(steps[b].lits) < weight(steps[a].lits) ? b : a));
    waiting.splice(waiting.indexOf(g), 1);
    active.push(g);
    const G = steps[g].lits;
    for (const c of merges(G)) add(c, [g], steps[g].source);
    for (const h of [...active]) {
      if (dead.has(h) || empty >= 0) continue;
      for (const c of joins(G, steps[h].lits)) {
        if (steps.length < maxSteps) add(c, [g, h], -1);
        else cut = true;
      }
    }
  }
  const used = new Set<number>();
  const mark = (i: number) => {
    if (used.has(i)) return;
    used.add(i);
    steps[i].from.forEach(mark);
  };
  if (empty >= 0) mark(empty);
  return { status: empty >= 0 ? 'contradiction' : cut || waiting.some((i) => !dead.has(i)) ? 'gave-up' : 'none', steps, used };
}
/** Equality is symmetric and transitive, and equals may stand in for each other in every word used. That everything equals itself is built into `merges`. */
export function equalityLaws(clauses: readonly (readonly Literal[])[]): Literal[][] {
  const ls = clauses.flat();
  const eq = (yes: boolean, a: Term, b: Term): Literal => ({ yes, p: '=', args: [a, b] });
  const [x, y, z] = [v('x'), v('y'), v('z')];
  const out: Literal[][] = [[eq(false, x, y), eq(true, y, x)], [eq(false, x, y), eq(false, y, z), eq(true, x, z)]];
  const fns = new Map<string, number>();
  const ps = new Map<string, number>();
  const term = (t: Term) => {
    if (t.t === 'fn') {
      if (t.args.length) fns.set(t.name, t.args.length);
      t.args.forEach(term);
    }
  };
  for (const l of ls) {
    if (l.p !== '=' && l.args.length) ps.set(l.p, l.args.length);
    l.args.forEach(term);
  }
  const vary = (n: number, i: number, by: Term) => Array.from({ length: n }, (_, j) => (j === i ? by : v(`u${j}`)));
  fns.forEach((n, f) => {
    for (let i = 0; i < n; i++) out.push([eq(false, x, y), eq(true, fn(f, ...vary(n, i, x)), fn(f, ...vary(n, i, y)))]);
  });
  ps.forEach((n, p) => {
    for (let i = 0; i < n; i++) out.push([eq(false, x, y), { yes: false, p, args: vary(n, i, x) }, { yes: true, p, args: vary(n, i, y) }]);
  });
  return out;
}
