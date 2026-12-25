/**
 * A small model of a memory cache: lines of `line` numbers, `sets` × `ways` of them, least recently used
 * thrown out first. Matrices are stored row by row, A then B then C.
 */
export interface CacheShape {
  line: number;
  sets: number;
  ways: number;
}
export const SMALL_CACHE: CacheShape = { line: 8, sets: 16, ways: 4 };

export class Cache {
  private tags: Int32Array;
  private ages: Float64Array;
  private clock = 0;
  hits = 0;
  misses = 0;
  constructor(readonly shape: CacheShape) {
    this.tags = new Int32Array(shape.sets * shape.ways).fill(-1);
    this.ages = new Float64Array(shape.sets * shape.ways);
  }
  /** Touch one number; returns true for a hit. */
  touch(address: number): boolean {
    const { line, sets, ways } = this.shape;
    const block = Math.floor(address / line);
    const base = (block % sets) * ways;
    this.clock++;
    let oldest = base;
    for (let w = base; w < base + ways; w++) {
      if (this.tags[w] === block) {
        this.ages[w] = this.clock;
        this.hits++;
        return true;
      }
      if (this.ages[w] < this.ages[oldest]) oldest = w;
    }
    this.tags[oldest] = block;
    this.ages[oldest] = this.clock;
    this.misses++;
    return false;
  }
}

export type LoopOrder = 'ijk' | 'ikj' | 'jik' | 'jki' | 'kij' | 'kji';
export const LOOP_ORDERS: readonly LoopOrder[] = ['ijk', 'ikj', 'jik', 'jki', 'kij', 'kji'];

/** Every (i, j, k) of C[i][j] += A[i][k]·B[k][j] in a loop order, optionally cut into s × s × s blocks. */
export function* order(n: number, loops: LoopOrder, block = n): Generator<[number, number, number]> {
  const s = Math.max(1, Math.min(n, block));
  const pick = (t: Record<string, number>): [number, number, number] => [t.i, t.j, t.k];
  for (let I = 0; I < n; I += s)
    for (let K = 0; K < n; K += s)
      for (let J = 0; J < n; J += s) {
        const start: Record<string, number> = { i: I, j: J, k: K };
        const [o0, o1, o2] = loops.split('');
        const end = (c: string) => Math.min(n, start[c] + s);
        for (let x = start[o0]; x < end(o0); x++)
          for (let y = start[o1]; y < end(o1); y++)
            for (let z = start[o2]; z < end(o2); z++) yield pick({ [o0]: x, [o1]: y, [o2]: z });
      }
}

export interface CacheRun {
  hits: number;
  misses: number;
  /** Misses for A, B and C separately. */
  byMatrix: [number, number, number];
}

/** Run the whole product through the cache; each step reads A[i][k], B[k][j] and C[i][j]. */
export function simulate(n: number, loops: LoopOrder, block: number, shape: CacheShape = SMALL_CACHE): CacheRun {
  const cache = new Cache(shape);
  const byMatrix: [number, number, number] = [0, 0, 0];
  for (const [i, j, k] of order(n, loops, block)) {
    if (!cache.touch(i * n + k)) byMatrix[0]++;
    if (!cache.touch(n * n + k * n + j)) byMatrix[1]++;
    if (!cache.touch(2 * n * n + i * n + j)) byMatrix[2]++;
  }
  return { hits: cache.hits, misses: cache.misses, byMatrix };
}

/** The fewest misses any order could have: each number fetched once, a line at a time. */
export const coldMisses = (n: number, shape: CacheShape = SMALL_CACHE) => 3 * Math.ceil((n * n) / shape.line);
