import { neighbours, type Graph } from './graph';

/**
 * Something that passes along edges. The model is the simplest there is: each vertex is healthy, ill or
 * recovered, an ill vertex passes it along each edge at a fixed rate and recovers at a fixed rate. It is an
 * illustration of how structure matters, and no real disease is this simple.
 */

export const HEALTHY = 0;
export const ILL = 1;
export const RECOVERED = 2;
export const PROTECTED = 3;

export interface Outbreak {
  state: Uint8Array;
  time: number;
  /** How many vertices each vertex passed it to. */
  passed: Int32Array;
  /** Who each vertex caught it from, −1 for the first ones and those never ill. */
  from: Int32Array;
  ill: number;
  everIll: number;
}

export function outbreak(n: number, first: readonly number[], shielded: Iterable<number> = []): Outbreak {
  const state = new Uint8Array(n);
  for (const v of shielded) state[v] = PROTECTED;
  let ill = 0;
  for (const v of first) {
    if (state[v] !== HEALTHY) continue;
    state[v] = ILL;
    ill++;
  }
  return { state, time: 0, passed: new Int32Array(n), from: new Int32Array(n).fill(-1), ill, everIll: ill };
}

/** Moves an outbreak on by dt, in short steps. `rate` is along each edge and recovery takes one unit of time on average. */
export function spread(o: Outbreak, adj: readonly (readonly number[])[], rate: number, dt: number, rand: () => number): void {
  const steps = Math.max(1, Math.ceil(dt / 0.02));
  const h = dt / steps;
  const pass = 1 - Math.exp(-rate * h);
  const mend = 1 - Math.exp(-h);
  for (let k = 0; k < steps && o.ill; k++) {
    const caught: number[] = [];
    const mended: number[] = [];
    for (let v = 0; v < adj.length; v++) {
      if (o.state[v] !== ILL) continue;
      for (const w of adj[v]) {
        if (o.state[w] !== HEALTHY || rand() >= pass) continue;
        // Marked 4 until the step ends: those who catch it now can pass it on only from the next one.
        o.state[w] = 4;
        caught.push(w);
        o.from[w] = v;
        o.passed[v]++;
      }
      if (rand() < mend) mended.push(v);
    }
    for (const v of caught) o.state[v] = ILL;
    for (const v of mended) o.state[v] = RECOVERED;
    o.ill += caught.length - mended.length;
    o.everIll += caught.length;
  }
  o.time += dt;
}

/**
 * The whole course at once: every edge would pass it on, if ever asked, with chance r/(1 + r). Because the
 * time a vertex is ill is shared by its edges, each vertex draws one such time and then each edge its luck.
 * Returns how many are ever ill.
 */
export function finalSize(adj: readonly (readonly number[])[], rate: number, first: readonly number[], shielded: ReadonlySet<number>, rand: () => number): number {
  const seen = new Uint8Array(adj.length);
  for (const v of shielded) seen[v] = 1;
  const queue = first.filter((v) => !seen[v]);
  for (const v of queue) seen[v] = 1;
  for (let i = 0; i < queue.length; i++) {
    const pass = 1 - Math.exp(rate * Math.log(1 - rand()));
    for (const w of adj[queue[i]]) {
      if (seen[w] || rand() >= pass) continue;
      seen[w] = 1;
      queue.push(w);
    }
  }
  return queue.length;
}

/** The chance along each edge above which a tree-like network with these degrees lets an outbreak grow: mean degree over (mean square − mean). */
export function threshold(degree: readonly number[]): number {
  const mean = degree.reduce((s, d) => s + d, 0);
  const square = degree.reduce((s, d) => s + d * d, 0);
  return square > mean ? mean / (square - mean) : Infinity;
}

/** Who to protect: a number of vertices chosen by one of several rules. */
export type Rule = 'random' | 'friend' | 'hubs';
export function protect(g: Graph, count: number, rule: Rule, rand: () => number): number[] {
  const adj = neighbours(g);
  const chosen = new Set<number>();
  const want = Math.min(count, g.n);
  if (rule === 'hubs') return [...adj.keys()].sort((a, b) => adj[b].length - adj[a].length || a - b).slice(0, want);
  for (let k = 0; k < 200 * g.n && chosen.size < want; k++) {
    const v = Math.floor(rand() * g.n);
    // Asking a random person to name a friend finds hubs without a map of the network (Cohen, Havlin and ben-Avraham, 2003).
    if (rule === 'random') chosen.add(v);
    else if (adj[v].length) chosen.add(adj[v][Math.floor(rand() * adj[v].length)]);
  }
  for (let v = 0; chosen.size < want; v++) chosen.add(v);
  return [...chosen];
}

/** One outbreak in which every link passes it on with chance t, each on its own: how many it reaches. */
export function reach(adj: readonly (readonly number[])[], t: number, first: number, rand: () => number): number {
  const seen = new Uint8Array(adj.length);
  seen[first] = 1;
  const queue = [first];
  for (let i = 0; i < queue.length; i++) {
    for (const w of adj[queue[i]]) {
      if (seen[w] || rand() >= t) continue;
      seen[w] = 1;
      queue.push(w);
    }
  }
  return queue.length;
}

/** The share that a large outbreak reaches, predicted from the numbers of links alone as if they were joined at random (Newman, 2002). It is also the chance that an outbreak becomes large. */
export function largeShare(degree: readonly number[], t: number): number {
  const tally = new Map<number, number>();
  for (const d of degree) tally.set(d, (tally.get(d) ?? 0) + 1);
  const total = degree.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  // The chance that following a link does not lead into the large outbreak.
  let u = 0;
  for (let k = 0; k < 5000; k++) {
    const x = 1 - t + t * u;
    let next = 0;
    for (const [d, c] of tally) if (d) next += (c * d * x ** (d - 1)) / total;
    if (Math.abs(next - u) < 1e-12) break;
    u = next;
  }
  let miss = 0;
  for (const [d, c] of tally) miss += (c / degree.length) * (1 - t + t * u) ** d;
  return Math.max(0, 1 - miss);
}
