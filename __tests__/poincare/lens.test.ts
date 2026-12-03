import { describe, expect, it } from 'vitest';
import { abelianise, enumerateCosets, formatAbelian } from '@/lib/poincare/groups';
import {
  canonicalQ,
  compareLens,
  gluedName,
  homeomorphismClass,
  homotopyClass,
  isSimpleCurve,
  lensPresentation,
  modInverse,
  smallestExoticPair,
  squarePoint,
  squareSegments,
  torusCurvePoints,
  cellDirection,
  cellImage,
  headingVector,
  roomOf,
  type Cell,
} from '@/lib/poincare/lens';

describe('gluing two solid tori', () => {
  it('names S³, S² × S¹ and the lens spaces', () => {
    expect(gluedName(1, 0)).toBe('S³');
    expect(gluedName(1, 7)).toBe('S³');
    expect(gluedName(0, 1)).toBe('S² × S¹');
    expect(gluedName(5, 2)).toBe('L(5, 2)');
    expect(gluedName(5, 3)).toBe('L(5, 2)'); // 3 ≡ −2 (mod 5)
    expect(gluedName(7, 4)).toBe('L(7, 2)'); // 4 ≡ 2⁻¹ (mod 7)
    expect(gluedName(2, 1)).toBe('L(2, 1)');
  });
  it('refuses curves that are not simple', () => {
    expect(isSimpleCurve(0, 0)).toBe(false);
    expect(isSimpleCurve(4, 2)).toBe(false);
    expect(isSimpleCurve(0, 2)).toBe(false);
    expect(gluedName(6, 4)).toBeNull();
    expect(gluedName(0, 0)).toBeNull();
    expect(canonicalQ(6, 4)).toBeNull();
  });
  it('has π₁ = ℤ/p, found both by abelianising and by coset enumeration', () => {
    for (let p = 1; p <= 12; p++) {
      const pres = lensPresentation(p);
      expect(enumerateCosets(pres).index).toBe(p);
      expect(formatAbelian(abelianise(pres))).toBe(p === 1 ? '0' : `ℤ/${p}`);
    }
    expect(formatAbelian(abelianise(lensPresentation(0)))).toBe('ℤ');
    expect(enumerateCosets(lensPresentation(0), [], 500).index).toBeNull();
  });
});

describe('modular arithmetic', () => {
  it('inverts units and refuses non-units', () => {
    expect(modInverse(2, 7)).toBe(4);
    expect(modInverse(3, 10)).toBe(7);
    expect(modInverse(-2, 7)).toBe(3);
    expect(modInverse(2, 6)).toBeNull();
    expect(modInverse(1, 0)).toBeNull();
    for (let p = 2; p < 40; p++) for (let a = 1; a < p; a++) {
      const inv = modInverse(a, p);
      if (inv !== null) expect((a * inv) % p).toBe(1);
    }
  });
});

describe('classifying lens spaces', () => {
  it('L(5, 1) and L(5, 2) are not even homotopy equivalent', () => {
    const c = compareLens(5, 1, 5, 2);
    expect(c.verdict).toBe('different');
    expect(c.reasons.join(' ')).toContain('1, 4');
  });
  it('L(7, 1) and L(7, 2) are homotopy equivalent (1 · 2 ≡ 3²) but not homeomorphic', () => {
    const c = compareLens(7, 1, 7, 2);
    expect(c.verdict).toBe('homotopy-equivalent');
    expect(c.witness).toEqual({ n: 3, sign: 1 });
    expect(homeomorphismClass(7, 1)).toEqual([1, 6]);
  });
  it('finds homeomorphisms through ±q and ±q⁻¹', () => {
    expect(compareLens(7, 2, 7, 4).verdict).toBe('homeomorphic'); // 2 · 4 = 8 ≡ 1
    expect(compareLens(7, 2, 7, 5).verdict).toBe('homeomorphic'); // 5 ≡ −2
    expect(compareLens(5, 2, 5, 3).verdict).toBe('homeomorphic');
    expect(compareLens(12, 5, 12, 7).verdict).toBe('homeomorphic');
  });
  it('tells different p apart and rejects invalid input', () => {
    expect(compareLens(5, 1, 7, 1).verdict).toBe('different');
    expect(compareLens(6, 2, 6, 1).verdict).toBe('invalid');
    expect(compareLens(1, 0, 1, 0).verdict).toBe('invalid');
  });
  it('L(7, 1), L(7, 2) is the smallest pair that is homotopy equivalent but not homeomorphic', () => {
    expect(smallestExoticPair()).toEqual({ p: 7, q: 1, q2: 2 });
  });
  it('homeomorphism classes sit inside homotopy classes', () => {
    for (let p = 2; p <= 30; p++)
      for (let q = 1; q < p; q++) {
        const h = homeomorphismClass(p, q);
        const e = homotopyClass(p, q);
        if (modInverse(q, p) === null) {
          expect(h).toEqual([]);
          continue;
        }
        for (const r of h) expect(e).toContain(r);
        for (const r of e) expect(compareLens(p, q, p, r).verdict).not.toBe('different');
      }
  });
  it('counts the known numbers of lens spaces up to homeomorphism', () => {
    // Classes {±q, ±q⁻¹} of units: p = 5 gives {1, 4}, {2, 3}; p = 7 gives {1, 6}, {2, 3, 4, 5};
    // p = 11 gives {1, 10}, {2, 5, 6, 9}, {3, 4, 7, 8}.
    const count = (p: number) => new Set(Array.from({ length: p - 1 }, (_, i) => canonicalQ(p, i + 1)).filter((x) => x !== null)).size;
    expect(count(5)).toBe(2);
    expect(count(7)).toBe(2);
    expect(count(11)).toBe(3);
    expect(homeomorphismClass(11, 2)).toEqual([2, 5, 6, 9]);
  });
});

describe('drawing the gluing curve', () => {
  it('cuts the (p, q) line into segments of slope q/p inside the square', () => {
    const segs = squareSegments(5, 2);
    expect(segs.length).toBe(6); // breaks at k/5 and k/2: 1/5, 2/5, 1/2, 3/5, 4/5
    let along = 0;
    let up = 0;
    for (const [x0, y0, x1, y1] of segs) {
      for (const v of [x0, y0, x1, y1]) {
        expect(v).toBeGreaterThanOrEqual(-1e-12);
        expect(v).toBeLessThanOrEqual(1 + 1e-12);
      }
      expect((y1 - y0) * 5).toBeCloseTo((x1 - x0) * 2, 12);
      along += x1 - x0;
      up += y1 - y0;
    }
    expect(along).toBeCloseTo(5, 12);
    expect(up).toBeCloseTo(2, 12);
    expect(squareSegments(0, 1)).toEqual([[0, 0, 0, 1]]);
    expect(squareSegments(0, 0)).toEqual([]);
    expect(squarePoint(5, 2, 0.5)).toEqual([0.5, 0]);
  });
  it('puts the 3D curve on the torus', () => {
    const pts = torusCurvePoints(3, 2, 2, 0.7, 120);
    expect(pts).toHaveLength(121);
    for (const [x, y, z] of pts) expect((Math.hypot(x, y) - 2) ** 2 + z * z).toBeCloseTo(0.49, 10);
    expect(torusCurvePoints(0, 0, 2, 0.7)).toEqual([]);
  });
});

describe('flat rooms', () => {
  it('a point and its copies come back to the same room point', () => {
    for (const g of ['torus', 'half-turn'] as const)
      for (const cell of [[0, 0, 0], [1, -2, 3], [-1, 0, -1], [2, 2, 2]] as Cell[]) {
        const p: [number, number, number] = [0.3, -0.7, 0.45];
        const r = roomOf(g, cellImage(g, cell, p));
        expect(r.cell).toEqual(cell);
        r.room.forEach((x, i) => expect(x).toBeCloseTo(p[i], 12));
      }
  });
  it('walking straight up through the ceiling of the half-turn room comes back turned round', () => {
    // Just above the ceiling of cell 0 is cell (0, 0, 1): the room point there is turned by a half turn.
    expect(roomOf('half-turn', [0.4, 0.2, 1.05]).room.map((x) => +x.toFixed(10))).toEqual([-0.4, -0.2, -0.95]);
    expect(roomOf('torus', [0.4, 0.2, 1.05]).room.map((x) => +x.toFixed(10))).toEqual([0.4, 0.2, -0.95]);
    expect(roomOf('torus', [1.05, 0, 0]).cell).toEqual([1, 0, 0]);
    expect(cellDirection('half-turn', 1, [1, 0, 0])).toEqual([-1, 0, 0]);
    expect(cellDirection('half-turn', -2, [1, 2, 3])).toEqual([1, 2, 3]);
  });
  it('the copies tile space: neighbouring cells differ by one face crossing', () => {
    // In the half-turn room, the copy of the side face x = 1 in layer 1 is at x = −1 of that cell.
    expect(cellImage('half-turn', [0, 0, 1], [1, 0, 0])).toEqual([-1, 0, 2]);
    expect(headingVector(0, 0)).toEqual([1, 0, 0]);
    headingVector(90, 90).forEach((x, i) => expect(x).toBeCloseTo([0, 0, 1][i], 12));
  });
});

describe('drawing part of the curve', () => {
  it('stops the segments a given fraction of the way round', () => {
    const half = squareSegments(5, 2, 0.5);
    expect(half.length).toBe(3);
    const last = half[half.length - 1];
    expect(last[2]).toBeCloseTo(squarePoint(5, 2, 0.5)[0] || 1, 12);
    expect(squareSegments(5, 2, 0)).toEqual([]);
    expect(squareSegments(5, 2, 7)).toEqual(squareSegments(5, 2));
  });
});

describe('the half-turn space', () => {
  it('has H₁ = ℤ ⊕ ℤ/2 ⊕ ℤ/2, unlike the 3-torus (ℤ³)', () => {
    // Side translations a, b commute; the screw motion c (half turn plus a step up) turns each of them round.
    const halfTurn = { generators: ['a', 'b', 'c'], relators: [[1, 2, -1, -2], [3, 1, -3, 1], [3, 2, -3, 2]] };
    const torus = { generators: ['a', 'b', 'c'], relators: [[1, 2, -1, -2], [3, 1, -3, -1], [3, 2, -3, -2]] };
    expect(formatAbelian(abelianise(halfTurn))).toBe('ℤ ⊕ ℤ/2 ⊕ ℤ/2');
    expect(formatAbelian(abelianise(torus))).toBe('ℤ³');
  });
});
