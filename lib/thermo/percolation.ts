/**
 * Growing to the edge: percolation (clusters of open sites or bonds), fire
 * spreading through them, branching outbreaks, and the sandpile that brings
 * itself to the edge.
 */

import { type Rng, findRoot } from '@/lib/mechanics/numerics';

/* ------------------------------------------------------------------ */
/* Clusters                                                            */
/* ------------------------------------------------------------------ */

/** Where an endless cluster first appears, for open sites on a square lattice (from simulation), and exactly for the other two. */
export const SITE_PC = 0.59274605;
export const THRESHOLDS = { 'square-site': SITE_PC, 'square-bond': 0.5, 'triangular-site': 0.5 } as const;
export type Percolation = keyof typeof THRESHOLDS;

/** Exponents in two dimensions: cluster sizes fall as s^(−τ), and the largest cluster at the edge has about L^D sites. */
export const TAU = 187 / 91;
export const FRACTAL_DIMENSION = 91 / 48;

/** Union–find: a root's entry is minus the size of its set. */
export function findSet(parent: Int32Array, i: number): number {
  let root = i;
  while (parent[root] >= 0) root = parent[root];
  while (parent[i] >= 0) {
    const next = parent[i];
    parent[i] = root;
    i = next;
  }
  return root;
}

export function joinSets(parent: Int32Array, i: number, j: number): number {
  let a = findSet(parent, i);
  let b = findSet(parent, j);
  if (a === b) return a;
  if (parent[a] > parent[b]) [a, b] = [b, a];
  parent[a] += parent[b];
  parent[b] = a;
  return a;
}

/** A random number for each site of an L × L square; a site is open when its number is below p, so raising p only opens more. */
export function randomField(L: number, rng: Rng): Float32Array {
  const u = new Float32Array(L * L);
  for (let i = 0; i < u.length; i++) u[i] = Math.min(0.99999994, rng.uniform());
  return u;
}

export interface Clusters {
  /** The number of each site's cluster, from 0 in order of size, largest first; −1 for a closed site. */
  label: Int32Array;
  /** Cluster sizes, largest first. */
  sizes: number[];
  /** Whether each cluster joins the top edge to the bottom. */
  spans: boolean[];
  open: number;
}

/**
 * Clusters of the sites whose number is below p; neighbours share an edge.
 * Opposite edges of the square are joined only if `wrap` is set, which spares
 * the counts of sizes from clusters cut short (`spans` then means little).
 */
export function clustersOf(u: ArrayLike<number>, L: number, p: number, wrap = false): Clusters {
  const N = L * L;
  const parent = new Int32Array(N).fill(-1);
  let open = 0;
  for (let i = 0; i < N; i++) {
    if (!(u[i] < p)) continue;
    open++;
    const left = i % L > 0 ? i - 1 : wrap ? i + L - 1 : -1;
    const above = i >= L ? i - L : wrap ? i + N - L : -1;
    if (left >= 0 && u[left] < p) joinSets(parent, i, left);
    if (above >= 0 && u[above] < p) joinSets(parent, i, above);
  }
  const roots: number[] = [];
  for (let i = 0; i < N; i++) if (u[i] < p && parent[i] < 0) roots.push(i);
  roots.sort((a, b) => parent[a] - parent[b]);
  const number = new Int32Array(N);
  roots.forEach((r, k) => (number[r] = k));
  const label = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (u[i] < p) label[i] = number[findSet(parent, i)];
  const atTop = new Uint8Array(roots.length);
  const spans = new Array<boolean>(roots.length).fill(false);
  for (let x = 0; x < L; x++) if (label[x] >= 0) atTop[label[x]] = 1;
  for (let x = 0; x < L; x++) {
    const bottom = label[N - L + x];
    if (bottom >= 0 && atTop[bottom]) spans[bottom] = true;
  }
  return { label, sizes: roots.map((r) => -parent[r]), spans, open };
}

/**
 * Open the sites (or bonds) of an L × L square in random order, each with its
 * own random number, until the open ones first join top to bottom. Returns the
 * number at which they did: the square spans at p exactly when p is above it.
 */
export function spanningThreshold(kind: Percolation, L: number, rng: Rng): number {
  const N = L * L;
  const top = N;
  const bottom = N + 1;
  const parent = new Int32Array(N + 2).fill(-1);
  const bond = kind === 'square-bond';
  // Each row's end sites belong to the edges from the start if it is bonds that open.
  if (bond) {
    for (let x = 0; x < L; x++) {
      joinSets(parent, x, top);
      joinSets(parent, N - L + x, bottom);
    }
  }
  const count = bond ? 2 * N : N;
  // Random number and index packed into one, so that a plain numerical sort orders them.
  const keys = new Float64Array(count);
  for (let i = 0; i < count; i++) keys[i] = Math.floor(rng.uniform() * 4294967296) * 1048576 + i;
  keys.sort();
  const isOpen = new Uint8Array(N);
  for (let k = 0; k < count; k++) {
    const i = keys[k] % 1048576;
    if (bond) {
      const site = i >> 1;
      const x = site % L;
      if (i & 1) {
        if (site >= N - L) continue;
        joinSets(parent, site, site + L);
      } else {
        if (x === L - 1) continue;
        joinSets(parent, site, site + 1);
      }
    } else {
      isOpen[i] = 1;
      const x = i % L;
      if (x > 0 && isOpen[i - 1]) joinSets(parent, i, i - 1);
      if (x < L - 1 && isOpen[i + 1]) joinSets(parent, i, i + 1);
      if (i >= L && isOpen[i - L]) joinSets(parent, i, i - L);
      if (i < N - L && isOpen[i + L]) joinSets(parent, i, i + L);
      if (kind === 'triangular-site') {
        if (x < L - 1 && i < N - L && isOpen[i + L + 1]) joinSets(parent, i, i + L + 1);
        if (x > 0 && i >= L && isOpen[i - L - 1]) joinSets(parent, i, i - L - 1);
      }
      if (i < L) joinSets(parent, i, top);
      if (i >= N - L) joinSets(parent, i, bottom);
    }
    if (findSet(parent, top) === findSet(parent, bottom)) return Math.floor(keys[k] / 1048576) / 4294967296;
  }
  return 1;
}

/** Cluster sizes sorted into bins whose width doubles every `perDoubling` bins, for averaging over many squares. */
export class SizeBins {
  readonly edges: number[] = [1];
  readonly counts: Float64Array;
  /** Sites (or trials) the counts are shared among. */
  sites = 0;

  constructor(
    readonly largest: number,
    perDoubling = 2,
  ) {
    for (let k = 1; this.edges[this.edges.length - 1] <= largest; k++) {
      const edge = Math.ceil(2 ** (k / perDoubling) - 1e-9);
      if (edge > this.edges[this.edges.length - 1]) this.edges.push(edge);
    }
    this.counts = new Float64Array(this.edges.length - 1);
  }

  add(size: number): void {
    if (size < 1) return;
    let lo = 0;
    let hi = this.counts.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (this.edges[m] <= size) lo = m;
      else hi = m - 1;
    }
    this.counts[lo]++;
  }

  /** Per site and per unit of size in each bin with any clusters in it: where its middle is, and the error for independent counts. */
  density(): { s: number; value: number; error: number; count: number }[] {
    const out: { s: number; value: number; error: number; count: number }[] = [];
    for (let b = 0; b < this.counts.length; b++) {
      const count = this.counts[b];
      if (count === 0) continue;
      const width = this.edges[b + 1] - this.edges[b];
      const value = count / (width * this.sites);
      out.push({ s: Math.sqrt(this.edges[b] * (this.edges[b + 1] - 1)), value, error: value / Math.sqrt(count), count });
    }
    return out;
  }
}

/* ------------------------------------------------------------------ */
/* Fire                                                                */
/* ------------------------------------------------------------------ */

export interface Fire {
  /** The step at which each tree caught, −1 if it has not. */
  time: Int32Array;
  /** Trees that are burning now. */
  front: number[];
  step: number;
  burnt: number;
}

/** A fire about to start at the given sites; those with no tree are ignored. */
export function lightFire(u: ArrayLike<number>, L: number, p: number, at: readonly number[]): Fire {
  const time = new Int32Array(L * L).fill(-1);
  const front: number[] = [];
  for (const i of at) {
    if (!(u[i] < p) || time[i] >= 0) continue;
    time[i] = 0;
    front.push(i);
  }
  return { time, front, step: 0, burnt: front.length };
}

/** One step: every tree beside a burning one catches, and those that were burning burn out. Returns whether anything still burns. */
export function burnStep(fire: Fire, u: ArrayLike<number>, L: number, p: number): boolean {
  const N = L * L;
  const next: number[] = [];
  if (fire.front.length === 0) return false;
  fire.step++;
  for (const i of fire.front) {
    const x = i % L;
    for (let k = 0; k < 4; k++) {
      const j = k === 0 ? (x < L - 1 ? i + 1 : -1) : k === 1 ? (x > 0 ? i - 1 : -1) : k === 2 ? (i < N - L ? i + L : -1) : i - L;
      if (j < 0 || fire.time[j] >= 0 || !(u[j] < p)) continue;
      fire.time[j] = fire.step;
      next.push(j);
      fire.burnt++;
    }
  }
  fire.front = next;
  return next.length > 0;
}

/** Light the whole top row and let it burn out: steps until the last tree caught, and the trees burnt. */
export function burnDown(u: ArrayLike<number>, L: number, p: number): { steps: number; burnt: number; trees: number } {
  const fire = lightFire(u, L, p, Array.from({ length: L }, (_, x) => x));
  let steps = 0;
  while (burnStep(fire, u, L, p)) steps = fire.step;
  let trees = 0;
  for (let i = 0; i < L * L; i++) if (u[i] < p) trees++;
  return { steps, burnt: fire.burnt, trees };
}

/* ------------------------------------------------------------------ */
/* Branching                                                           */
/* ------------------------------------------------------------------ */

/** A random whole number with Poisson's distribution, for means up to a few. */
export function poisson(mean: number, rng: Rng): number {
  const floor = Math.exp(-mean);
  let k = 0;
  for (let product = rng.uniform(); product > floor; product *= rng.uniform()) k++;
  return k;
}

/**
 * An outbreak in which each case passes it to a Poisson number of others with
 * mean R: cases per generation, stopped once there are `cap` in all. If a list
 * is given, it is filled with the place of each case's parent in the
 * generation before, one array per generation after the first.
 */
export function outbreak(R: number, rng: Rng, cap: number, parents?: number[][]): { generations: number[]; total: number; capped: boolean } {
  const generations = [1];
  let total = 1;
  for (;;) {
    let next = 0;
    const now = generations[generations.length - 1];
    const from: number[] = [];
    parents?.push(from);
    for (let i = 0; i < now; i++) {
      const others = poisson(R, rng);
      next += others;
      if (parents) for (let k = 0; k < others; k++) from.push(i);
      if (total + next >= cap) {
        generations.push(next);
        return { generations, total: total + next, capped: true };
      }
    }
    if (next === 0) return { generations, total, capped: false };
    generations.push(next);
    total += next;
  }
}

function logFactorial(n: number): number {
  if (n < 256) {
    let s = 0;
    for (let k = 2; k <= n; k++) s += Math.log(k);
    return s;
  }
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n ** 3);
}

/** The chance that an outbreak ends with exactly n cases, e^(−Rn)(Rn)^(n−1)/n! (Borel 1942). For large n at R = 1 it falls as n^(−3/2)/√(2π). */
export function borel(n: number, R: number): number {
  if (R <= 0) return n === 1 ? 1 : 0;
  return Math.exp(-R * n + (n - 1) * Math.log(R * n) - logFactorial(n));
}

/** The chance that an outbreak never ends: the root of q = 1 − e^(−Rq), zero for R up to 1. */
export function neverEnds(R: number): number {
  if (R <= 1) return 0;
  const excess = (q: number) => 1 - Math.exp(-R * q) - q;
  // The root lies above its straight-line estimate's half, and below 1.
  return findRoot(excess, Math.min(0.5, (R - 1) / (R * R)), 1, 1e-12);
}

/** The mean number of cases, 1/(1 − R) below R = 1. */
export function meanOutbreak(R: number): number {
  return R < 1 ? 1 / (1 - R) : Infinity;
}

/* ------------------------------------------------------------------ */
/* Sand                                                                */
/* ------------------------------------------------------------------ */

export interface Pile {
  L: number;
  /** Grains on each site. */
  grains: Int32Array;
  /** Sites with four grains or more, waiting to topple. */
  active: number[];
  added: number;
  /** Grains that have fallen off an edge or been spilt. */
  lost: number;
}

export function createPile(L: number): Pile {
  return { L, grains: new Int32Array(L * L), active: [], added: 0, lost: 0 };
}

/** Put a grain on a site. It may need to topple: call `toppleWave` until nothing does. */
export function addGrain(pile: Pile, i: number): void {
  pile.added++;
  pile.grains[i]++;
  if (pile.grains[i] === 4) pile.active.push(i);
}

/**
 * Every site that is now too steep sends a grain to each of its four sides at
 * once; a grain over the edge is lost, and each of the others is spilt with
 * the chance given. Returns the sites that toppled.
 */
export function toppleWave(pile: Pile, spill = 0, rng?: Rng): number[] {
  const { L, grains } = pile;
  const N = L * L;
  const now = pile.active;
  for (const i of now) grains[i] -= 4;
  // A site with eight or more is still steep; any other joins the next wave when its grains, arriving one at a time, reach four.
  const next = now.filter((i) => grains[i] >= 4);
  for (const i of now) {
    const x = i % L;
    for (let k = 0; k < 4; k++) {
      const j = k === 0 ? (x < L - 1 ? i + 1 : -1) : k === 1 ? (x > 0 ? i - 1 : -1) : k === 2 ? (i < N - L ? i + L : -1) : i - L;
      if (j < 0 || (spill > 0 && rng && rng.uniform() < spill)) pile.lost++;
      else if (++grains[j] === 4) next.push(j);
    }
  }
  pile.active = next;
  return now;
}

export interface Avalanche {
  /** Topplings. */
  size: number;
  /** Waves until it stopped. */
  duration: number;
}

/** Add a grain and let the pile settle. */
export function dropAndSettle(pile: Pile, i: number, spill = 0, rng?: Rng): Avalanche {
  addGrain(pile, i);
  let size = 0;
  let duration = 0;
  while (pile.active.length) {
    size += toppleWave(pile, spill, rng).length;
    duration++;
  }
  return { size, duration };
}

export function grainsOn(pile: Pile): number {
  let sum = 0;
  for (let i = 0; i < pile.grains.length; i++) sum += pile.grains[i];
  return sum;
}

/** Mean grains per site of an endless pile that has brought itself to the edge: exactly 17/8. */
export const PILE_DENSITY = 17 / 8;

/**
 * The mean number of topplings per grain dropped at random, exactly, for a
 * pile that loses on average as many grains as it is given: a quarter of the
 * mean time for a random walker to leave (Dhar 1990). Solved by relaxation.
 */
export function meanAvalanche(L: number, spill = 0): number {
  const keep = 1 - spill;
  // By symmetry one quarter would do, but the whole square is quick enough.
  const g = new Float64Array((L + 2) * (L + 2));
  const w = L + 2;
  const rho = keep * Math.cos(Math.PI / (L + 1));
  const omega = 2 / (1 + Math.sqrt(1 - rho * rho));
  for (let sweep = 0; sweep < 40 * L; sweep++) {
    let change = 0;
    for (let y = 1; y <= L; y++) {
      for (let x = 1; x <= L; x++) {
        const i = x + w * y;
        const d = (1 + keep * (g[i - 1] + g[i + 1] + g[i - w] + g[i + w])) / 4 - g[i];
        g[i] += omega * d;
        if (Math.abs(d) > change) change = Math.abs(d);
      }
    }
    if (change < 1e-10 * L * L) break;
  }
  let sum = 0;
  for (let i = 0; i < g.length; i++) sum += g[i];
  return sum / (L * L);
}
