import { describe, it, expect } from 'vitest';
import {
  CORNERS,
  chairCells,
  chairCubes,
  chairSplit,
  exposedFaces,
  latticeResidue,
  periodicChairs,
  subdivideLevels,
  type Cell,
} from '@/lib/frontier-geometry/chair';

const key = (c: Cell) => c.join(',');

describe('the 3D chair', () => {
  it('has seven cubes and twenty-four exposed faces', () => {
    const cells = chairCells([1, 1, 1]);
    expect(cells).toHaveLength(7);
    expect(exposedFaces(cells)).toBe(24);
  });

  it.each(CORNERS.map((c) => [c.join('')]))('splits into eight half-size chairs (missing %s)', (id) => {
    const missing = id.split('').map(Number) as [0 | 1, 0 | 1, 0 | 1];
    const split = chairSplit(missing);
    expect(split).toHaveLength(8);
    const covered = new Map<string, number>();
    for (const piece of split)
      for (const [x, y, z] of chairCells(piece.missing)) {
        const k = key([piece.origin[0] + x, piece.origin[1] + y, piece.origin[2] + z]);
        covered.set(k, (covered.get(k) ?? 0) + 1);
      }
    const target = new Set<string>();
    for (const [x, y, z] of chairCells(missing))
      for (const [a, b, c] of CORNERS) target.add(key([2 * x + a, 2 * y + b, 2 * z + c]));
    expect(covered.size).toBe(56);
    for (const [k, n] of covered) {
      expect(n).toBe(1);
      expect(target.has(k)).toBe(true);
    }
    // the classic split keeps a same-orientation chair in the middle
    expect(split.some((p) => key(p.origin) === '1,1,1' && key(p.missing) === key(missing))).toBe(true);
  });

  it('subdivides into 8^n chairs that exactly fill the original', () => {
    const { chairs, parent } = subdivideLevels(3);
    expect(chairs).toHaveLength(512);
    expect(new Set(parent)).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    const seen = new Set<string>();
    for (const c of chairs)
      for (const cube of chairCubes(c)) {
        const k = key(cube.min.map((v) => Math.round(v * 8)) as Cell);
        expect(seen.has(k)).toBe(false);
        seen.add(k);
      }
    expect(seen.size).toBe(512 * 7);
  });

  it('also tiles space periodically by the lattice x + 2y + 4z ≡ 0 (mod 7)', () => {
    const residues = chairCells([1, 1, 1]).map(latticeResidue);
    expect(new Set(residues).size).toBe(7);
    const n = 6;
    const count = new Map<string, number>();
    for (const o of periodicChairs(n))
      for (const [x, y, z] of chairCells([1, 1, 1])) {
        const c: Cell = [o[0] + x, o[1] + y, o[2] + z];
        if (c.every((v) => v >= 0 && v < n)) count.set(key(c), (count.get(key(c)) ?? 0) + 1);
      }
    expect(count.size).toBe(n ** 3);
    for (const v of count.values()) expect(v).toBe(1);
  });
});
