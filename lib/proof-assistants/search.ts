/**
 * A small prover. It tries moves on a board, always going on from the position that looks best. It may be told which
 * moves tend to work, by counting them in proofs that people wrote. Whatever it finds still has to pass the kernel.
 */
import { type OpenGoal, type Position, suggest } from './game';
import { spine } from './term';

/** What kind of goal this is: the first thing anyone would look at. */
export function kindOf(g: OpenGoal): string {
  if (g.type.k === 'pi') return g.text.startsWith('∀') ? 'for all' : 'if … then';
  const [h] = spine(g.type);
  const names: Record<string, string> = { Eq: 'equation', And: 'and', Or: 'or', Exists: 'there exists', False: 'false', Iff: 'if and only if', True: 'true', le: 'at most' };
  return h.k === 'const' ? names[h.name] ?? 'other' : 'other';
}
/** The move without the names it was given. Handing over a known fact counts as an assumption. A named lemma keeps its name, because which lemma matters. */
export const moveKind = (move: string, g: OpenGoal): string => {
  const [m, ...rest] = move.split(' ');
  const what = (m === 'cases' ? rest.slice(0, 1) : rest).join(' ').replace(/[[\]← ]/g, '');
  if (m === 'exists' || m === 'intro') return m;
  if (m === 'exact') return 'assumption';
  return what && !g.known.some((k) => k.name === what) ? `${m} ${what}` : what ? `${m} a fact` : m;
};
/** How often each kind of move was played on each kind of goal. */
export type Habits = ReadonlyMap<string, ReadonlyMap<string, number>>;
export function learn(examples: readonly { start: Position; moves: readonly string[] }[]): Habits {
  const out = new Map<string, Map<string, number>>();
  for (const { start, moves } of examples) {
    let p = start;
    for (const m of moves) {
      const [g] = p.open();
      const r = p.play(m);
      if (!g || !r.ok) break;
      const row = out.get(kindOf(g)) ?? new Map<string, number>();
      out.set(kindOf(g), row.set(moveKind(m, g), (row.get(moveKind(m, g)) ?? 0) + 1));
      p = r.position;
    }
  }
  return out;
}

export interface Node {
  id: number;
  parent: number;
  move: string;
  goals: number;
  text: string;
  state: 'open' | 'tried' | 'solved';
  depth: number;
}
export interface Search {
  nodes: Node[];
  tried: number;
  found: Position | null;
  /** Set when there was nothing left to try. */
  empty: boolean;
}
/** Each step looks at one position and tries every move there. `accept` is whoever judges a finished proof. */
export function* prove(start: Position, options: { lemmas?: readonly string[]; habits?: Habits; limit?: number; depth?: number; accept?: (p: Position) => boolean } = {}): Generator<Search, Search> {
  const { lemmas = [], habits, limit = 400, depth = 14, accept = (p) => p.submit().ok } = options;
  const first = start.open()[0];
  const nodes: Node[] = [{ id: 0, parent: -1, move: '', goals: start.left, text: first?.text ?? '', state: 'open', depth: 0 }];
  const queue: { id: number; p: Position; cost: number; inductions: number }[] = [{ id: 0, p: start, cost: 0, inductions: 0 }];
  const seen = new Set<string>();
  const key = (p: Position) => p.open().map((g) => `${g.known.map((k) => k.text).sort().join(';')}⊢${g.text}`).join('|');
  const out: Search = { nodes, tried: 0, found: start.done ? start : null, empty: false };
  while (queue.length && out.tried < limit && !out.found) {
    let best = 0;
    queue.forEach((q, i) => {
      if (q.cost < queue[best].cost) best = i;
    });
    const [now] = queue.splice(best, 1);
    const node = nodes[now.id];
    node.state = 'tried';
    const [g] = now.p.open();
    const moves = suggest(g, now.p.kernel, lemmas);
    const row = habits?.get(kindOf(g));
    const total = row ? [...row.values()].reduce((a, b) => a + b, 0) : 0;
    for (const m of moves) {
      out.tried++;
      if (m.startsWith('induction') && now.inductions >= 2) continue;
      const r = now.p.play(m);
      if (!r.ok) continue;
      const { position: p } = r;
      const k = key(p);
      if (seen.has(k)) continue;
      seen.add(k);
      // Without habits every move costs the same, plus a little for each goal still open.
      const share = habits ? ((row?.get(moveKind(m, g)) ?? 0) + 0.15) / (total + 0.15 * moves.length) : 1 / moves.length;
      const cost = now.cost + (habits ? -Math.log(share) : 1) + 0.4 * Math.max(0, p.left - now.p.left);
      const id = nodes.length;
      nodes.push({ id, parent: now.id, move: m, goals: p.left, text: p.open()[0]?.text ?? '', state: p.done ? 'solved' : 'open', depth: node.depth + 1 });
      if (p.done) {
        if (!accept(p)) continue;
        out.found = p;
        break;
      }
      if (node.depth + 1 < depth) queue.push({ id, p, cost, inductions: now.inductions + (m.startsWith('induction') ? 1 : 0) });
    }
    yield out;
  }
  out.empty = !queue.length && !out.found;
  return out;
}
export function proveAll(start: Position, options: Parameters<typeof prove>[1] = {}): Search {
  const run = prove(start, options);
  for (;;) {
    const r = run.next();
    if (r.done) return r.value;
  }
}
/** The way back from a node to the start. */
export function pathTo(nodes: readonly Node[], id: number): number[] {
  const out: number[] = [];
  for (let i = id; i >= 0; i = nodes[i].parent) out.unshift(i);
  return out;
}
