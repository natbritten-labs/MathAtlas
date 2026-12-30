import { colourWith } from '@/lib/graph-theory/coloring';

/**
 * Finishing a map with four colours, one piece at a time, by Kempe's method: when a piece touches all four
 * colours, swap two of them along a chain. Colours are 0 to 3, and −1 is clear glass.
 */

export const COLOURS = 4;

export interface Swap {
  from: number;
  pair: readonly [number, number];
  /** The chain, as the pieces reached after 0, 1, 2, … steps from where it begins */
  waves: number[][];
}

type Graph = readonly (readonly number[])[];

/** Everything joined to `from` through pieces of its own colour and `other`. */
export function chainFrom(adj: Graph, colour: readonly number[], from: number, other: number): Swap {
  const pair = [colour[from], other] as const;
  const seen = new Set([from]);
  const waves = [[from]];
  for (;;) {
    const next: number[] = [];
    for (const v of waves[waves.length - 1]) for (const w of adj[v]) {
      if (seen.has(w) || !pair.includes(colour[w])) continue;
      seen.add(w);
      next.push(w);
    }
    if (!next.length) return { from, pair, waves };
    waves.push(next);
  }
}

export function swapped(colour: readonly number[], { waves, pair: [a, b] }: Swap): number[] {
  const out = [...colour];
  for (const v of waves.flat()) out[v] = out[v] === a ? b : a;
  return out;
}

export function free(adj: Graph, colour: readonly number[], v: number): number[] {
  const used = new Set(adj[v].map((w) => colour[w]));
  return Array.from({ length: COLOURS }, (_, c) => c).filter((c) => !used.has(c));
}

/** The fewest swaps after which v has a colour to take, all of them starting next to v. Null when `depth` of them are not enough. */
export function freeing(adj: Graph, colour: readonly number[], v: number, depth = 3): Swap[] | null {
  let front: { colour: readonly number[]; swaps: Swap[] }[] = [{ colour, swaps: [] }];
  const seen = new Set([colour.join()]);
  for (let step = 0; step <= depth; step++) {
    const done = front.find((s) => free(adj, s.colour, v).length);
    if (done) return done.swaps;
    if (step === depth) break;
    const next: typeof front = [];
    for (const s of front) for (const w of adj[v]) {
      for (let c = 0; c < COLOURS && s.colour[w] >= 0; c++) {
        if (c === s.colour[w]) continue;
        const swap = chainFrom(adj, s.colour, w, c);
        const after = swapped(s.colour, swap);
        const key = after.join();
        if (!seen.has(key)) { seen.add(key); next.push({ colour: after, swaps: [...s.swaps, swap] }); }
      }
    }
    front = next;
  }
  return null;
}

/** Kempe's method can fail, though the theorem says a colouring exists. Then look for a fresh one of the whole map. */
export function startAgain(adj: Graph): number[] {
  const found = colourWith(adj, COLOURS);
  if (typeof found === 'string') throw new Error('No colouring found');
  return found.colour;
}

/** A colour that v can take, usually the one that is rarest just beyond its neighbours, so that colours do not clump. */
export function pick(adj: Graph, colour: readonly number[], v: number, rand: () => number): number {
  const crowd = new Array<number>(COLOURS).fill(0);
  for (const w of adj[v]) for (const x of adj[w]) if (colour[x] >= 0) crowd[colour[x]]++;
  const open = free(adj, colour, v).sort((a, b) => crowd[a] - crowd[b]);
  return open[rand() < 0.72 ? 0 : Math.floor(rand() * open.length)];
}

/** Among these pieces, a stuck one that a single swap frees, with a chain long enough to follow and short enough to take in. */
export function goodExample(adj: Graph, colour: readonly number[], among: readonly number[], area: (v: number) => number): { piece: number; score: number } | null {
  let best: { piece: number; score: number } | null = null;
  for (const v of among) {
    if (colour[v] >= 0 || free(adj, colour, v).length) continue;
    const swap = freeing(adj, colour, v, 1)?.[0];
    const size = swap?.waves.flat().length ?? 0;
    const score = 12 * Math.min(0.5, area(v)) - Math.abs(size - 15);
    if (size > 3 && (!best || score > best.score)) best = { piece: v, score };
  }
  return best;
}
