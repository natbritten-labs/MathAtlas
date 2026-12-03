import { describe, expect, it } from 'vitest';

import {
  METATILES,
  METATILE_OUTLINES,
  METATILE_TRIANGLE_AREA,
  halfCornerIndices,
  placePoints,
  rotateV,
  triangleKey,
  unitTriangles,
  type Metatile,
  type PlacedMetatile,
  type Rotation,
  type VPoint,
} from '@/lib/aperiodic/metatiles';
import {
  CORNER_SHIFT,
  GOLDEN_RATIO,
  INFLATION_EIGENVALUE,
  SUBSTITUTION,
  SUPERTILE_CORNERS,
  SUPERTILE_EDGE_LABELS,
  SUPERTILE_RULES,
  buildGeometry,
  countByType,
  generationAreas,
  inflationEigenvalue,
  limitingAreaRatios,
  limitingProportions,
  metatilePatch,
  reflectedHatRatio,
  substitute,
  substitutionMatrix,
  substituteGeometrically,
} from '@/lib/aperiodic/substitution';

/** The lattice triangles a placed piece (whole tile or owned half) covers. */
function pieceTriangles(child: {
  type: Metatile;
  half: string;
  rotation: Rotation;
  offset: VPoint;
}): number[] {
  const whole = placePoints(
    METATILE_OUTLINES[child.type],
    child.rotation,
    child.offset[0],
    child.offset[1],
  );
  const indices = halfCornerIndices(child.type, child.half as 'full' | 'upper' | 'lower');
  return unitTriangles(indices.map((i) => whole[i]));
}

/** Overlaps and enclosed gaps of a set of lattice triangles. */
function coverageReport(claims: number[][]) {
  const owner = new Map<number, number>();
  let overlaps = 0;
  claims.forEach((keys, i) => {
    for (const key of keys) {
      if (owner.has(key)) overlaps++;
      else owner.set(key, i);
    }
  });
  return { overlaps, area: owner.size, owner };
}

/**
 * Any triangle inside the bounding box that is neither covered nor reachable
 * from outside is a hole. Flood fill across shared triangle edges.
 */
function holeCount(owner: Map<number, number>, cells: [number, number, number][]): number {
  let minA = Infinity;
  let maxA = -Infinity;
  let minB = Infinity;
  let maxB = -Infinity;
  for (const [a, b] of cells) {
    if (a < minA) minA = a;
    if (a > maxA) maxA = a;
    if (b < minB) minB = b;
    if (b > maxB) maxB = b;
  }
  minA -= 2;
  maxA += 2;
  minB -= 2;
  maxB += 2;

  const seen = new Set<number>();
  const stack: [number, number, number][] = [[minA, minB, 0]];
  while (stack.length) {
    const [a, b, t] = stack.pop()!;
    if (a < minA || a > maxA || b < minB || b > maxB) continue;
    const key = triangleKey(a, b, t);
    if (seen.has(key) || owner.has(key)) continue;
    seen.add(key);
    if (t === 0) stack.push([a - 1, b, 1], [a, b - 1, 1], [a, b, 1]);
    else stack.push([a + 1, b, 0], [a, b + 1, 0], [a, b, 0]);
  }

  let holes = 0;
  for (let a = minA; a <= maxA; a++) {
    for (let b = minB; b <= maxB; b++) {
      for (let t = 0; t < 2; t++) {
        const key = triangleKey(a, b, t);
        if (!owner.has(key) && !seen.has(key)) holes++;
      }
    }
  }
  return holes;
}

function cellsOf(keys: Iterable<number>): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const key of keys) {
    const t = key % 2;
    const rest = (key - t) / 2;
    const b = (rest % 0x100000) - 0x80000;
    const a = (rest - (b + 0x80000)) / 0x100000 - 0x80000;
    out.push([a, b, t]);
  }
  return out;
}

/* ------------------------------------------------------------------ */

describe('the substitution rules as transcribed', () => {
  it('has one corner per metatile vertex in every supertile', () => {
    for (const type of METATILES) {
      expect(SUPERTILE_CORNERS[type]).toHaveLength(METATILE_OUTLINES[type].length);
      expect(SUPERTILE_EDGE_LABELS[type]).toHaveLength(METATILE_OUTLINES[type].length);
    }
  });

  it('lines the supertile edge labels up with the metatile edge labels', () => {
    // The alignment is unique — CORNER_SHIFT throws otherwise — and H is the
    // one tile whose corner list the paper starts somewhere else.
    expect(CORNER_SHIFT).toEqual({ H: 7, T: 0, P: 0, F: 0 });
  });

  it('places every marked supertile corner on a child corner', () => {
    for (const parent of METATILES) {
      const corners = new Set<string>();
      for (const child of SUPERTILE_RULES[parent]) {
        for (const p of placePoints(
          METATILE_OUTLINES[child.type],
          child.rotation,
          child.offset[0],
          child.offset[1],
        )) {
          corners.add(`${p[0]},${p[1]}`);
        }
      }
      for (const [a, b] of SUPERTILE_CORNERS[parent]) {
        expect(corners.has(`${a},${b}`)).toBe(true);
      }
    }
  });

  it('has children that exactly partition each supertile — no overlaps', () => {
    for (const parent of METATILES) {
      const claims = SUPERTILE_RULES[parent].map((c) => pieceTriangles(c));
      const { overlaps } = coverageReport(claims);
      expect(overlaps).toBe(0);
    }
  });

  it('has children that exactly partition each supertile — no gaps', () => {
    for (const parent of METATILES) {
      const claims = SUPERTILE_RULES[parent].map((c) => pieceTriangles(c));
      const { owner } = coverageReport(claims);
      expect(holeCount(owner, cellsOf(owner.keys()))).toBe(0);
    }
  });

  it('gives supertile areas equal to the sum of the pieces', () => {
    // In unit triangles. These are the level-1 areas.
    const expected: Record<Metatile, number> = { H: 177, T: 57, P: 128, F: 135 };
    for (const parent of METATILES) {
      const claims = SUPERTILE_RULES[parent].map((c) => pieceTriangles(c));
      const { area } = coverageReport(claims);
      expect(area).toBe(expected[parent]);

      const fromMatrix = METATILES.reduce(
        (sum, t) => sum + SUBSTITUTION[parent][t] * METATILE_TRIANGLE_AREA[t],
        0,
      );
      expect(fromMatrix).toBe(expected[parent]);
    }
  });

  it('is NOT a similarity: the supertiles are not phi^4 times the metatiles', () => {
    // Stated explicitly because it is the assumption everybody makes and it is
    // false. The paper's supertiles are combinatorially equivalent, not
    // similar, so a per-step area check against phi^4 must fail.
    const ratios: Record<Metatile, number> = { H: 177 / 33, T: 57 / 9, P: 128 / 16, F: 135 / 15 };
    expect(ratios.H).toBeCloseTo(5.363636, 5);
    expect(ratios.T).toBeCloseTo(6.333333, 5);
    expect(ratios.P).toBe(8);
    expect(ratios.F).toBe(9);
    for (const type of METATILES) {
      expect(Math.abs(ratios[type] - INFLATION_EIGENVALUE)).toBeGreaterThan(0.5);
    }
  });

  it('promotes every owned half back to a whole tile consistently', () => {
    // A P or F appears as two halves with the same whole-tile placement when a
    // supertile owns both (the central P of P' and F'), and otherwise as a
    // single half whose partner lives in a neighbouring supertile.
    for (const parent of METATILES) {
      for (const child of SUPERTILE_RULES[parent]) {
        if (child.half === 'full') expect(['H', 'T']).toContain(child.type);
        else expect(['P', 'F']).toContain(child.type);
      }
    }
  });
});

describe('the substitution matrix', () => {
  it('is what the geometric rules say it is', () => {
    expect(substitutionMatrix()).toEqual(SUBSTITUTION);
    expect(SUBSTITUTION).toEqual({
      H: { H: 3, T: 1, P: 1.5, F: 3 },
      T: { H: 1, T: 0, P: 1.5, F: 0 },
      P: { H: 2, T: 0, P: 2, F: 2 },
      F: { H: 2, T: 0, P: 1.5, F: 3 },
    });
  });

  it('has largest eigenvalue phi^4', () => {
    expect(inflationEigenvalue()).toBeCloseTo(GOLDEN_RATIO ** 4, 10);
    expect(inflationEigenvalue()).toBeCloseTo((7 + 3 * Math.sqrt(5)) / 2, 10);
    expect(inflationEigenvalue()).toBeCloseTo(6.854101966249685, 10);
  });

  it('has characteristic polynomial lambda(lambda-1)(lambda^2-7lambda+1)', () => {
    // det(M - x I) evaluated at a few points, from the matrix directly.
    const M = METATILES.map((r) => METATILES.map((c) => SUBSTITUTION[r][c]));
    const det4 = (m: number[][]): number => {
      let d = 0;
      for (let c = 0; c < 4; c++) {
        const minor = m.slice(1).map((row) => row.filter((_, j) => j !== c));
        d += (c % 2 ? -1 : 1) * m[0][c] * det3(minor);
      }
      return d;
    };
    const det3 = (m: number[][]): number =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

    for (const x of [-2, 0.5, 2, 3, 5]) {
      const shifted = M.map((row, i) => row.map((v, j) => (i === j ? v - x : v)));
      const expected = x * (x - 1) * (x * x - 7 * x + 1);
      expect(det4(shifted)).toBeCloseTo(expected, 8);
    }
    // the four exact roots
    for (const root of [0, 1, (7 + 3 * Math.sqrt(5)) / 2, (7 - 3 * Math.sqrt(5)) / 2]) {
      const shifted = M.map((row, i) => row.map((v, j) => (i === j ? v - root : v)));
      expect(Math.abs(det4(shifted))).toBeLessThan(1e-9);
    }
  });

  it('gives limiting tile proportions H : T : P : F', () => {
    const p = limitingProportions();
    const scaled = {
      H: p.H / p.H,
      T: p.T / p.H,
      P: p.P / p.H,
      F: p.F / p.H,
    };
    expect(scaled.T).toBeCloseTo(1 / GOLDEN_RATIO ** 4, 9);
    expect(scaled.P).toBeCloseTo(0.7082039324993694, 9);
    expect(scaled.F).toBeCloseTo(1.1458980337503153, 9);
    expect(scaled.H + scaled.T + scaled.P + scaled.F).toBeCloseTo(3, 9);
  });

  it('reproduces the published ratio of unreflected to reflected hats', () => {
    // Only H carries a reflected hat, and it carries three unreflected ones.
    // The limiting proportions turn that into phi^4 with nothing fitted.
    expect(reflectedHatRatio()).toBeCloseTo(GOLDEN_RATIO ** 4, 9);
  });

  it('has an area eigenvector the level-0 areas converge to', () => {
    // H : T : P : F = 1 : (sqrt5 - 1)/4 : sqrt5/3 : (sqrt5 + 1)/4, exactly.
    const limit = limitingAreaRatios();
    expect(limit.T).toBeCloseTo((Math.sqrt(5) - 1) / 4, 12);
    expect(limit.T).toBeCloseTo(1 / (2 * GOLDEN_RATIO), 12);
    expect(limit.P).toBeCloseTo(Math.sqrt(5) / 3, 12);
    expect(limit.F).toBeCloseTo((Math.sqrt(5) + 1) / 4, 12);
    expect(limit.F).toBeCloseTo(GOLDEN_RATIO / 2, 12);
    expect(limit.F / limit.T).toBeCloseTo(GOLDEN_RATIO ** 2, 12);

    // The measured level-0 outline areas are 33 : 9 : 16 : 15 and are NOT the
    // eigenvector; iterating the substitution on them converges to it. That
    // couples the geometry in metatiles.ts to the counts in SUPERTILE_RULES.
    const areas = generationAreas(40);
    expect(areas[0]).toEqual(METATILE_TRIANGLE_AREA);

    const distance = (a: (typeof areas)[number]) =>
      Math.hypot(a.T / a.H - limit.T, a.P / a.H - limit.P, a.F / a.H - limit.F);

    // Level 0 is a long way off — P is 16/33 = 0.485 against sqrt5/3 = 0.745.
    expect(areas[0].P / areas[0].H).toBeCloseTo(16 / 33, 12);
    expect(distance(areas[0])).toBeGreaterThan(0.25);

    // and every generation moves strictly closer
    for (let g = 1; g < 12; g++) {
      expect(distance(areas[g])).toBeLessThan(distance(areas[g - 1]));
    }

    const last = areas[areas.length - 1];
    expect(last.T / last.H).toBeCloseTo(limit.T, 9);
    expect(last.P / last.H).toBeCloseTo(limit.P, 9);
    expect(last.F / last.H).toBeCloseTo(limit.F, 9);

    // and each generation grows the total by phi^4 in the limit
    const a = areas[38];
    const b = areas[39];
    expect((b.H + b.T + b.P + b.F) / (a.H + a.T + a.P + a.F)).toBeCloseTo(INFLATION_EIGENVALUE, 9);
  });

  it('counts a population the same way the geometry does', () => {
    for (const seed of METATILES) {
      const start = { H: 0, T: 0, P: 0, F: 0, [seed]: 1 } as Record<Metatile, number>;
      const once = substitute(start);
      let owned = 0;
      for (const child of SUPERTILE_RULES[seed]) owned += child.half === 'full' ? 1 : 0.5;
      expect(Object.values(once).reduce((s, v) => s + v, 0)).toBeCloseTo(owned, 12);
    }
  });
});

describe('geometry that iterates', () => {
  const geometry = buildGeometry(5);

  it('reproduces the paper’s own level-0 offsets when rebuilt from scratch', () => {
    // buildGeometry never reads the offsets except to work out which children
    // touch. Recovering them exactly is the check that the derivation is sound.
    for (const parent of METATILES) {
      const rebuilt = geometry.transforms[0][parent];
      const stated = SUPERTILE_RULES[parent];
      expect(rebuilt).toHaveLength(stated.length);
      rebuilt.forEach((tile, i) => {
        expect(tile.type).toBe(stated[i].type);
        expect(tile.rotation).toBe(stated[i].rotation);
        expect(tile.a).toBe(stated[i].offset[0]);
        expect(tile.b).toBe(stated[i].offset[1]);
      });
    }
  });

  it('keeps every generation on the integer lattice', () => {
    for (const level of geometry.corners) {
      for (const type of METATILES) {
        for (const [a, b] of level[type]) {
          expect(Number.isInteger(a)).toBe(true);
          expect(Number.isInteger(b)).toBe(true);
        }
      }
    }
    for (const step of geometry.transforms) {
      for (const type of METATILES) {
        for (const tile of step[type]) {
          expect(Number.isInteger(tile.a)).toBe(true);
          expect(Number.isInteger(tile.b)).toBe(true);
          expect(tile.rotation).toBeGreaterThanOrEqual(0);
          expect(tile.rotation).toBeLessThan(6);
        }
      }
    }
  });

  it('gives level-1 corners that are exactly the paper’s marked points', () => {
    for (const type of METATILES) {
      const n = SUPERTILE_CORNERS[type].length;
      const shift = CORNER_SHIFT[type];
      const expected = Array.from(
        { length: n },
        (_, i) => SUPERTILE_CORNERS[type][(((i - shift) % n) + n) % n],
      );
      expect(geometry.corners[1][type]).toEqual(expected);
    }
  });

  it('changes the offsets from one generation to the next', () => {
    // If these were equal the shapes would be similar, and they are not.
    const level0 = geometry.transforms[0].H.map((t) => `${t.a},${t.b}`).join(' ');
    const level1 = geometry.transforms[1].H.map((t) => `${t.a},${t.b}`).join(' ');
    expect(level1).not.toBe(level0);
  });
});

describe('patches', () => {
  const generations = [1, 2, 3] as const;

  for (const seed of METATILES) {
    for (const g of generations) {
      it(`a generation-${g} patch from ${seed} has no overlapping tiles and no gaps`, () => {
        const tiles = metatilePatch(seed, g);
        const claims = tiles.map((t) =>
          unitTriangles(placePoints(METATILE_OUTLINES[t.type], t.rotation, t.a, t.b)),
        );
        const { overlaps, owner, area } = coverageReport(claims);
        expect(overlaps).toBe(0);
        expect(holeCount(owner, cellsOf(owner.keys()))).toBe(0);
        expect(area).toBe(
          tiles.reduce((sum, t) => sum + METATILE_TRIANGLE_AREA[t.type], 0),
        );
      });
    }
  }

  it('reproduces the paper’s forced clusters at generation 1', () => {
    // fig:T1PF has 1 T, 3 H, 3 P and 6 F; fig:HPP's supertile part is 1 H and
    // 3 P; fig:HFP is 2 H, 3 P, 4 F; fig:HFF is 2 H, 2 P, 6 F.
    expect(countByType(metatilePatch('H', 1))).toEqual({ H: 3, T: 1, P: 3, F: 6 });
    expect(countByType(metatilePatch('T', 1))).toEqual({ H: 1, T: 0, P: 3, F: 0 });
    expect(countByType(metatilePatch('P', 1))).toEqual({ H: 2, T: 0, P: 3, F: 4 });
    expect(countByType(metatilePatch('F', 1))).toEqual({ H: 2, T: 0, P: 2, F: 6 });
  });

  it('grows by phi^4 per generation', () => {
    const sizes = [3, 4, 5].map((g) => metatilePatch('H', g).length);
    expect(sizes[1] / sizes[0]).toBeGreaterThan(6.5);
    expect(sizes[1] / sizes[0]).toBeLessThan(7.5);
    expect(sizes[2] / sizes[1]).toBeGreaterThan(6.5);
    expect(sizes[2] / sizes[1]).toBeLessThan(7.2);
    // and closer to phi^4 at the later step, since the boundary matters less
    expect(Math.abs(sizes[2] / sizes[1] - INFLATION_EIGENVALUE)).toBeLessThan(
      Math.abs(sizes[1] / sizes[0] - INFLATION_EIGENVALUE),
    );
  });

  it('can be stepped one generation at a time', () => {
    const geometry = buildGeometry(3);
    let tiles: PlacedMetatile[] = [{ type: 'H', rotation: 0, a: 0, b: 0 }];
    for (let level = 3; level >= 1; level--) {
      tiles = substituteGeometrically(tiles, level, geometry);
    }
    expect(tiles).toHaveLength(metatilePatch('H', 3).length);
  });

  it('rotating the seed rotates the patch', () => {
    const base = metatilePatch('H', 2);
    const geometry = buildGeometry(2);
    let turned: PlacedMetatile[] = [{ type: 'H', rotation: 2, a: 0, b: 0 }];
    for (let level = 2; level >= 1; level--) {
      turned = substituteGeometrically(turned, level, geometry);
    }
    const key = (t: PlacedMetatile) => `${t.type}${t.rotation},${t.a},${t.b}`;
    const expected = new Set(
      base.map((t) => {
        const [a, b] = rotateV(2, [t.a, t.b]);
        return key({ type: t.type, rotation: ((t.rotation + 2) % 6) as Rotation, a, b });
      }),
    );
    expect(new Set(turned.map(key))).toEqual(expected);
  });
});
