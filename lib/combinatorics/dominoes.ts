import { determinant } from './exact';
import type { Rng } from './random';
import { bigBelow } from './random';

/** Domino tilings: regions of squares counted exactly, and random tilings of the Aztec diamond. */

export interface Region {
  w: number;
  h: number;
  /** 1 where there is a square, row by row from the top. */
  cells: Uint8Array;
}

export const rectangle = (w: number, h: number): Region => ({ w, h, cells: new Uint8Array(w * h).fill(1) });

/** Squares of each colour of the chessboard. A domino covers one of each. */
export function colours(r: Region): [number, number] {
  const c: [number, number] = [0, 0];
  r.cells.forEach((v, k) => v && c[((k % r.w) + Math.floor(k / r.w)) % 2]++);
  return c;
}

/**
 * The number of tilings, sweeping square by square and remembering only which of the next squares
 * are already covered. Works for any region, holes included. `sample` draws a tiling, all equally likely.
 */
export function dominoTilings(r: Region): { count: bigint; sample: (rng: Rng) => [number, number][] | null } {
  const { w, h, cells } = r;
  const memo = new Map<number, bigint>();
  const size = 1 << w;
  const finish = (k: number, covered: number): bigint => {
    if (k === w * h) return covered ? BigInt(0) : BigInt(1);
    const key = k * size + covered;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let ways = BigInt(0);
    for (const [, next] of moves(k, covered)) ways += finish(k + 1, next);
    memo.set(key, ways);
    return ways;
  };
  const moves = (k: number, covered: number): ['skip' | 'across' | 'down', number][] => {
    const c = k % w;
    const bit = 1 << c;
    if (!cells[k] || covered & bit) return [['skip', covered & ~bit]];
    const out: ['across' | 'down', number][] = [];
    if (c + 1 < w && cells[k + 1] && !(covered & (bit << 1))) out.push(['across', covered | (bit << 1)]);
    if (k + w < w * h && cells[k + w]) out.push(['down', covered | bit]);
    return out;
  };
  const count = colours(r)[0] === colours(r)[1] ? finish(0, 0) : BigInt(0);
  return {
    count,
    sample: (rng) => {
      if (count === BigInt(0)) return null;
      const out: [number, number][] = [];
      let covered = 0;
      for (let k = 0; k < w * h; k++) {
        const open = moves(k, covered);
        const ways = open.map(([, next]) => finish(k + 1, next));
        let pick = bigBelow(ways.reduce((a, b) => a + b, BigInt(0)), rng);
        let i = 0;
        while (pick >= ways[i]) pick -= ways[i++];
        covered = open[i][1];
        if (open[i][0] === 'across') out.push([k, k + 1]);
        if (open[i][0] === 'down') out.push([k, k + w]);
      }
      return out;
    },
  };
}

/** Whether some missing square is walled in by the region. */
export function hasHole(r: Region): boolean {
  const [W, H] = [r.w + 2, r.h + 2];
  const open = new Uint8Array(W * H).fill(1);
  r.cells.forEach((v, k) => v && (open[(Math.floor(k / r.w) + 1) * W + (k % r.w) + 1] = 0));
  const queue = [0];
  open[0] = 0;
  for (const k of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const [x, y] = [(k % W) + dx, Math.floor(k / W) + dy];
    if (x < 0 || y < 0 || x >= W || y >= H || !open[y * W + x]) continue;
    open[y * W + x] = 0;
    queue.push(y * W + x);
  }
  return open.some((v) => v === 1);
}

/** Kasteleyn's matrix: a row for each dark square, a column for each light one, ±1 where they are neighbours. */
export function kasteleynMatrix(r: Region): bigint[][] {
  const index = [new Map<number, number>(), new Map<number, number>()];
  r.cells.forEach((v, k) => {
    if (!v) return;
    const side = index[((k % r.w) + Math.floor(k / r.w)) % 2];
    side.set(k, side.size);
  });
  return [...index[0].keys()].map((k) => {
    const row = new Array<bigint>(index[1].size).fill(BigInt(0));
    const c = k % r.w;
    const link = (j: number, value: bigint) => index[1].has(j) && (row[index[1].get(j)!] = value);
    if (c > 0) link(k - 1, BigInt(1));
    if (c + 1 < r.w) link(k + 1, BigInt(1));
    link(k - r.w, c % 2 ? -BigInt(1) : BigInt(1));
    link(k + r.w, c % 2 ? -BigInt(1) : BigInt(1));
    return row;
  });
}

/** |det| of Kasteleyn's matrix: the number of tilings of any region without holes (Kasteleyn 1961; Temperley and Fisher 1961). */
export function kasteleynCount(r: Region): bigint {
  const [a, b] = colours(r);
  if (a !== b) return BigInt(0);
  const d = determinant(kasteleynMatrix(r));
  return d < BigInt(0) ? -d : d;
}

/* The Aztec diamond. */

export const NORTH = 1;
export const SOUTH = 2;
export const WEST = 3;
const EAST = 4;
/** Added to the direction of a domino made in the latest step. */
export const FRESH = 4;
/** How each kind of domino slides: x to the right, y down. */
export const SLIDE: readonly (readonly [number, number])[] = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]];
export const direction = (code: number): number => (code > FRESH ? code - FRESH : code);

/**
 * A tiling of the Aztec diamond of some order, grown by domino shuffling (Elkies, Kuperberg, Larsen
 * and Propp, 1992). The square of side 2·order holds, at the top left cell of each domino, its
 * direction. North and south dominoes lie across, west and east ones stand.
 */
export interface Aztec {
  order: number;
  tiles: Uint8Array;
}
export const emptyAztec = (): Aztec => ({ order: 0, tiles: new Uint8Array(0) });

export const inDiamond = (order: number, x: number, y: number): boolean => Math.abs(x + 0.5 - order) + Math.abs(y + 0.5 - order) <= order;

/** Remove the pairs that would run into each other, slide the rest, and fill each new two-by-two gap. `across` is the chance of a lying pair. */
export function shuffleStep(a: Aztec, rng: Rng, across = 0.5): Aztec {
  const s = 2 * a.order;
  const S = s + 2;
  const old = a.tiles;
  const tiles = new Uint8Array(S * S);
  const full = new Uint8Array(S * S);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const d = direction(old[y * s + x]);
    if (!d) continue;
    if (d === SOUTH && y + 1 < s && direction(old[(y + 1) * s + x]) === NORTH) continue;
    if (d === NORTH && y > 0 && direction(old[(y - 1) * s + x]) === SOUTH) continue;
    if (d === EAST && x + 1 < s && direction(old[y * s + x + 1]) === WEST) continue;
    if (d === WEST && x > 0 && direction(old[y * s + x - 1]) === EAST) continue;
    const k = (y + 1 + SLIDE[d][1]) * S + x + 1 + SLIDE[d][0];
    tiles[k] = d;
    full[k] = 1;
    full[d <= SOUTH ? k + 1 : k + S] = 1;
  }
  const order = a.order + 1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = y * S + x;
    if (full[k] || !inDiamond(order, x, y)) continue;
    if (rng() < across) {
      tiles[k] = NORTH + FRESH;
      tiles[k + S] = SOUTH + FRESH;
    } else {
      tiles[k] = WEST + FRESH;
      tiles[k + 1] = EAST + FRESH;
    }
    full[k] = full[k + 1] = full[k + S] = full[k + S + 1] = 1;
  }
  return { order, tiles };
}

/** Turns the pair in place, if one of the four two-by-two blocks round the cell (x, y) holds one. */
function turnIn(tiles: Uint8Array, s: number, x: number, y: number): boolean {
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= s || j >= s ? 0 : direction(tiles[j * s + i]));
  for (const [i, j] of [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]]) {
    const [p, below, beside] = [at(i, j), at(i, j + 1), at(i + 1, j)];
    const lying = (p === NORTH || p === SOUTH) && (below === NORTH || below === SOUTH);
    const standing = (p === WEST || p === EAST) && (beside === WEST || beside === EAST);
    if (!lying && !standing) continue;
    tiles[(lying ? j + 1 : j) * s + (lying ? i : i + 1)] = 0;
    if (lying) [tiles[j * s + i], tiles[j * s + i + 1]] = p === NORTH ? [WEST, EAST] : [EAST, WEST];
    else [tiles[j * s + i], tiles[(j + 1) * s + i]] = p === WEST ? [NORTH, SOUTH] : [SOUTH, NORTH];
    return true;
  }
  return false;
}

/**
 * Turn two dominoes that fill a two-by-two block, one of which covers the cell (x, y), by a quarter.
 * Pairs that drift apart stay so, and so do pairs that would collide. Null when no such block is there.
 */
export function turnPair(a: Aztec, x: number, y: number): Aztec | null {
  const tiles = a.tiles.slice();
  return turnIn(tiles, 2 * a.order, x, y) ? { order: a.order, tiles } : null;
}

/** Many turns at random places, on one copy of the tiling. */
export function turnMany(a: Aztec, times: number, rng: Rng): Aztec {
  const s = 2 * a.order;
  const tiles = a.tiles.slice();
  for (let i = 0; i < times; i++) turnIn(tiles, s, Math.floor(rng() * s), Math.floor(rng() * s));
  return { order: a.order, tiles };
}

/** 2^(n(n+1)/2) tilings of the Aztec diamond of order n. */
export const aztecCount = (n: number): bigint => BigInt(2) ** BigInt((n * (n + 1)) / 2);

export const aztecRegion = (n: number): Region => ({ w: 2 * n, h: 2 * n, cells: Uint8Array.from({ length: 4 * n * n }, (_, k) => (inDiamond(n, k % (2 * n), Math.floor(k / (2 * n))) ? 1 : 0)) });

/** The share of dominoes outside the limiting ellipse that match their frozen corner. */
export function frozenShare(a: Aztec, across = 0.5): { outside: number; frozen: number } {
  const n = a.order;
  let outside = 0;
  let frozen = 0;
  a.tiles.forEach((code, k) => {
    const d = direction(code);
    if (!d) return;
    const x = ((k % (2 * n)) + (d <= SOUTH ? 1 : 0.5)) / n - 1;
    const y = (Math.floor(k / (2 * n)) + (d <= SOUTH ? 0.5 : 1)) / n - 1;
    if ((x * x) / across + (y * y) / (1 - across) <= 1) return;
    outside++;
    // Which corner of the diamond: compare with the touching points of the ellipse.
    const corner = Math.abs(y) / (1 - across) > Math.abs(x) / across ? (y < 0 ? NORTH : SOUTH) : x < 0 ? WEST : EAST;
    if (corner === d) frozen++;
  });
  return { outside, frozen };
}
