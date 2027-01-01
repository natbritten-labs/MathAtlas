import { describe, expect, it } from 'vitest';
import { census, EMPTY, FIRST, leaving, missFamily, nearest, pack, placeOf, rankOf, searchPairs, SECOND, type Power } from '@/lib/fermat/blocks';
import { exactDiff, scanPowers } from '@/lib/fermat/triples';

const SUN = [0.5, -0.62, 0.6] as const;
const key = ({ x, y, z }: { x: number; y: number; z: number }) => `${x},${y},${z}`;

describe('the nearest cube', () => {
  it.each([[6, 8, 9, -1], [9, 10, 12, 1], [71, 138, 144, -1], [135, 138, 172, -1]])('%i and %i go with %i, off by %i', (a, b, c, diff) => {
    expect(nearest(a, b, 3)).toEqual({ c, diff: BigInt(diff) });
  });

  it('agrees with trying every size', () => {
    for (const p of [2, 3] as Power[]) for (let a = 1; a <= 14; a++) for (let b = 1; b <= 14; b++) {
      const sizes = Array.from({ length: 30 }, (_, i) => Math.abs(a ** p + b ** p - (i + 1) ** p));
      expect(Math.abs(Number(nearest(a, b, p).diff))).toBe(Math.min(...sizes));
    }
  });
});

describe('packing', () => {
  it('puts every block in one place, counted block by block', () => {
    for (const p of [2, 3] as Power[]) for (let a = 1; a <= 13; a++) for (let b = 1; b <= 13; b++) {
      const k = pack(a, b, p, SUN);
      const [none, first, second] = census(k.cells);
      // Counted by building the two cubes, and not by a formula
      let [blocksA, blocksB] = [0, 0];
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) for (let l = 0; l < (p === 3 ? a : 1); l++) blocksA++;
      for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) for (let l = 0; l < (p === 3 ? b : 1); l++) blocksB++;
      expect([first + k.spare[0], second + k.spare[1], none]).toEqual([blocksA, blocksB, k.missing]);
      expect(k.missing === 0 || k.spare[0] + k.spare[1] === 0).toBe(true);
      expect(BigInt(k.spare[0] + k.spare[1] - k.missing)).toBe(nearest(a, b, p).diff);
    }
  });

  it('leaves the corner empty for 6 and 8, and one block over for 9 and 10', () => {
    const short = pack(6, 8, 3, SUN);
    expect(census(short.cells)).toEqual([1, 216, 512]);
    expect(placeOf(short.cells.indexOf(EMPTY), 9, 9)).toEqual({ x: 8, y: 8, z: 8 });
    const over = pack(9, 10, 3, SUN);
    expect(census(over.cells)).toEqual([0, 729, 999]);
    expect(over.spare).toEqual([0, 1]);
  });

  it('holds all five million blocks of 135 and 138', () => {
    const k = pack(135, 138, 3, SUN);
    expect(census(k.cells)).toEqual([1, 135 ** 3, 138 ** 3]);
    expect(k.cells.length).toBe(5_088_448);
  });

  it('makes 9 and 16 tiles into a square within a border', () => {
    const { cells } = pack(3, 4, 2, SUN);
    expect(Array.from(cells).join('')).toBe('2222221112211122111222222');
  });

  it('gives each place a different block of the cube it came from', () => {
    for (const [a, b, p] of [[6, 8, 3], [9, 10, 3], [3, 4, 2], [5, 5, 3]] as [number, number, Power][]) {
      const k = pack(a, b, p, SUN);
      for (const [kind, n, spare] of [[FIRST, a, k.spare[0]], [SECOND, b, k.spare[1]]]) {
        const from = new Set<string>();
        k.cells.forEach((v, i) => { if (v === kind) from.add(key(leaving(rankOf(k.cells, i), n, p))); });
        for (let s = 0; s < spare; s++) from.add(key(leaving(n ** p - 1 - s, n, p)));
        expect(from.size).toBe(n ** p);
      }
    }
  });
});

describe('the search', () => {
  it('matches a slow search that tries every z in BigInt', () => {
    for (const p of [2, 3] as Power[]) {
      const N = 40;
      let [hits, best, count] = [0, Infinity, 0];
      for (let y = 1; y <= N; y++) for (let x = 1; x <= y; x++) for (let z = y + 1; z <= 2 * N; z++) {
        const d = Math.abs(Number(exactDiff(x, y, z, p)));
        if (d === 0) hits++;
        else if (d < best) [best, count] = [d, 1];
        else if (d === best) count++;
      }
      const s = searchPairs(N, p);
      expect([s.pairs, s.hitCount, s.closest, s.missCount]).toEqual([(N * (N + 1)) / 2, hits, best, count]);
    }
  });

  it('finds the misses by one up to 150, and no exact cube', () => {
    const s = searchPairs(150, 3);
    expect(s.hitCount).toBe(0);
    expect(s.misses.map((m) => [m.x, m.y, m.z, m.diff])).toEqual([[6, 8, 9, -1], [9, 10, 12, 1], [64, 94, 103, 1], [71, 138, 144, -1], [135, 138, 172, -1], [73, 144, 150, 1]]);
  });

  it('agrees with the scan of the lesson', () => {
    const scan = scanPowers(2, 120);
    const mine = searchPairs(120, 2, 1000);
    expect(mine.pairs).toBe(scan.pairs);
    expect(new Set(mine.hits.map(key))).toEqual(new Set(scan.hits.map(key)));
    const cubes = scanPowers(3, 150, 40);
    expect(cubes.hits).toEqual([]);
    // The lesson ranks by how close the root is, and its best pairs include ours that miss by one
    const near = new Set(cubes.misses.filter((m) => m.diff === BigInt(1) || m.diff === BigInt(-1)).map(key));
    for (const k of near) expect(new Set(searchPairs(150, 3).misses.map(key))).toContain(k);
    expect(near.size).toBeGreaterThan(3);
    for (const m of searchPairs(150, 3).misses) expect(exactDiff(m.x, m.y, m.z, 3)).toBe(BigInt(m.diff));
  });
});

describe('near misses without end', () => {
  it('is an identity between polynomials', () => {
    const times = (f: number[], g: number[]) => f.reduce((out, u, i) => { g.forEach((v, j) => { out[i + j] = (out[i + j] ?? 0) + u * v; }); return out; }, [] as number[]);
    const cubed = (f: number[]) => times(f, times(f, f));
    // Coefficients of t⁰, t¹, … in 9t⁴, 3t − 9t⁴ and 1 − 9t³
    const sum = [cubed([0, 0, 0, 0, 9]), cubed([0, 3, 0, 0, -9]), cubed([1, 0, 0, -9])];
    expect(Array.from({ length: 13 }, (_, i) => sum.reduce((s, f) => s + (f[i] ?? 0), 0))).toEqual([1, ...Array(12).fill(0)]);
  });

  it('starts with 6, 8, 9 and with 9, 10, 12, and holds for 400 terms', () => {
    expect(missFamily(BigInt(1))).toEqual({ x: BigInt(8), y: BigInt(6), z: BigInt(9), diff: -1 });
    expect(missFamily(BigInt(-1))).toEqual({ x: BigInt(10), y: BigInt(9), z: BigInt(12), diff: 1 });
    for (let t = -200; t <= 200; t++) {
      if (t === 0) continue;
      const { x, y, z, diff } = missFamily(BigInt(t));
      const three = BigInt(3);
      expect(x > 0 && y > 0 && z > x && z > y).toBe(true);
      expect(x ** three + y ** three - z ** three).toBe(BigInt(diff));
    }
  });
});
