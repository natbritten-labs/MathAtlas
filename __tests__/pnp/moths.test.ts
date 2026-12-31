import { describe, expect, it } from 'vitest';
import { arrangements, check, facing, fits, makePuzzle, Search, seams, SPECIES, type Laid, type Puzzle, type Tile } from '@/lib/pnp/moths';

/** A checker written another way: put every edge into a grid of cells twice as fine, and look at what lies on each side of each join */
function solvedByPicture({ n, tiles }: Puzzle, board: readonly (Laid | null)[]): number {
  const lines = new Map<string, number[]>();
  board.forEach((laid, cell) => {
    if (!laid) return;
    let [t, r, b, l] = tiles[laid.tile];
    for (let k = 0; k < laid.turn; k++) [t, r, b, l] = [l, t, r, b];
    const [x, y] = [2 * (cell % n) + 1, 2 * Math.floor(cell / n) + 1];
    for (const [px, py, edge] of [[x, y - 1, t], [x + 1, y, r], [x, y + 1, b], [x - 1, y, l]]) lines.set(`${px},${py}`, [...(lines.get(`${px},${py}`) ?? []), edge]);
  });
  return [...lines.values()].filter((e) => e.length === 2 && Math.abs(e[0]) === Math.abs(e[1]) && e[0] + e[1] === 0 && e[0] !== e[1]).length;
}

/** Every way to lay the tiles, with no cleverness */
function bruteForce(puzzle: Puzzle): { ways: bigint; solutions: number } {
  const count = puzzle.tiles.length;
  const board: Laid[] = [];
  const used = new Set<number>();
  let ways = BigInt(0), solutions = 0;
  const go = () => {
    if (board.length === count) {
      ways++;
      if (solvedByPicture(puzzle, board) === 2 * puzzle.n * (puzzle.n - 1)) solutions++;
      return;
    }
    for (let tile = 0; tile < count; tile++) {
      if (used.has(tile)) continue;
      used.add(tile);
      for (let turn = 0; turn < 4; turn++) { board.push({ tile, turn }); go(); board.pop(); }
      used.delete(tile);
    }
  };
  go();
  return { ways, solutions };
}

function countBySearch(puzzle: Puzzle): number {
  const search = new Search(puzzle);
  let solutions = 0;
  for (;;) {
    search.run(Infinity);
    if (!search.solved) return solutions;
    solutions++;
    expect(solvedByPicture(puzzle, search.board())).toBe(seams(puzzle.n).length);
    search.resume();
  }
}

describe('the moth puzzle', () => {
  it('has 2n(n − 1) seams, each between two neighbours', () => {
    for (let n = 2; n <= 10; n++) {
      const all = seams(n);
      expect(all).toHaveLength(2 * n * (n - 1));
      expect(new Set(all.map(({ a, b }) => `${a}-${b}`)).size).toBe(all.length);
      for (const { a, b } of all) expect(Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n))).toBe(1);
    }
    expect(seams(8)).toHaveLength(112);
  });

  it('joins only the two halves of one species', () => {
    expect(fits(3, -3)).toBe(true);
    expect([fits(3, 3), fits(3, -2), fits(0, 0), fits(0, 1)]).toEqual([false, false, false, false]);
  });

  it('turns clockwise', () => {
    const tile: Tile = [1, 2, 3, 4];
    expect([0, 1, 2, 3].map((side) => facing(tile, 1, side))).toEqual([4, 1, 2, 3]);
    expect([0, 1, 2, 3].map((side) => facing(tile, 4, side))).toEqual([1, 2, 3, 4]);
  });

  it('makes puzzles that can be solved, with exactly enough plain edges for the outside', () => {
    for (const n of [2, 3, 4, 6, 8, 10]) for (let seed = 1; seed <= 60; seed++) {
      const p = makePuzzle(n, seed);
      expect(check(p, p.made).every(Boolean)).toBe(true);
      expect(solvedByPicture(p, p.made)).toBe(2 * n * (n - 1));
      expect(p.made.map((l) => l.tile).sort((a, b) => a - b)).toEqual(p.tiles.map((_, i) => i));
      expect(p.start.map((l) => l.tile).sort((a, b) => a - b)).toEqual(p.tiles.map((_, i) => i));
      const edges = p.tiles.flat();
      expect(edges.filter((e) => e === 0)).toHaveLength(4 * n);
      for (let s = 1; s <= SPECIES; s++) expect(edges.filter((e) => e === s).length).toBe(edges.filter((e) => e === -s).length);
    }
  });

  it('checks as a separately written checker does', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = makePuzzle(2 + (seed % 5), seed);
      expect(check(p, p.start).filter(Boolean)).toHaveLength(solvedByPicture(p, p.start));
      const holes = p.start.map((l, i) => (i % 3 ? l : null));
      expect(check(p, holes).filter(Boolean)).toHaveLength(solvedByPicture(p, holes));
      // A solved board with one tile turned
      const near = p.made.map((l, i) => (i ? l : { ...l, turn: (l.turn + 1) % 4 }));
      expect(check(p, near).filter(Boolean)).toHaveLength(solvedByPicture(p, near));
    }
  });

  it('finds every solution of a tiny board, and only those', () => {
    let several = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const p = makePuzzle(2, seed);
      const { ways, solutions } = bruteForce(p);
      expect(ways).toBe(arrangements(2));
      expect(solutions).toBeGreaterThanOrEqual(4); // the whole board can be turned
      expect(countBySearch(p)).toBe(solutions);
      if (solutions > 4) several++;
    }
    // Tiles that are all alike can also change places
    const alike: Puzzle = { ...makePuzzle(2, 1), tiles: Array.from({ length: 4 }, () => [0, 1, -1, 0] as const) };
    expect(countBySearch(alike)).toBe(bruteForce(alike).solutions);
    expect(several).toBeLessThan(12);
  });

  it('knows when there is no solution', () => {
    const p = makePuzzle(2, 1);
    const spoilt: Puzzle = { ...p, tiles: p.tiles.map((t, i) => (i ? t : (t.map((e) => (e ? 9 : 0)) as unknown as Tile))) };
    const search = new Search(spoilt);
    search.run(Infinity);
    expect([search.over, search.solved]).toEqual([true, false]);
    expect(bruteForce(spoilt).solutions).toBe(0);
  });

  it('gives answers that pass, and the same count however often it is interrupted', () => {
    for (const n of [3, 4, 5, 6]) for (let seed = 1; seed <= 12; seed++) {
      const p = makePuzzle(n, seed);
      const whole = new Search(p), parts = new Search(p);
      whole.run(Infinity);
      for (let i = 0; !parts.solved; i++) {
        const before = parts.tries;
        parts.run(before + 1 + (i % 7));
        expect(parts.tries - before).toBeLessThanOrEqual(1 + (i % 7));
      }
      expect(solvedByPicture(p, whole.board())).toBe(2 * n * (n - 1));
      expect(parts.tries).toBe(whole.tries);
      expect(parts.board()).toEqual(whole.board());
    }
  });

  it('counts the ways to lay the tiles', () => {
    expect(arrangements(1)).toBe(BigInt(4));
    expect(arrangements(3)).toBe(BigInt(362880) * BigInt(262144));
    expect(arrangements(4)).toBe(BigInt(20922789888000) * BigInt(4294967296));
    // "About 90 thousand billion billion"
    expect(Number(arrangements(4) / BigInt(1e18))).toBeCloseTo(89862.7, -1);
  });

  it('takes as many tries as the room says', () => {
    const median = (n: number, seeds: number) => {
      const counts = Array.from({ length: seeds }, (_, i) => { const s = new Search(makePuzzle(n, i + 1)); s.run(Infinity); return s.tries; });
      return counts.sort((a, b) => a - b)[seeds >> 1];
    };
    expect(median(3, 501) / 80).toBeCloseTo(1, 0.8);
    expect(median(4, 501) / 300).toBeCloseTo(1, 0.8);
    expect(median(6, 501) / 3800).toBeCloseTo(1, 0.6);
    const eight = median(8, 61);
    expect(eight).toBeGreaterThan(9e4);
    expect(eight).toBeLessThan(3.6e5);
  }, 60000);
});
