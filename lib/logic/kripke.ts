/** Stages of knowledge: Kripke's worlds (1965) for logic without the law of the excluded middle, and possible worlds for □ and ◇. */
import { type Formula, isBinary, letters, show, walk } from './formula';

export interface Stages {
  /** later[i] lists every stage reachable from stage i, itself included. */
  later: number[][];
  /** Edges to draw: a stage and the next ones. */
  next: number[][];
  /** Letters known at each stage. What is known stays known. */
  known: string[][];
}

/** Is this formula established at stage i? */
export function forced(f: Formula, m: Stages, i: number): boolean {
  switch (f.k) {
    case 'atom': return m.known[i].includes(f.p);
    case 'top': return true;
    case 'bot': return false;
    case 'and': return forced(f.a, m, i) && forced(f.b, m, i);
    case 'or': return forced(f.a, m, i) || forced(f.b, m, i);
    case 'imp': return m.later[i].every((j) => !forced(f.a, m, j) || forced(f.b, m, j));
    case 'not': return m.later[i].every((j) => !forced(f.a, m, j));
    case 'iff': return m.later[i].every((j) => forced(f.a, m, j) === forced(f.b, m, j));
    default: throw new Error('stages of knowledge here are for connectives only');
  }
}

export type Verdict = { status: 'provable' } | { status: 'refuted'; model: Stages } | { status: 'too-large' };
/**
 * Decide a formula of intuitionistic propositional logic exactly. A stage is described by which subformulas it establishes;
 * descriptions with a broken promise (an arrow said to fail, with no later stage where it does) are removed until none is left.
 */
export function decide(goal: Formula, maxFree = 12): Verdict {
  const subs: Formula[] = [];
  const place = new Map<string, number>();
  const visit = (f: Formula) => {
    if ('a' in f) visit(f.a);
    if ('b' in f) visit(f.b);
    const k = show(f);
    if (!place.has(k)) place.set(k, subs.push(f) - 1);
  };
  visit(goal);
  const at = (f: Formula) => place.get(show(f))!;
  const free = subs.map((f, i) => i).filter((i) => ['atom', 'imp', 'not', 'iff'].includes(subs[i].k));
  if (free.length > maxFree || subs.length > 30) return { status: 'too-large' };
  let types: number[] = [];
  for (let m = 0; m < 1 << free.length; m++) {
    let t = 0;
    let ok = true;
    subs.forEach((f, i) => {
      const n = free.indexOf(i);
      const has = (g: Formula) => ((t >> at(g)) & 1) === 1;
      let on = n >= 0 && ((m >> n) & 1) === 1;
      if (f.k === 'top') on = true;
      if (f.k === 'and') on = has(f.a) && has(f.b);
      if (f.k === 'or') on = has(f.a) || has(f.b);
      // What a stage claims must hold at the stage itself.
      if (on && f.k === 'imp' && has(f.a) && !has(f.b)) ok = false;
      if (on && f.k === 'not' && has(f.a)) ok = false;
      if (on && f.k === 'iff' && has(f.a) !== has(f.b)) ok = false;
      if (on) t |= 1 << i;
    });
    if (ok) types.push(t);
  }
  const has = (t: number, f: Formula) => ((t >> at(f)) & 1) === 1;
  const above = (t: number, u: number) => (t & u) === t;
  /** Later stages that show why f fails at t. */
  const shows = (f: Formula, u: number) => (f.k === 'imp' ? has(u, f.a) && !has(u, f.b) : f.k === 'not' ? has(u, f.a) : f.k === 'iff' ? has(u, f.a) !== has(u, f.b) : true);
  const arrows = subs.filter((f) => f.k === 'imp' || f.k === 'not' || f.k === 'iff');
  for (;;) {
    const kept = types.filter((t) => arrows.every((f) => has(t, f) || types.some((u) => above(t, u) && shows(f, u))));
    if (kept.length === types.length) break;
    types = kept;
  }
  const bad = types.filter((t) => !has(t, goal));
  if (!bad.length) return { status: 'provable' };
  // Grow a small tree from each possible root and keep the smallest.
  let best: Stages | null = null;
  const bits = (x: number) => {
    let n = 0;
    for (; x; x &= x - 1) n++;
    return n;
  };
  for (const root of [...bad].sort((a, b) => bits(b) - bits(a)).slice(0, 40)) {
    const nodes: number[] = [root];
    const next: number[][] = [[]];
    const later: number[][] = [];
    for (let i = 0; i < nodes.length && nodes.length < 24; i++)
      for (const f of arrows) {
        if (has(nodes[i], f)) continue;
        if (shows(f, nodes[i]) || next[i].some((j) => shows(f, nodes[j]))) continue;
        // The fullest stage that shows it needs the fewest stages after it.
        const u = types.filter((x) => above(nodes[i], x) && shows(f, x)).sort((a, b) => bits(b) - bits(a))[0];
        next[i].push(nodes.push(u) - 1);
        next.push([]);
      }
    for (let i = nodes.length - 1; i >= 0; i--) later[i] = [i, ...next[i].flatMap((j) => later[j])];
    const m: Stages = { later, next, known: nodes.map((t) => letters(goal).filter((p) => place.has(p) && ((t >> place.get(p)!) & 1) === 1)) };
    if (!forced(goal, m, 0) && (!best || m.next.length < best.next.length)) best = m;
  }
  if (!best) throw new Error('a refutation was promised but not built');
  return { status: 'refuted', model: prune(best, goal) };
}

/** Drop stages while the formula still fails at the start. */
function prune(m: Stages, goal: Formula): Stages {
  const without = (drop: number): Stages | null => {
    if (drop === 0) return null;
    // Remove the stage and everything after it.
    const gone = new Set(m.later[drop]);
    const keep = m.next.map((_, i) => i).filter((i) => !gone.has(i));
    const to = new Map(keep.map((i, j) => [i, j]));
    const map = (l: number[]) => l.filter((j) => to.has(j)).map((j) => to.get(j)!);
    return { next: keep.map((i) => map(m.next[i])), later: keep.map((i) => map(m.later[i])), known: keep.map((i) => m.known[i]) };
  };
  for (let i = 1; i < m.next.length; i++) {
    const s = without(i);
    if (s && !forced(goal, s, 0)) return prune(s, goal);
  }
  return m;
}

/* ------------------------------------------------------------ possible worlds */

export interface Frame {
  size: number;
  /** sees[i][j]: from world i, world j is possible. */
  sees: boolean[][];
}
export interface ModalModel extends Frame {
  /** Letters true at each world. */
  true: ReadonlySet<string>[];
}
export function trueAt(f: Formula, m: ModalModel, i: number): boolean {
  switch (f.k) {
    case 'atom': return m.true[i].has(f.p);
    case 'top': return true;
    case 'bot': return false;
    case 'not': return !trueAt(f.a, m, i);
    case 'box': return m.sees[i].every((s, j) => !s || trueAt(f.a, m, j));
    case 'dia': return m.sees[i].some((s, j) => s && trueAt(f.a, m, j));
    case 'and': return trueAt(f.a, m, i) && trueAt(f.b, m, i);
    case 'or': return trueAt(f.a, m, i) || trueAt(f.b, m, i);
    case 'imp': return !trueAt(f.a, m, i) || trueAt(f.b, m, i);
    case 'iff': return trueAt(f.a, m, i) === trueAt(f.b, m, i);
    default: throw new Error('no quantifiers in these worlds');
  }
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Is the formula true at every world, however its letters are assigned? If not, one assignment and world where it fails. */
export function validOn(f: Formula, frame: Frame): { valid: true } | { valid: false; world: number; true: ReadonlySet<string>[] } {
  const ps = letters(f);
  const n = frame.size;
  if (ps.length * n > 16) throw new Error('too many letters to try every assignment');
  for (let m = 0; m < 1 << (ps.length * n); m++) {
    const on = range(n).map((i) => new Set(ps.filter((_, j) => (m >> (i * ps.length + j)) & 1)));
    for (const i of range(n)) if (!trueAt(f, { ...frame, true: on }, i)) return { valid: false, world: i, true: on };
  }
  return { valid: true };
}
export const LAWS: readonly { id: string; name: string; formula: string; shape: string; test: (f: Frame) => boolean }[] = [
  { id: 'T', name: 'T', formula: '□p → p', shape: 'every world sees itself', test: ({ size, sees }) => range(size).every((i) => sees[i][i]) },
  { id: 'D', name: 'D', formula: '□p → ◇p', shape: 'every world sees some world', test: ({ sees }) => sees.every((r) => r.some(Boolean)) },
  { id: '4', name: '4', formula: '□p → □□p', shape: 'two steps can be made in one', test: ({ size, sees }) => range(size).every((i) => range(size).every((j) => !sees[i][j] || range(size).every((k) => !sees[j][k] || sees[i][k]))) },
  { id: 'B', name: 'B', formula: 'p → □◇p', shape: 'every arrow runs both ways', test: ({ size, sees }) => range(size).every((i) => range(size).every((j) => !sees[i][j] || sees[j][i])) },
  { id: '5', name: '5', formula: '◇p → □◇p', shape: 'worlds seen from one place see each other', test: ({ size, sees }) => range(size).every((i) => range(size).every((j) => !sees[i][j] || range(size).every((k) => !sees[i][k] || sees[j][k]))) },
];
/** The provability law of Löb (1955): □ behaves like “provable”. True on a finite frame exactly when it has no way round and no gaps. */
export const LOB = '□(□p → p) → □p';

export const modalDepth = (f: Formula): number => {
  let d = 0;
  walk(f, (_, path) => {
    let n = 0;
    let g = f;
    for (const c of path + ' ') {
      if (g.k === 'box' || g.k === 'dia') n++;
      if (c === ' ') break;
      g = c === 'b' && isBinary(g) ? g.b : 'a' in g ? g.a : g;
    }
    d = Math.max(d, n);
  });
  return d;
};
