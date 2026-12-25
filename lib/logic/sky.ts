/** A small sky: suns, moons and comets of three sizes placed anywhere, and the words for talking about them. */
import { type Formula, freeVars, isBinary, isQuantified, isUnary, not, or, and, imp, signature, substTerm } from './formula';
import { type Env, type World, truth } from './model';

export type Body = 'sun' | 'moon' | 'comet';
export interface Thing {
  body: Body;
  /** 1 small, 2 medium, 3 large. */
  size: 1 | 2 | 3;
  /** Position from 0 to 100 across and 0 to 100 up. */
  x: number;
  y: number;
  /** A letter a … f, if it has been given one. */
  name?: string;
}
export const NEAR = 28;
export const RADIUS = { 1: 3.2, 2: 4.8, 3: 6.6 } as const;

export const SKY_WORDS: Record<string, { arity: number; says: string; holds: (t: readonly Thing[]) => boolean }> = {
  Sun: { arity: 1, says: 'x is a sun', holds: ([a]) => a.body === 'sun' },
  Moon: { arity: 1, says: 'x is a moon', holds: ([a]) => a.body === 'moon' },
  Comet: { arity: 1, says: 'x is a comet', holds: ([a]) => a.body === 'comet' },
  Big: { arity: 1, says: 'x is large', holds: ([a]) => a.size === 3 },
  Small: { arity: 1, says: 'x is small', holds: ([a]) => a.size === 1 },
  left: { arity: 2, says: 'x is to the left of y', holds: ([a, b]) => a.x < b.x },
  above: { arity: 2, says: 'x is above y', holds: ([a, b]) => a.y > b.y },
  near: { arity: 2, says: 'x and y are within the drawn ring', holds: ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y) <= NEAR },
  bigger: { arity: 2, says: 'x is larger than y', holds: ([a, b]) => a.size > b.size },
};

export const skyWorld = (things: readonly Thing[]): World => ({
  size: things.length,
  holds: (p, args) => SKY_WORDS[p]?.holds(args.map((i) => things[i])) ?? false,
  apply: (f) => things.findIndex((t) => t.name === f),
});

/** What stops this sentence from being about this sky, or null. */
export function skyProblem(f: Formula, things: readonly Thing[]): string | null {
  const free = [...freeVars(f)];
  if (free.length) return `${free[0]} is not bound: start with ∀${free[0]} or ∃${free[0]}`;
  const s = signature([f]);
  if ('error' in s) return s.error;
  for (const [p, n] of s.predicates) {
    if (p === '=') continue;
    const w = SKY_WORDS[p];
    if (!w) return `“${p}” is not a word for this sky; try ${Object.keys(SKY_WORDS).slice(0, 3).join(', ')} or left`;
    if (w.arity !== n) return `${p} is about ${w.arity === 1 ? 'one thing' : 'two things'}`;
  }
  for (const [g, n] of s.functions) {
    if (n) return `“${g}” is not a word for this sky`;
    if (!things.some((t) => t.name === g)) return `nothing in the sky is named ${g}`;
  }
  return null;
}

/* ------------------------------------------------------------ the game behind the quantifiers */

/** One side claims that the formula is true, the other that it is false. `claims` says which side the reader is on now. */
export interface Position {
  f: Formula;
  env: Env;
  /** The reader is defending this formula rather than attacking it. */
  defending: boolean;
}
export type Turn = 'reader' | 'computer' | 'over';

/** Rewrite so that every move is a choice: arrows become “not … or …”, and ¬ swaps the sides. */
export function simplify(p: Position): Position {
  let q = p;
  for (;;) {
    if (q.f.k === 'not') q = { ...q, f: q.f.a, defending: !q.defending };
    else if (q.f.k === 'imp') q = { ...q, f: or(not(q.f.a), q.f.b) };
    else if (q.f.k === 'iff') q = { ...q, f: and(imp(q.f.a, q.f.b), imp(q.f.b, q.f.a)) };
    else return q;
  }
}
/** The defender chooses at “or” and “there is”; the attacker at “and” and “for all”. */
export function turn(p: Position): Turn {
  const { f, defending } = simplify(p);
  if (f.k === 'or' || f.k === 'ex') return defending ? 'reader' : 'computer';
  if (f.k === 'and' || f.k === 'all') return defending ? 'computer' : 'reader';
  return 'over';
}
/** A move is a thing for a quantifier, or part 0 or 1 of “and” or “or”. */
export function play(p: Position, move: number): Position {
  const q = simplify(p);
  if (isQuantified(q.f)) return { ...q, f: q.f.a, env: { ...q.env, [q.f.v]: move } };
  if (isBinary(q.f)) return { ...q, f: move ? q.f.b : q.f.a };
  throw new Error('the game is over');
}
export const readerWins = (p: Position, w: World): boolean => truth(p.f, w, p.env) === p.defending;
export function moves(p: Position, w: World): number[] {
  const { f } = simplify(p);
  return isQuantified(f) ? Array.from({ length: w.size }, (_, i) => i) : isBinary(f) ? [0, 1] : [];
}
/** A winning move for whoever is to move if there is one; otherwise the first. */
export function bestMove(p: Position, w: World): number {
  const all = moves(p, w);
  const mine = turn(p) === 'reader';
  return all.find((m) => readerWins(play(p, m), w) === mine) ?? all[0] ?? -1;
}

/** The formula with the things chosen so far written in for their variables. */
export function filled(p: Position, names: (i: number) => string): Formula {
  const go = (f: Formula, env: Env): Formula => {
    if (f.k === 'atom') return { ...f, args: f.args.map((a) => Object.entries(env).reduce((t, [x, i]) => substTerm(t, x, { t: 'fn', name: names(i), args: [] }), a)) };
    if (isQuantified(f)) {
      const { [f.v]: hidden, ...rest } = env;
      void hidden;
      return { ...f, a: go(f.a, rest) };
    }
    if (isBinary(f)) return { ...f, a: go(f.a, env), b: go(f.b, env) };
    if (isUnary(f)) return { ...f, a: go(f.a, env) };
    return f;
  };
  return go(p.f, p.env);
}
