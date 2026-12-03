import { makeRng, shuffle, type Rng } from './stats';

/**
 * Schelling's segregation model (1971) on a square grid that wraps around at
 * the edges. Every cell is empty or holds an agent from one of two groups.
 * An agent is content when at least a threshold share of its occupied
 * neighbours (the eight surrounding cells) belong to its own group; a
 * discontented agent moves to an empty cell. Nothing else happens, and yet
 * mild thresholds sort a mixed city into large one-group districts.
 */

export const EMPTY = 0;
export const GROUP_A = 1;
export const GROUP_B = 2;

export interface City {
  size: number;
  /** EMPTY, GROUP_A or GROUP_B for each cell, row by row */
  cells: Uint8Array;
  rng: Rng;
}

/**
 * Where a discontented agent goes: any empty cell at random (Schelling's
 * restless version), or the first of a few random empty cells where it
 * would be content, falling back to a random one.
 */
export type MoveRule = 'random' | 'content';

export interface SchellingRules {
  /** minimum share of like neighbours each group wants, [group A, group B], 0…1 */
  thresholds: readonly [number, number];
  rule: MoveRule;
}

export function createCity(size: number, { vacancy = 0.1, shareA = 0.5, seed = 1 } = {}): City {
  const rng = makeRng(seed);
  const cells = new Uint8Array(size * size);
  for (let i = 0; i < cells.length; i++) {
    const r = rng.next();
    cells[i] = r < vacancy ? EMPTY : rng.next() < shareA ? GROUP_A : GROUP_B;
  }
  return { size, cells, rng };
}

/** A perfectly integrated checkerboard, with a share of cells left empty at random. */
export function checkerboardCity(size: number, vacancy = 0.1, seed = 1): City {
  const rng = makeRng(seed);
  const cells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) cells[y * size + x] = rng.next() < vacancy ? EMPTY : (x + y) % 2 ? GROUP_B : GROUP_A;
  return { size, cells, rng };
}

/** Like and occupied neighbours of the agent (or would-be agent of `group`) at cell i. */
export function neighbourCounts(city: City, i: number, group = city.cells[i]): { like: number; occupied: number } {
  const { size, cells } = city;
  const x = i % size;
  const y = (i - x) / size;
  let like = 0;
  let occupied = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const row = ((y + dy + size) % size) * size;
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const c = cells[row + ((x + dx + size) % size)];
      if (c !== EMPTY) {
        occupied++;
        if (c === group) like++;
      }
    }
  }
  return { like, occupied };
}

/** An agent with no neighbours at all has nobody to object to, so it is content. */
function contentWith(like: number, occupied: number, threshold: number): boolean {
  return occupied === 0 || like >= threshold * occupied - 1e-9;
}

export function isContent(city: City, i: number, thresholds: readonly [number, number]): boolean {
  const g = city.cells[i];
  if (g === EMPTY) return true;
  const { like, occupied } = neighbourCounts(city, i);
  return contentWith(like, occupied, thresholds[g - 1]);
}

/** Indices of every discontented agent. */
export function discontented(city: City, thresholds: readonly [number, number]): Int32Array {
  const out = new Int32Array(city.cells.length);
  let n = 0;
  for (let i = 0; i < city.cells.length; i++) if (city.cells[i] !== EMPTY && !isContent(city, i, thresholds)) out[n++] = i;
  return out.slice(0, n);
}

/**
 * Let up to `maxMoves` discontented agents move, chosen in random order.
 * Contentment is rechecked just before each move because earlier moves
 * change the neighbourhoods. Returns the cells agents moved into.
 */
export function schellingStep(city: City, rules: SchellingRules, maxMoves = Infinity): number[] {
  const { cells, rng } = city;
  const movers = discontented(city, rules.thresholds);
  shuffle(movers, rng);
  const empties: number[] = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] === EMPTY) empties.push(i);
  const arrivals: number[] = [];
  if (!empties.length) return arrivals;
  for (let k = 0; k < movers.length && arrivals.length < maxMoves; k++) {
    const from = movers[k];
    if (isContent(city, from, rules.thresholds)) continue;
    const g = cells[from];
    let pick = rng.int(empties.length);
    if (rules.rule === 'content') {
      // the agent leaves its old cell before judging new ones
      cells[from] = EMPTY;
      for (let t = 0; t < 40; t++) {
        const j = rng.int(empties.length);
        const { like, occupied } = neighbourCounts(city, empties[j], g);
        if (contentWith(like, occupied, rules.thresholds[g - 1])) {
          pick = j;
          break;
        }
      }
    }
    const to = empties[pick];
    cells[from] = EMPTY;
    cells[to] = g;
    empties[pick] = from;
    arrivals.push(to);
  }
  return arrivals;
}

export interface SegregationMeasures {
  /** average share of like neighbours among occupied neighbours, over agents with any neighbours */
  similarity: number;
  /** share of agents who are discontented */
  discontentedShare: number;
  /** share of adjacent occupied pairs that are mixed (a measure of border length) */
  mixedEdges: number;
}

export function measureCity(city: City, thresholds: readonly [number, number]): SegregationMeasures {
  const { cells, size } = city;
  let simSum = 0;
  let simCount = 0;
  let agents = 0;
  let unhappy = 0;
  let pairs = 0;
  let mixed = 0;
  for (let i = 0; i < cells.length; i++) {
    const g = cells[i];
    if (g === EMPTY) continue;
    agents++;
    const { like, occupied } = neighbourCounts(city, i);
    if (occupied) {
      simSum += like / occupied;
      simCount++;
    }
    if (!contentWith(like, occupied, thresholds[g - 1])) unhappy++;
    // right and down neighbours, so each pair is counted once
    const x = i % size;
    const right = i - x + ((x + 1) % size);
    const down = (i + size) % cells.length;
    for (const j of [right, down]) {
      if (cells[j] === EMPTY) continue;
      pairs++;
      if (cells[j] !== g) mixed++;
    }
  }
  return {
    similarity: simCount ? simSum / simCount : 0,
    discontentedShare: agents ? unhappy / agents : 0,
    mixedEdges: pairs ? mixed / pairs : 0,
  };
}

/**
 * Duncan and Duncan's index of dissimilarity over square tracts of
 * `block × block` cells: the share of either group that would have to move
 * tract for every tract to match the city-wide mix. This is the measure used
 * for real cities with census tracts. D = ½ Σ |aₖ/A − bₖ/B|.
 */
export function dissimilarityIndex(city: City, block: number): number {
  const { cells, size } = city;
  const tracts = Math.ceil(size / block);
  const a = new Float64Array(tracts * tracts);
  const b = new Float64Array(tracts * tracts);
  let A = 0;
  let B = 0;
  for (let i = 0; i < cells.length; i++) {
    const x = i % size;
    const t = Math.floor((i - x) / size / block) * tracts + Math.floor(x / block);
    if (cells[i] === GROUP_A) {
      a[t]++;
      A++;
    } else if (cells[i] === GROUP_B) {
      b[t]++;
      B++;
    }
  }
  if (!A || !B) return 0;
  let d = 0;
  for (let t = 0; t < a.length; t++) d += Math.abs(a[t] / A - b[t] / B);
  return d / 2;
}

/**
 * Run whole rounds (every discontented agent gets one chance to move) until
 * nobody wants to move or `maxRounds` pass. Returns the rounds used and
 * whether the city came to rest.
 */
export function runToRest(city: City, rules: SchellingRules, maxRounds: number): { rounds: number; settled: boolean } {
  for (let r = 0; r < maxRounds; r++) {
    if (schellingStep(city, rules).length === 0) return { rounds: r, settled: true };
  }
  return { rounds: maxRounds, settled: discontented(city, rules.thresholds).length === 0 };
}
