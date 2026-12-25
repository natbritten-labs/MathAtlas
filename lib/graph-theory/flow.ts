import type { Graph } from './graph';

/** Flow through pipes that carry a limited amount one way each, and the cuts that stop it. */

export interface Pipe {
  from: number;
  to: number;
  capacity: number;
}

export interface Network {
  n: number;
  pipes: readonly Pipe[];
  source: number;
  sink: number;
}

/** One step of a way from source to sink: along a pipe with room to spare, or back along one that is in use. */
export interface PathStep {
  pipe: number;
  forward: boolean;
}

/** A shortest way to send more, given what flows now, or null when there is none. */
export function augmentingPath({ n, pipes, source, sink }: Network, flow: readonly number[]): { steps: PathStep[]; amount: number } | null {
  const out: PathStep[][] = Array.from({ length: n }, () => []);
  pipes.forEach(({ from, to, capacity }, pipe) => {
    if (flow[pipe] < capacity) out[from].push({ pipe, forward: true });
    if (flow[pipe] > 0) out[to].push({ pipe, forward: false });
  });
  const by = new Array<PathStep | null>(n).fill(null);
  const seen = new Array<boolean>(n).fill(false);
  seen[source] = true;
  const queue = [source];
  for (let i = 0; i < queue.length && !seen[sink]; i++) {
    for (const step of out[queue[i]]) {
      const w = step.forward ? pipes[step.pipe].to : pipes[step.pipe].from;
      if (seen[w]) continue;
      seen[w] = true;
      by[w] = step;
      queue.push(w);
    }
  }
  if (!seen[sink]) return null;
  const steps: PathStep[] = [];
  let amount = Infinity;
  for (let v = sink; v !== source; ) {
    const step = by[v]!;
    const p = pipes[step.pipe];
    steps.push(step);
    amount = Math.min(amount, step.forward ? p.capacity - flow[step.pipe] : flow[step.pipe]);
    v = step.forward ? p.from : p.to;
  }
  return { steps: steps.reverse(), amount };
}

export function augment(flow: readonly number[], { steps, amount }: { steps: readonly PathStep[]; amount: number }): number[] {
  const next = [...flow];
  for (const { pipe, forward } of steps) next[pipe] += forward ? amount : -amount;
  return next;
}

/** What leaves the source less what comes back to it. */
export const flowValue = ({ pipes, source }: Network, flow: readonly number[]) => pipes.reduce((s, p, i) => s + (p.from === source ? flow[i] : 0) - (p.to === source ? flow[i] : 0), 0);

/** The vertices that more flow could still reach. When the flow is greatest, the pipes out of them form a least cut. */
export function reachable({ n, pipes, source }: Network, flow: readonly number[]): boolean[] {
  const seen = new Array<boolean>(n).fill(false);
  seen[source] = true;
  const stack = [source];
  while (stack.length) {
    const v = stack.pop()!;
    pipes.forEach((p, i) => {
      const w = p.from === v && flow[i] < p.capacity ? p.to : p.to === v && flow[i] > 0 ? p.from : -1;
      if (w >= 0 && !seen[w]) {
        seen[w] = true;
        stack.push(w);
      }
    });
  }
  return seen;
}

/** The greatest flow, by shortest augmenting paths (Edmonds and Karp), with a cut that proves it. */
export function maxFlow(net: Network): { flow: number[]; value: number; side: boolean[]; cut: number[]; rounds: number } {
  let flow = net.pipes.map(() => 0);
  let rounds = 0;
  for (let path = augmentingPath(net, flow); path; path = augmentingPath(net, flow)) {
    flow = augment(flow, path);
    rounds++;
  }
  const side = reachable(net, flow);
  const cut = net.pipes.flatMap((p, i) => (side[p.from] && !side[p.to] ? [i] : []));
  return { flow, value: flowValue(net, flow), side, cut, rounds };
}

/**
 * Greatest flow for larger networks, by Dinic's method on typed arrays. Arcs come in pairs, each the
 * reverse of the other, so a two-way link is one pair with room both ways.
 */
export class Dinic {
  private readonly head: Int32Array;
  private to: Int32Array;
  private next: Int32Array;
  private room: Float64Array;
  private arcs = 0;
  constructor(private readonly n: number, links: number) {
    this.head = new Int32Array(n).fill(-1);
    this.to = new Int32Array(2 * links);
    this.next = new Int32Array(2 * links);
    this.room = new Float64Array(2 * links);
  }
  /** Returns the number of the arc, for `used`. */
  link(a: number, b: number, there: number, back = 0): number {
    const k = this.arcs;
    this.to[k] = b;
    this.room[k] = there;
    this.next[k] = this.head[a];
    this.head[a] = k;
    this.to[k + 1] = a;
    this.room[k + 1] = back;
    this.next[k + 1] = this.head[b];
    this.head[b] = k + 1;
    this.arcs += 2;
    return k;
  }
  /** What the arc can still carry. */
  left = (k: number) => this.room[k];
  run(s: number, t: number): number {
    const { head, to, next, room, n } = this;
    const level = new Int32Array(n);
    const at = new Int32Array(n);
    const queue = new Int32Array(n);
    const path = new Int32Array(n);
    let total = 0;
    for (;;) {
      level.fill(-1);
      level[s] = 0;
      queue[0] = s;
      for (let i = 0, end = 1; i < end; i++) {
        for (let k = head[queue[i]]; k >= 0; k = next[k]) {
          if (room[k] > 0 && level[to[k]] < 0) {
            level[to[k]] = level[queue[i]] + 1;
            queue[end++] = to[k];
          }
        }
      }
      if (level[t] < 0) return total;
      at.set(head);
      // Depth-first search kept on a list of arcs, so that long paths cannot overflow the stack.
      let depth = 0;
      let v = s;
      for (;;) {
        if (v === t) {
          let least = Infinity;
          for (let i = 0; i < depth; i++) least = Math.min(least, room[path[i]]);
          let back = 0;
          for (let i = depth - 1; i >= 0; i--) {
            room[path[i]] -= least;
            room[path[i] ^ 1] += least;
            if (room[path[i]] <= 0) back = i;
          }
          total += least;
          depth = back;
          v = to[path[back] ^ 1];
          continue;
        }
        while (at[v] >= 0 && !(room[at[v]] > 0 && level[to[at[v]]] === level[v] + 1)) at[v] = next[at[v]];
        if (at[v] >= 0) {
          path[depth++] = at[v];
          v = to[at[v]];
        } else {
          if (v === s) break;
          level[v] = -1;
          v = to[path[--depth] ^ 1];
        }
      }
    }
  }
  /** After `run`, the side of a least cut that holds the source. */
  sourceSide(s: number): Uint8Array {
    const seen = new Uint8Array(this.n);
    seen[s] = 1;
    const stack = [s];
    while (stack.length) {
      for (let k = this.head[stack.pop()!]; k >= 0; k = this.next[k]) {
        if (this.room[k] > 0 && !seen[this.to[k]]) {
          seen[this.to[k]] = 1;
          stack.push(this.to[k]);
        }
      }
    }
    return seen;
  }
}

/**
 * Menger: as many routes from s to t as possible that share no edge (or no vertex between the ends),
 * and as few edges (or vertices) that block every route. The two numbers agree. Two vertices joined by an
 * edge cannot be parted by deleting other vertices, so the edge itself then counts as a route and as a block.
 */
export function separate(g: Graph, s: number, t: number, by: 'edges' | 'vertices'): { count: number; routes: number[][]; edges: number[]; vertices: number[] } {
  const inn = (v: number) => (by === 'vertices' ? 2 * v : v);
  const out = (v: number) => (by === 'vertices' ? 2 * v + 1 : v);
  const pipes: Pipe[] = [];
  if (by === 'vertices') for (let v = 0; v < g.n; v++) pipes.push({ from: inn(v), to: out(v), capacity: v === s || v === t ? 1e6 : 1 });
  const first = pipes.length;
  // An edge may be blocked only when it joins s to t directly; other blocks are vertices.
  const wide = (a: number, b: number) => (by === 'vertices' && !((a === s && b === t) || (a === t && b === s)) ? 1e6 : 1);
  for (const [a, b] of g.edges) pipes.push({ from: out(a), to: inn(b), capacity: wide(a, b) }, { from: out(b), to: inn(a), capacity: wide(a, b) });
  const net: Network = { n: by === 'vertices' ? 2 * g.n : g.n, pipes, source: out(s), sink: inn(t) };
  const { flow, value, cut } = maxFlow(net);
  for (let k = first; k < pipes.length; k += 2) {
    const both = Math.min(flow[k], flow[k + 1]);
    flow[k] -= both;
    flow[k + 1] -= both;
  }
  const next: number[][] = Array.from({ length: g.n }, () => []);
  g.edges.forEach(([a, b], i) => {
    for (let c = 0; c < flow[first + 2 * i]; c++) next[a].push(b);
    for (let c = 0; c < flow[first + 2 * i + 1]; c++) next[b].push(a);
  });
  const routes = Array.from({ length: value }, () => {
    const route = [s];
    while (route[route.length - 1] !== t) {
      const v = next[route[route.length - 1]].pop()!;
      // Drop any loop the route has made.
      const seen = route.indexOf(v);
      if (seen >= 0) route.length = seen;
      route.push(v);
    }
    return route;
  });
  return {
    count: value,
    routes,
    edges: [...new Set(cut.filter((k) => k >= first).map((k) => (k - first) >> 1))],
    vertices: cut.filter((k) => k < first),
  };
}
