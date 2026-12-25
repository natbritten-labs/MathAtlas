/**
 * The moves of the proof assistant. A proof in progress is a tree with holes; each move fills one hole with a rule and,
 * usually, new holes. Nothing here is trusted: a finished tree goes to the kernel, which knows nothing about moves.
 */
import { type Formula, type Parsed, type Term, BOT, allNames, and, freeVars, freshName, imp, isBinary, isQuantified, isUnary, not, parse, same, sameTerm, show, showTerm, subst, v } from './formula';
import { type Context, type Proof, conclude, parts } from './kernel';
import { mapParts } from './prover';

export interface Hole {
  id: number;
  ctx: Context;
  goal: Formula;
}
export const START: Proof = { r: 'hole', id: 0 };

/** Every gap, with what is known there and what is wanted. */
export function holes(p: Proof, ctx: Context, goal: Formula): Hole[] {
  const type = (q: Proof) => conclude(q, ctx, true);
  switch (p.r) {
    case 'hole': return [{ id: p.id, ctx, goal }];
    case 'botE': return holes(p.p, ctx, BOT);
    case 'andI':
    case 'iffI': {
      if (goal.k === 'and') return [...holes(p.p, ctx, goal.a), ...holes(p.q, ctx, goal.b)];
      if (goal.k === 'iff') return [...holes(p.p, ctx, imp(goal.a, goal.b)), ...holes(p.q, ctx, imp(goal.b, goal.a))];
      return [];
    }
    case 'orI1': return goal.k === 'or' ? holes(p.p, ctx, goal.a) : [];
    case 'orI2': return goal.k === 'or' ? holes(p.p, ctx, goal.b) : [];
    case 'orE': {
      const f = type(p.p);
      return f.k === 'or' ? [...holes(p.q, [...ctx, [p.h, f.a]], goal), ...holes(p.s, [...ctx, [p.k, f.b]], goal)] : [];
    }
    case 'impI': return goal.k === 'imp' ? holes(p.p, [...ctx, [p.h, p.f]], goal.b) : [];
    case 'notI':
    case 'raa': return holes(p.p, [...ctx, [p.h, p.r === 'raa' ? not(p.f) : p.f]], BOT);
    case 'impE':
    case 'notE': {
      const f = type(p.p);
      return f.k === 'imp' || f.k === 'not' ? holes(p.q, ctx, f.a) : [];
    }
    case 'allI': return holes(p.p, ctx, subst(p.f, p.v, v(p.x)));
    case 'exI': return p.f.k === 'ex' ? holes(p.p, ctx, subst(p.f.a, p.f.v, p.t)) : [];
    case 'exE': {
      const f = type(p.p);
      return f.k === 'ex' ? holes(p.q, [...ctx, [p.h, subst(f.a, f.v, v(p.x))]], goal) : [];
    }
    case 'have': return [...holes(p.p, ctx, p.f), ...holes(p.q, [...ctx, [p.h, p.f]], goal)];
    default: return [];
  }
}
export const fill = (p: Proof, id: number, by: Proof): Proof => (p.r === 'hole' ? (p.id === id ? by : p) : mapParts(p, (q) => fill(q, id, by)));
const nextId = (p: Proof): number => Math.max(p.r === 'hole' ? p.id + 1 : 0, ...parts(p).map(nextId));

/* ------------------------------------------------------------ matching a general fact to a particular case */

type Fit = Map<string, Term>;
function fitTerm(a: Term, b: Term, open: ReadonlySet<string>, s: Fit): boolean {
  if (a.t === 'var' && open.has(a.name)) {
    const old = s.get(a.name);
    if (old) return sameTerm(old, b);
    s.set(a.name, b);
    return true;
  }
  return a.t === b.t && a.name === b.name && (a.t === 'var' || (b.t === 'fn' && a.args.length === b.args.length && a.args.every((x, i) => fitTerm(x, b.args[i], open, s))));
}
function fit(a: Formula, b: Formula, open: ReadonlySet<string>, s: Fit, depth = 0): boolean {
  if (a.k !== b.k) return false;
  if (a.k === 'atom' && b.k === 'atom') return a.p === b.p && a.args.length === b.args.length && a.args.every((x, i) => fitTerm(x, b.args[i], open, s));
  if (isQuantified(a) && isQuantified(b)) {
    // A bound variable matches only its partner, never something open.
    const mark = v(`bound${depth}`);
    const ok = fit(subst(a.a, a.v, mark), subst(b.a, b.v, mark), open, s, depth + 1);
    return ok && [...s.values()].every((t) => !showTerm(t).includes(mark.name));
  }
  if (isBinary(a) && isBinary(b)) return fit(a.a, b.a, open, s, depth) && fit(a.b, b.b, open, s, depth);
  if (isUnary(a) && isUnary(b)) return fit(a.a, b.a, open, s, depth);
  return true;
}
/** Take the leading “for all”s off, giving their variables names that clash with nothing. */
function opened(f: Formula, avoid: ReadonlySet<string>): { vars: string[]; body: Formula } {
  const vars: string[] = [];
  let body = f;
  const used = new Set(avoid);
  while (body.k === 'all') {
    const x = freshName(body.v, used);
    used.add(x);
    vars.push(x);
    body = subst(body.a, body.v, v(x));
  }
  return { vars, body };
}
const special = (p: Proof, vars: readonly string[], s: Fit): Proof => vars.reduce<Proof>((q, x) => ({ r: 'allE', p: q, t: s.get(x)! }), p);
const under = (f: Formula, s: Fit): Formula => [...s].reduce((g, [x, t]) => subst(g, x, t), f);
const namesOf = (ctx: Context, ...fs: Formula[]) => new Set([...ctx.flatMap(([, f]) => [...allNames(f)]), ...fs.flatMap((f) => [...allNames(f)])]);

/* ------------------------------------------------------------ moves */

export interface Move {
  /** What pressing it does, in a few words. */
  label: string;
  proof: Proof;
}
/** A move that needs something typed first. */
export interface Ask {
  label: string;
  needs: 'term' | 'claim';
  use: (typed: { term?: Term; claim?: Formula }) => Proof;
}
export type AnyMove = Move | Ask;
export const asks = (m: AnyMove): m is Ask => 'needs' in m;

interface Maker {
  hole: () => Proof;
  hyp: () => string;
}
function maker(tree: Proof, ctx: Context): Maker {
  let id = nextId(tree);
  let h = Math.max(0, ...ctx.map(([n]) => Number(n.replace(/\D/g, '')) || 0));
  return { hole: () => ({ r: 'hole', id: id++ }), hyp: () => `h${++h}` };
}
const hyp = (h: string): Proof => ({ r: 'hyp', h });

/** What the goal itself allows. */
export function goalMoves(tree: Proof, { ctx, goal }: Hole, classical: boolean): AnyMove[] {
  const { hole, hyp: name } = maker(tree, ctx);
  const out: AnyMove[] = [];
  const add = (label: string, proof: Proof) => out.push({ label, proof });
  const known = ctx.find(([, f]) => same(f, goal));
  if (known) add(`It is already known: ${known[0]}`, hyp(known[0]));
  if (goal.k === 'top') add('⊤ needs no reason', { r: 'topI' });
  if (goal.k === 'and') add('Prove both parts', { r: 'andI', p: hole(), q: hole() });
  if (goal.k === 'iff') add('Prove both directions', { r: 'iffI', p: hole(), q: hole() });
  if (goal.k === 'imp') add(`Suppose ${show(goal.a)}`, { r: 'impI', h: name(), f: goal.a, p: hole() });
  if (goal.k === 'not') add(`Suppose ${show(goal.a)} and look for a contradiction`, { r: 'notI', h: name(), f: goal.a, p: hole() });
  if (goal.k === 'or') {
    add('Prove the first part', { r: 'orI1', p: hole(), f: goal.b });
    add('Prove the second part', { r: 'orI2', p: hole(), f: goal.a });
  }
  if (goal.k === 'all') {
    const x = freshName(goal.v, new Set([...namesOf(ctx), ...freeVars(goal)]));
    add(`Take any ${x}`, { r: 'allI', x, v: goal.v, f: goal.a, p: hole() });
  }
  if (goal.k === 'ex') {
    const f = goal;
    const next = hole();
    out.push({ label: `Name an example for ${goal.v}`, needs: 'term', use: ({ term }) => ({ r: 'exI', f, t: term!, p: next }) });
  }
  if (classical && goal.k !== 'bot') add('Suppose it is false, and look for a contradiction', { r: 'raa', h: name(), f: goal, p: hole() });
  if (goal.k !== 'bot') add('Look for a contradiction in the facts', { r: 'botE', p: hole(), f: goal });
  const [first, second, h] = [hole(), hole(), name()];
  out.push({ label: 'Prove something else first', needs: 'claim', use: ({ claim }) => ({ r: 'have', h, f: claim!, p: first, q: second }) });
  return out;
}

/** Ways to finish or reduce the goal with one fact: what dropping the fact on the goal does. */
export function towards(tree: Proof, { ctx, goal }: Hole, h: string): Move[] {
  const f = ctx.find(([n]) => n === h)?.[1];
  if (!f) return [];
  const { hole } = maker(tree, ctx);
  if (same(f, goal)) return [{ label: 'This is the goal', proof: hyp(h) }];
  if (f.k === 'bot') return [{ label: 'From a contradiction, anything follows', proof: { r: 'botE', p: hyp(h), f: goal } }];
  // Half of an “and”, however deep inside.
  const half = (g: Formula, p: Proof): Proof | null => (same(g, goal) ? p : g.k === 'and' ? (half(g.a, { r: 'andE1', p }) ?? half(g.b, { r: 'andE2', p })) : null);
  const part = half(f, hyp(h));
  if (part) return [{ label: 'The goal is a part of this', proof: part }];
  const { vars, body } = opened(f, namesOf(ctx, goal));
  const open = new Set(vars);
  const attempt = (pattern: Formula, target: Formula): Fit | null => {
    const s: Fit = new Map();
    return fit(pattern, target, open, s) && vars.every((x) => s.has(x)) ? s : null;
  };
  const out: Move[] = [];
  const whole = attempt(body, goal);
  if (whole) return [{ label: 'The goal is a case of this', proof: special(hyp(h), vars, whole) }];
  const arrow = (a: Formula, b: Formula, wrap: (p: Proof) => Proof) => {
    const s = attempt(b, goal);
    if (s) out.push({ label: `It is enough to prove ${show(under(a, s))}`, proof: { r: 'impE', p: wrap(special(hyp(h), vars, s)), q: hole() } });
  };
  if (body.k === 'imp') arrow(body.a, body.b, (p) => p);
  if (body.k === 'iff') {
    arrow(body.a, body.b, (p) => ({ r: 'iffE1', p }));
    arrow(body.b, body.a, (p) => ({ r: 'iffE2', p }));
  }
  if (f.k === 'not') {
    const clash: Proof = { r: 'notE', p: hyp(h), q: hole() };
    out.push({ label: `Prove ${show(f.a)}, which contradicts this`, proof: goal.k === 'bot' ? clash : { r: 'botE', p: clash, f: goal } });
  }
  return out;
}

/** What dropping a fact on the goal does: finish or reduce the goal if it can, and otherwise open the fact up. */
export function dropped(tree: Proof, at: Hole, h: string): Move | null {
  const [direct] = towards(tree, at, h);
  if (direct) return direct;
  const f = at.ctx.find(([n]) => n === h)?.[1];
  if (!f || !['and', 'or', 'ex', 'iff'].includes(f.k)) return null;
  return factMoves(tree, at, h).find((m): m is Move => !asks(m) && !m.label.startsWith('With ')) ?? null;
}

/** What two facts give together: what dropping one fact on another does. */
export function together(tree: Proof, { ctx }: Hole, h1: string, h2: string): Move[] {
  const facts = new Map(ctx);
  const [f1, f2] = [facts.get(h1), facts.get(h2)];
  if (!f1 || !f2 || h1 === h2) return [];
  const { hole, hyp: name } = maker(tree, ctx);
  const out: Move[] = [];
  const have = (label: string, f: Formula, p: Proof) => out.push({ label: `${label} ${show(f)}`, proof: { r: 'have', h: name(), f, p, q: hole() } });
  for (const [h, f, k, g] of [[h1, f1, h2, f2], [h2, f2, h1, f1]] as const) {
    if (f.k === 'not' && same(f.a, g)) return [{ label: 'These contradict each other', proof: { r: 'have', h: name(), f: BOT, p: { r: 'notE', p: hyp(h), q: hyp(k) }, q: hole() } }];
    const { vars, body } = opened(f, namesOf(ctx));
    const open = new Set(vars);
    const arrow = (a: Formula, b: Formula, wrap: (p: Proof) => Proof) => {
      const s: Fit = new Map();
      if (fit(a, g, open, s) && vars.every((x) => s.has(x))) have('So', under(b, s), { r: 'impE', p: wrap(special(hyp(h), vars, s)), q: hyp(k) });
    };
    if (body.k === 'imp') arrow(body.a, body.b, (p) => p);
    if (body.k === 'iff') {
      arrow(body.a, body.b, (p) => ({ r: 'iffE1', p }));
      arrow(body.b, body.a, (p) => ({ r: 'iffE2', p }));
    }
  }
  if (!out.length) have('Join them:', and(f1, f2), { r: 'andI', p: hyp(h1), q: hyp(h2) });
  return out;
}

/** Everything one fact can do, for people who press instead of dragging. */
export function factMoves(tree: Proof, at: Hole, h: string): AnyMove[] {
  const { ctx, goal } = at;
  const f = ctx.find(([n]) => n === h)?.[1];
  if (!f) return [];
  const { hole, hyp: name } = maker(tree, ctx);
  const out: AnyMove[] = [...towards(tree, at, h)];
  const have = (g: Formula, p: Proof, q: Proof): Proof => ({ r: 'have', h: name(), f: g, p, q });
  if (f.k === 'and') out.push({ label: 'Take it apart', proof: have(f.a, { r: 'andE1', p: hyp(h) }, have(f.b, { r: 'andE2', p: hyp(h) }, hole())) });
  if (f.k === 'iff') out.push({ label: 'Take it apart into two arrows', proof: have(imp(f.a, f.b), { r: 'iffE1', p: hyp(h) }, have(imp(f.b, f.a), { r: 'iffE2', p: hyp(h) }, hole())) });
  if (f.k === 'or') out.push({ label: 'Treat the two cases one by one', proof: { r: 'orE', p: hyp(h), h: name(), q: hole(), k: name(), s: hole() } });
  if (f.k === 'ex') {
    const x = freshName(f.v, namesOf(ctx, goal));
    out.push({ label: `Call one such thing ${x}`, proof: { r: 'exE', p: hyp(h), x, h: name(), q: hole() } });
  }
  if (f.k === 'all') {
    const next = hole();
    const k = name();
    out.push({ label: `Use it for a particular ${f.v}`, needs: 'term', use: ({ term }) => ({ r: 'have', h: k, f: subst(f.a, f.v, term!), p: { r: 'allE', p: hyp(h), t: term! }, q: next }) });
  }
  for (const [k] of ctx) if (k !== h) for (const m of together(tree, at, h, k)) if (!m.label.startsWith('Join')) out.push({ ...m, label: `With ${k}: ${m.label}` });
  if (f.k === 'imp' && !ctx.some(([, g]) => same(g, f.a))) out.push({ label: `Prove ${show(f.a)} on the side, to get ${show(f.b)}`, proof: { r: 'have', h: name(), f: f.b, p: { r: 'impE', p: hyp(h), q: hole() }, q: hole() } });
  return out;
}

/**
 * Keep only the first rule of a finished proof, and leave the rest as holes. `rest` remembers what was meant for each
 * hole, so that the next hint goes on with the same proof instead of starting a new one.
 */
export function firstStep(p: Proof, tree: Proof, ctx: Context): { step: Proof; rest: Map<number, Proof> } {
  const { hole } = maker(tree, ctx);
  const rest = new Map<number, Proof>();
  const cut = (q: Proof): Proof => {
    const h = hole();
    if (h.r === 'hole') rest.set(h.id, q);
    return h;
  };
  const step = ((): Proof => {
    switch (p.r) {
      case 'orE': return { ...p, q: cut(p.q), s: cut(p.s) };
      case 'exE':
      case 'have':
      case 'impE':
      case 'notE': return { ...p, q: cut(p.q) };
      case 'andI':
      case 'iffI': return { ...p, p: cut(p.p), q: cut(p.q) };
      case 'botE': return p.p.r === 'notE' ? { ...p, p: { ...p.p, q: cut(p.p.q) } } : p.p.r === 'hyp' ? p : { ...p, p: cut(p.p) };
      case 'orI1':
      case 'orI2':
      case 'impI':
      case 'notI':
      case 'raa':
      case 'allI':
      case 'exI': return { ...p, p: cut(p.p) };
      default: return p;
    }
  })();
  return { step, rest };
}
/** Something sensible to try next, by the look of the goal and the facts alone. It knows nothing of whether it will help. */
export type Nudge =
  | { do: 'fact to goal'; h: string }
  | { do: 'fact to fact'; h: string; onto: string }
  | { do: 'open fact'; h: string }
  | { do: 'rule'; label: string }
  /** Nothing stands out. */
  | { do: 'ask' };
export function nudge(tree: Proof, at: Hole, classical: boolean): Nudge {
  const { ctx, goal } = at;
  const ends = (h: string) => towards(tree, at, h).some((m) => holes(m.proof, ctx, goal).length === 0);
  const done = ctx.find(([h]) => ends(h));
  if (done) return { do: 'fact to goal', h: done[0] };
  const news = (m: Move) => m.proof.r === 'have' && !ctx.some(([, f]) => m.proof.r === 'have' && same(f, m.proof.f));
  for (const [h] of ctx) for (const [k] of ctx) if (together(tree, at, k, h).some((m) => !m.label.startsWith('Join') && news(m))) return { do: 'fact to fact', h, onto: k };
  const has = (f: Formula) => ctx.some(([, g]) => same(f, g));
  // Opened already: a part is known, or, for “there is”, some case of it.
  const shut = ctx.find(([, f]) => (f.k === 'and' ? !has(f.a) || !has(f.b) : f.k === 'or' ? !has(f.a) && !has(f.b) : f.k === 'ex' ? !ctx.some(([, g]) => fit(subst(f.a, f.v, v('?')), g, new Set(['?']), new Map())) : false));
  if (shut) return { do: 'open fact', h: shut[0] };
  const rule = (start: string): Nudge | null => {
    const m = goalMoves(tree, at, classical).find((x) => x.label.startsWith(start));
    return m ? { do: 'rule', label: m.label } : null;
  };
  if (goal.k === 'top') return rule('⊤')!;
  if (goal.k === 'and' || goal.k === 'iff') return rule('Prove both')!;
  if (goal.k === 'imp' || goal.k === 'not') return rule('Suppose')!;
  if (goal.k === 'all') return rule('Take any')!;
  if (goal.k === 'or' && (has(goal.a) || has(goal.b))) return rule(has(goal.a) ? 'Prove the first' : 'Prove the second')!;
  // A denial only helps against a contradiction; anywhere else it leads round in circles.
  const helps = ctx.find(([h, f]) => (f.k !== 'not' || goal.k === 'bot') && towards(tree, at, h).length > 0);
  if (helps) return { do: 'fact to goal', h: helps[0] };
  if (goal.k === 'ex') return rule('Name an example')!;
  return (classical && !has(not(goal)) ? rule('Suppose it is false') : null) ?? (goal.k === 'or' ? rule('Prove the first') : null) ?? { do: 'ask' };
}

/** A typed name that is a variable in use here, such as the a of “take any a”, means that variable. */
export function tied(f: Formula, { ctx, goal }: Hole): Formula {
  const live = new Set([goal, ...ctx.map(([, g]) => g)].flatMap((g) => [...freeVars(g)]));
  const term = (t: Term, bound: readonly string[]): Term => (t.t === 'var' ? t : t.args.length ? { ...t, args: t.args.map((a) => term(a, bound)) } : live.has(t.name) && !bound.includes(t.name) ? v(t.name) : t);
  const go = (g: Formula, bound: readonly string[]): Formula => {
    if (g.k === 'atom') return { ...g, args: g.args.map((a) => term(a, bound)) };
    if (isQuantified(g)) return { ...g, a: go(g.a, [...bound, g.v]) };
    if (isBinary(g)) return { ...g, a: go(g.a, bound), b: go(g.b, bound) };
    return isUnary(g) ? { ...g, a: go(g.a, bound) } : g;
  };
  return go(f, []);
}
/** Read a claim. Without quantifiers or brackets after a name, every letter may stand for a whole claim, r to z included. */
export function readClaim(text: string): Parsed {
  const plain = parse(text, 'propositional');
  return plain.ok ? plain : parse(text, 'first-order');
}
/** Facts typed on one line, separated by commas outside brackets. */
export function splitFacts(text: string): string[] {
  const out = [''];
  let depth = 0;
  for (const c of text) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === ',' && depth <= 0) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((s) => s.trim()).filter(Boolean);
}
