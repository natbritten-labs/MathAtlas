/**
 * The plain way: try every coloring, with the colors introduced in order so that renaming them does not count.
 * It shares no code with the clause-learning solver, so on small graphs each can be checked against the other.
 */
import { neighbors } from './graph';

export interface Exhausted {
  /** Colorings found, up to renaming the colors. */
  count: number;
  first: number[] | null;
  /** Vertices given a color, over the whole search. */
  steps: number;
  /** False when the step limit was reached, in which case the count is only a lower bound. */
  finished: boolean;
}

type SmallGraph = { n: number; edges: readonly (readonly [number, number])[] };

/** Vertices in an order where each one, if possible, touches many already placed. */
export function searchOrder(g: SmallGraph): number[] {
  const adj = neighbors(g);
  const placed = new Uint8Array(g.n);
  const order: number[] = [];
  while (order.length < g.n) {
    let best = -1;
    let score = -1;
    for (let v = 0; v < g.n; v++) {
      if (placed[v]) continue;
      const s = adj[v].filter((w) => placed[w]).length * 1000 + adj[v].length;
      if (s > score) [best, score] = [v, s];
    }
    placed[best] = 1;
    order.push(best);
  }
  return order;
}

export function tryEverything(g: SmallGraph, k: number, { maxSteps = 2_000_000, stopAtFirst = false, onColoring }: { maxSteps?: number; stopAtFirst?: boolean; onColoring?: (colors: number[]) => void } = {}): Exhausted {
  const adj = neighbors(g);
  const order = searchOrder(g);
  const colors = Array<number>(g.n).fill(-1);
  const out: Exhausted = { count: 0, first: null, steps: 0, finished: true };
  const place = (i: number, used: number): boolean => {
    if (i === g.n) {
      out.count++;
      out.first ??= [...colors];
      onColoring?.([...colors]);
      return !stopAtFirst;
    }
    const v = order[i];
    for (let c = 0; c < Math.min(k, used + 1); c++) {
      if (adj[v].some((w) => colors[w] === c)) continue;
      if (out.steps >= maxSteps) {
        out.finished = false;
        return false;
      }
      out.steps++;
      colors[v] = c;
      const go = place(i + 1, Math.max(used, c + 1));
      colors[v] = -1;
      if (!go) return false;
    }
    return true;
  };
  place(0, 0);
  return out;
}

/** The fewest colors that work, by trying k = 1, 2, 3… Only for small graphs. */
export function chromaticNumber(g: SmallGraph): number {
  for (let k = 1; ; k++) {
    const r = tryEverything(g, k, { stopAtFirst: true });
    if (r.first) return k;
    if (!r.finished) throw new Error('too big to settle by trying everything');
  }
}

/** The size of a largest set of vertices with no edge inside it. */
export function independenceNumber(g: SmallGraph): number {
  const adj = neighbors(g).map((l) => new Set(l));
  const grow = (rest: number[], size: number, best: number): number => {
    if (size + rest.length <= best) return best;
    if (!rest.length) return size;
    const [v, ...others] = rest;
    return grow(others, size, grow(others.filter((w) => !adj[v].has(w)), size + 1, best));
  };
  return grow(Array.from({ length: g.n }, (_, i) => i), 0, 0);
}

/* ------------------------------------------------------------ a search you can watch */

export interface TraceStep {
  kind: 'guess' | 'forced' | 'stuck' | 'back' | 'done';
  vertex: number;
  color: number;
  /** Colors after the step, −1 for none. */
  colors: number[];
  /** Guesses still standing. */
  depth: number;
}

/**
 * Guess, follow what is forced, and undo the last guess when some vertex has no color left. Every step is recorded.
 * With `start` given, those vertices are colored first, for free.
 */
export function traceSearch(g: SmallGraph, k: number, start: readonly (readonly [number, number])[] = [], maxSteps = 400): { steps: TraceStep[]; answer: number[] | null; dead: number; finished: boolean } {
  const adj = neighbors(g);
  const colors = Array<number>(g.n).fill(-1);
  for (const [v, c] of start) colors[v] = c;
  const steps: TraceStep[] = [];
  let dead = 0;
  let finished = true;
  const free = (v: number) => Array.from({ length: k }, (_, c) => c).filter((c) => !adj[v].some((w) => colors[w] === c));
  const note = (kind: TraceStep['kind'], vertex: number, color: number, depth: number) => steps.push({ kind, vertex, color, colors: [...colors], depth });
  const go = (depth: number): boolean => {
    const forced: number[] = [];
    const undo = () => {
      for (const v of forced) colors[v] = -1;
      return false;
    };
    for (;;) {
      if (steps.length >= maxSteps) {
        finished = false;
        return true;
      }
      let pick = -1;
      let options: number[] = [];
      for (let v = 0; v < g.n; v++) {
        if (colors[v] >= 0) continue;
        const o = free(v);
        if (pick < 0 || o.length < options.length) [pick, options] = [v, o];
      }
      if (pick < 0) {
        note('done', -1, -1, depth);
        return true;
      }
      if (!options.length) {
        dead++;
        note('stuck', pick, -1, depth);
        return undo();
      }
      if (options.length === 1) {
        colors[pick] = options[0];
        forced.push(pick);
        note('forced', pick, options[0], depth);
        continue;
      }
      // Among equally free vertices take one that touches the colored part.
      for (let v = 0; v < g.n; v++)
        if (colors[v] < 0 && free(v).length === options.length && adj[v].filter((w) => colors[w] >= 0).length > adj[pick].filter((w) => colors[w] >= 0).length) [pick, options] = [v, free(v)];
      for (const c of options) {
        colors[pick] = c;
        note('guess', pick, c, depth + 1);
        if (go(depth + 1)) return true;
        colors[pick] = -1;
        note('back', pick, c, depth);
      }
      return undo();
    }
  };
  const solved = go(0) && finished;
  return { steps, answer: solved ? steps[steps.length - 1].colors : null, dead, finished };
}
