import { describe, it, expect } from 'vitest';

import { SQRT3, area, edgeLengths, hatOutline, isSimplePolygon } from '@/lib/aperiodic/hat';
import {
  HEX_MIDPOINTS,
  HEX_VERTICES,
  POLYKITE_CENSUS,
  canonicalPolykite,
  congruent,
  counterclockwise,
  describePolykite,
  enumeratePolykites,
  kiteNeighbours,
  directionIndex,
  directlyCongruent,
  hatGridOutline,
  hatKites,
  hexCentres,
  kiteCentroid4,
  kiteCorners,
  kiteCount,
  kiteFromCartesian,
  kiteGridArea,
  kiteKey,
  kitePolygon,
  kiteToCartesian,
  kitesAround,
  latticeShoelace,
  matchesHat,
  mirrorPolygon,
  polykiteOutline,
  shapeSignature,
  squaredLength4,
  type KPoint,
  type Kite,
} from '@/lib/aperiodic/kitegrid';

describe('grid coordinates', () => {
  it('round-trips through Cartesian', () => {
    for (const p of [[0, 0], [3, 1], [-9, 1], [6, -2]] as KPoint[]) {
      expect(kiteFromCartesian(kiteToCartesian(p))).toEqual(p);
    }
  });

  it('rejects a point that is not on the grid', () => {
    expect(() => kiteFromCartesian({ x: 0.3, y: 0 })).toThrow();
  });

  it('places the hat outline on integer coordinates', () => {
    // hat.ts states the outline in Cartesian; if a single vertex were off the
    // grid this conversion would throw rather than round.
    const grid = hatGridOutline();
    expect(grid).toHaveLength(13);
    for (const [m, n] of grid) {
      expect(Number.isInteger(m)).toBe(true);
      expect(Number.isInteger(n)).toBe(true);
    }
  });
});

describe('the kite', () => {
  const kite: Kite = { centre: [0, 0], index: 0 };

  it('has the hexagon centre, a midpoint, a vertex and the next midpoint', () => {
    expect(kiteCorners(kite)).toEqual([[0, 0], [3, 1], [2, 2], [0, 2]]);
  });

  it('has area exactly one kite, which is sqrt(3)', () => {
    const corners = kiteCorners(kite);
    // Eight shoelace units per kite is the scale this file works in.
    expect(Math.abs(latticeShoelace(corners))).toBe(8);
    expect(kiteCount(corners)).toBe(1);
    expect(kiteGridArea(corners)).toBeCloseTo(SQRT3, 12);
    expect(area(kitePolygon(kite))).toBeCloseTo(SQRT3, 12);
  });

  it('is wound counterclockwise', () => {
    expect(latticeShoelace(kiteCorners(kite))).toBeGreaterThan(0);
  });

  it('has two edges of length 1 and two of length sqrt(3)', () => {
    const lengths = edgeLengths(kitePolygon(kite));
    expect(lengths.filter((l) => Math.abs(l - 1) < 1e-9)).toHaveLength(2);
    expect(lengths.filter((l) => Math.abs(l - SQRT3) < 1e-9)).toHaveLength(2);
  });

  it('has its centroid strictly inside', () => {
    const [x, y] = kiteCentroid4(kite);
    // Quartered coordinates: the centroid of (0,0),(3,1),(2,2),(0,2).
    expect([x, y]).toEqual([5, 5]);
  });

  it('has midpoints at sqrt(3) and vertices at 2 from the centre', () => {
    for (const mid of HEX_MIDPOINTS) {
      const p = kiteToCartesian(mid);
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(SQRT3, 12);
    }
    for (const vertex of HEX_VERTICES) {
      const p = kiteToCartesian(vertex);
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(2, 12);
    }
  });
});

describe('the grid', () => {
  it('grows by the hexagonal numbers', () => {
    // 1, 7, 19, 37: the centred hexagonal numbers, so the patch really is a
    // hexagon of hexagons and not a rhombus.
    expect(hexCentres(0)).toHaveLength(1);
    expect(hexCentres(1)).toHaveLength(7);
    expect(hexCentres(2)).toHaveLength(19);
    expect(hexCentres(3)).toHaveLength(37);
  });

  it('gives six kites per hexagon, all distinct', () => {
    const kites = kitesAround(2);
    expect(kites).toHaveLength(19 * 6);
    expect(new Set(kites.map(kiteKey)).size).toBe(kites.length);
  });

  it('tiles each hexagon exactly: six kites, one boundary, six sides', () => {
    const hexagon = describePolykite(
      Array.from({ length: 6 }, (_, index) => ({ centre: [0, 0] as KPoint, index })),
    );
    expect(hexagon.connected).toBe(true);
    expect(hexagon.holes).toBe(0);
    expect(hexagon.sides).toBe(6);
    expect(hexagon.area).toBe(6);
    // Regular hexagon of edge 2: area 6*sqrt(3).
    expect(kiteGridArea(hexagon.outline!)).toBeCloseTo(6 * SQRT3, 10);
  });

  it('covers a patch with no overlaps and no gaps', () => {
    // Two hexagons' worth of kites bounded by one loop: no kite claimed twice
    // (that would leave an interior segment uncancelled) and none missing.
    const kites = kitesAround(1);
    const shape = describePolykite(kites);
    expect(shape.connected).toBe(true);
    expect(shape.holes).toBe(0);
    expect(shape.area).toBe(kites.length);
  });
});

describe('the hat, from the grid', () => {
  const kites = hatKites();

  it('is exactly eight kites', () => {
    expect(kites).toHaveLength(8);
  });

  it('is listed clockwise in hat.ts and traced counterclockwise here', () => {
    // Stated rather than smoothed over, because the next test depends on it and
    // because a silent reversal is exactly the kind of thing that makes a
    // congruence test call a shape its own mirror image.
    expect(latticeShoelace(hatGridOutline())).toBeLessThan(0);
    expect(latticeShoelace(polykiteOutline(kites)[0])).toBeGreaterThan(0);
  });

  it('traces back to hat.ts vertex for vertex', () => {
    // The round trip that makes the two files independent statements of one
    // tile: hat.ts's outline picks the kites, and the kites' boundary has to
    // give the outline back.
    const loops = polykiteOutline(kites);
    expect(loops).toHaveLength(1);
    const traced = loops[0];
    const expected = counterclockwise(hatGridOutline());
    expect(traced).toHaveLength(13);

    const start = traced.findIndex((p) => p[0] === expected[0][0] && p[1] === expected[0][1]);
    expect(start).toBeGreaterThanOrEqual(0);
    const rotated = [...traced.slice(start), ...traced.slice(0, start)];
    expect(rotated).toEqual(expected);
  });

  it('has one boundary loop, thirteen sides and no holes', () => {
    const shape = describePolykite(kites);
    expect(shape.connected).toBe(true);
    expect(shape.holes).toBe(0);
    expect(shape.sides).toBe(13);
    expect(shape.area).toBe(8);
  });

  it('has the area hat.ts states, arrived at from the kites', () => {
    expect(kiteCount(hatGridOutline())).toBe(8);
    expect(kiteGridArea(hatGridOutline())).toBeCloseTo(8 * SQRT3, 10);
    expect(area(hatOutline())).toBeCloseTo(8 * SQRT3, 10);
  });

  it('is a simple polygon', () => {
    expect(isSimplePolygon(hatOutline())).toBe(true);
  });

  it('recognises itself', () => {
    const verdict = matchesHat(kites);
    expect(verdict.isHat).toBe(true);
    expect(verdict.reflected).toBe(false);
  });
});

describe('congruence', () => {
  const hat = hatGridOutline();

  it('sees every edge running at a multiple of 30 degrees', () => {
    for (const edge of shapeSignature(hat)) {
      expect(edge.direction).toBeGreaterThanOrEqual(0);
      expect(edge.direction).toBeLessThan(12);
    }
  });

  it('measures the three edge lengths as 1, sqrt(3) and 2', () => {
    // Squared lengths times four: 4, 12 and 16.
    const lengths = shapeSignature(hat).map((edge) => edge.length);
    expect(lengths.filter((l) => l === 4)).toHaveLength(6);
    expect(lengths.filter((l) => l === 12)).toHaveLength(6);
    expect(lengths.filter((l) => l === 16)).toHaveLength(1);
  });

  it('holds under translation', () => {
    const moved = hat.map(([m, n]) => [m + 12, n + 4] as KPoint);
    expect(directlyCongruent(hat, moved)).toBe(true);
  });

  it('finds the hat chiral: it is not congruent to its mirror by rotation alone', () => {
    // This is why a hat tiling needs reflected copies at all. If the hat were
    // achiral the mirror would be a rotation and the reflections in the tiling
    // would be an artefact of how it was drawn.
    expect(directlyCongruent(hat, mirrorPolygon(hat))).toBe(false);
    expect(congruent(hat, mirrorPolygon(hat))).toBe(true);
  });

  it('recognises a reflected hat as a hat, and says so', () => {
    const mirrored = mirrorPolygon(hat);
    const mirroredKites = kitesAround(2).filter((kite) => {
      const [x, y] = kiteCentroid4(kite);
      let inside = false;
      const n = mirrored.length;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = mirrored[i][0] * 4;
        const ay = mirrored[i][1] * 4;
        const bx = mirrored[j][0] * 4;
        const by = mirrored[j][1] * 4;
        if (ay > y !== by > y) {
          const den = by - ay;
          const num = (bx - ax) * (y - ay);
          if (den > 0 ? (x - ax) * den < num : (x - ax) * den > num) inside = !inside;
        }
      }
      return inside;
    });
    expect(mirroredKites).toHaveLength(8);
    const verdict = matchesHat(mirroredKites);
    expect(verdict.isHat).toBe(true);
    expect(verdict.reflected).toBe(true);
  });

  it('rejects a different octakite', () => {
    // Eight kites in a row is not the hat, and the test has to say so or the
    // builder demo would congratulate the reader for anything.
    const strip: Kite[] = [
      { centre: [0, 0], index: 0 },
      { centre: [0, 0], index: 1 },
      { centre: [0, 0], index: 2 },
      { centre: [0, 0], index: 3 },
      { centre: [0, 0], index: 4 },
      { centre: [0, 0], index: 5 },
      { centre: [6, 2], index: 2 },
      { centre: [6, 2], index: 3 },
    ];
    expect(matchesHat(strip).isHat).toBe(false);
  });

  it('rejects a selection that is not one piece', () => {
    const split: Kite[] = [
      { centre: [0, 0], index: 0 },
      { centre: [12, 4], index: 0 },
    ];
    const shape = describePolykite(split);
    expect(shape.connected).toBe(false);
    expect(shape.outline).toBeNull();
    expect(matchesHat(split).isHat).toBe(false);
  });

  it('finds a hole when the selection encloses one', () => {
    // A hexagon's six kites minus one leaves no hole; a ring of six hexagons
    // around an empty one does.
    const ring = hexCentres(1)
      .filter(([m, n]) => m !== 0 || n !== 0)
      .flatMap((centre) => Array.from({ length: 6 }, (_, index) => ({ centre, index })));
    const shape = describePolykite(ring);
    expect(shape.holes).toBe(1);
    expect(shape.outline).toBeNull();
    expect(shape.area).toBe(36);
  });

  it('names congruent copies the same and different shapes differently', () => {
    const hatName = canonicalPolykite(hatKites());
    const moved = hatKites().map((kite) => ({
      centre: [kite.centre[0] + 12, kite.centre[1] + 4] as KPoint,
      index: kite.index,
    }));
    expect(canonicalPolykite(moved)).toBe(hatName);
    const hexagon = Array.from({ length: 6 }, (_, index) => ({
      centre: [0, 0] as KPoint,
      index,
    }));
    expect(canonicalPolykite(hexagon)).not.toBe(hatName);
    expect(canonicalPolykite([{ centre: [0, 0], index: 0 }, { centre: [30, 10], index: 0 }])).toBeNull();
  });

  it('measures squared lengths as integers', () => {
    expect(squaredLength4([2, 0])).toBe(4);
    expect(squaredLength4([3, 1])).toBe(12);
    expect(squaredLength4([4, 0])).toBe(16);
  });

  it('throws on a direction that is not a multiple of 30 degrees', () => {
    expect(() => directionIndex([1, 5])).toThrow();
  });
});

describe('neighbours', () => {
  it('gives four kites, each sharing a whole edge', () => {
    for (const kite of kitesAround(1)) {
      const neighbours = kiteNeighbours(kite);
      expect(neighbours).toHaveLength(4);
      expect(new Set(neighbours.map(kiteKey)).size).toBe(4);
      const mine = kiteCorners(kite);
      for (const neighbour of neighbours) {
        // A shared edge is two shared corners. One would be a touch at a point
        // and would make the connectivity in the builder demo a lie.
        const shared = kiteCorners(neighbour).filter((p) =>
          mine.some((q) => p[0] === q[0] && p[1] === q[1]),
        );
        expect(shared).toHaveLength(2);
      }
    }
  });

  it('is symmetric', () => {
    for (const kite of kitesAround(1)) {
      for (const neighbour of kiteNeighbours(kite)) {
        expect(kiteNeighbours(neighbour).map(kiteKey)).toContain(kiteKey(kite));
      }
    }
  });

  it('keeps the hat in one piece', () => {
    const kites = hatKites();
    const keys = new Set(kites.map(kiteKey));
    const reached = new Set([kiteKey(kites[0])]);
    const queue = [kites[0]];
    while (queue.length) {
      for (const neighbour of kiteNeighbours(queue.pop()!)) {
        const key = kiteKey(neighbour);
        if (keys.has(key) && !reached.has(key)) {
          reached.add(key);
          queue.push(neighbour);
        }
      }
    }
    expect(reached.size).toBe(8);
  });
});

describe('how many shapes there were to find', () => {
  it('counts the polykites up to eight kites', () => {
    // The number that makes the search a search: 871 shapes of eight kites, one
    // of which tiles the plane and never repeats. Recomputed here so the
    // constant the pages quote cannot drift from the enumeration.
    const census = POLYKITE_CENSUS.map((_, i) => enumeratePolykites(i + 1).length);
    expect(census).toEqual([1, 2, 4, 10, 27, 85, 262, 871]);
    expect(POLYKITE_CENSUS).toEqual(census);
  }, 30000);

  it('finds the hat among the eight-kite shapes', () => {
    const hatName = canonicalPolykite(hatKites());
    const names = enumeratePolykites(8).map((shape) => canonicalPolykite(shape));
    expect(names).toContain(hatName);
    expect(new Set(names).size).toBe(871);
  }, 30000);
});
