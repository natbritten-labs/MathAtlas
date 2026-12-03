/**
 * Every number the lesson pages state in prose, recomputed.
 *
 * The demos compute what they display, so they cannot drift. Prose can. This
 * file is where a sentence like "the hat straddles four hexagons" stops being a
 * sentence and becomes an assertion, so that changing the geometry breaks the
 * test rather than quietly making the page wrong.
 */

import { describe, it, expect } from 'vitest';

import { SQRT3, edgeLengths, hatArea, hatOutline, signedArea } from '@/lib/aperiodic/hat';
import {
  POLYKITE_CENSUS,
  describePolykite,
  hatKites,
  kiteFromKey,
  matchesHat,
} from '@/lib/aperiodic/kitegrid';
import {
  TYPE_BY_INDEX,
  buildPatch,
  signedLoopArea,
  supertileOutline,
  tileRunArea,
} from '@/lib/aperiodic/hierarchy';
import {
  METATILES,
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  toCartesian,
  type Metatile,
} from '@/lib/aperiodic/metatiles';
import { WANG_SETS, countWangFillings, edgeCensus, fillWangBox } from '@/lib/aperiodic/matching';
import {
  GOLDEN_RATIO,
  INFLATION_EIGENVALUE,
  SUPERTILE_CORNERS,
  SUPERTILE_EDGE_LABELS,
  SUPERTILE_RULES,
  buildGeometry,
  generationAreas,
  limitingProportions,
  reflectedHatRatio,
  substituteRepeatedly,
  totalMetatiles,
} from '@/lib/aperiodic/substitution';
import {
  PHI,
  RHOMB_SUBSTITUTION,
  apexAngle,
  assembleRhombi,
  countRhombi,
  deflateTimes,
  edgeDirections,
  halfScale,
  halvesOf,
  halvesOfRhomb,
  thinWheel,
  sun,
  type HalfRhomb,
} from '@/lib/aperiodic/penrose';
import { vertexAngleSums } from '@/lib/aperiodic/cutandproject';
import { curvedArea, matchesMirror, matchesReversed } from '@/lib/aperiodic/edgecurves';
import {
  FAMILY_AREA_COEFFICIENTS,
  FAMILY_EDGES,
  classClosure,
  familyAngles,
  familyArea,
  familyAreaMeasured,
  isFamilyMemberSimple,
  spectreSkeleton,
  tileFamily,
} from '@/lib/aperiodic/spectre';

describe('tiling-the-plane', () => {
  it('says the two areas agree exactly for every patch the demo can show', () => {
    for (const seed of METATILES) {
      for (let generation = 0; generation <= 3; generation++) {
        const patch = buildPatch(seed as Metatile, generation);
        const loops = supertileOutline(patch, generation, 0);
        expect(signedLoopArea(loops)).toBe(tileRunArea(patch, 0, patch.levels[0].count));
        expect(loops).toHaveLength(1);
      }
    }
  });

  it('says no translation carries the patch onto itself', () => {
    // The finite statement the demo actually makes. The stronger claim — that
    // no translation works on the infinite tiling — is the hierarchy's job.
    for (const generation of [2, 3]) {
      const patch = buildPatch('H', generation);
      const data = patch.levels[0];
      const key = (t: number, r: number, a: number, b: number) =>
        ((a + 4096) * 8192 + (b + 4096)) * 24 + t * 6 + r;
      const present = new Set<number>();
      for (let i = 0; i < data.count; i++) {
        present.add(key(data.type[i], data.rotation[i], data.a[i], data.b[i]));
      }
      let best = 0;
      for (let da = -24; da <= 24; da++) {
        for (let db = -24; db <= 24; db++) {
          if (da === 0 && db === 0) continue;
          let hits = 0;
          for (let i = 0; i < data.count; i++) {
            if (present.has(key(data.type[i], data.rotation[i], data.a[i] + da, data.b[i] + db))) {
              hits++;
            }
          }
          if (hits > best) best = hits;
        }
      }
      expect(best).toBeGreaterThan(0);
      expect(best).toBeLessThan(data.count);
    }
  }, 30000);

  it('says the best match rises with the size of the patch', () => {
    const fractions = [2, 3].map((generation) => {
      const patch = buildPatch('H', generation);
      const data = patch.levels[0];
      const key = (t: number, r: number, a: number, b: number) =>
        ((a + 4096) * 8192 + (b + 4096)) * 24 + t * 6 + r;
      const present = new Set<number>();
      for (let i = 0; i < data.count; i++) {
        present.add(key(data.type[i], data.rotation[i], data.a[i], data.b[i]));
      }
      let best = 0;
      for (let da = -24; da <= 24; da++) {
        for (let db = -24; db <= 24; db++) {
          if (da === 0 && db === 0) continue;
          let hits = 0;
          for (let i = 0; i < data.count; i++) {
            if (present.has(key(data.type[i], data.rotation[i], data.a[i] + da, data.b[i] + db))) {
              hits++;
            }
          }
          if (hits > best) best = hits;
        }
      }
      return best / data.count;
    });
    expect(fractions[1]).toBeGreaterThan(fractions[0]);
  }, 30000);
});

describe('substitution', () => {
  it('says the rules take 13, 4, 10 and 11 pieces', () => {
    expect(SUPERTILE_RULES.H).toHaveLength(13);
    expect(SUPERTILE_RULES.T).toHaveLength(4);
    expect(SUPERTILE_RULES.P).toHaveLength(10);
    expect(SUPERTILE_RULES.F).toHaveLength(11);
  });

  it('says an H supertile is 5.36 times an H, not phi^4 times', () => {
    const areas = generationAreas(1);
    expect((areas[1].H / areas[0].H).toFixed(2)).toBe('5.36');
    expect(areas[1].H / areas[0].H).toBeLessThan(GOLDEN_RATIO ** 4);
  });

  it('says a supertile has as many corners as its metatile has vertices', () => {
    const geometry = buildGeometry(4);
    for (const type of METATILES) {
      const base = geometry.corners[0][type].length;
      expect(SUPERTILE_CORNERS[type]).toHaveLength(base);
      for (let level = 0; level <= 4; level++) {
        expect(geometry.corners[level][type]).toHaveLength(base);
      }
      // Same cyclic sequence of edge labels, which is what the page claims.
      expect(SUPERTILE_EDGE_LABELS[type]).toHaveLength(METATILE_EDGE_LABELS[type].length);
    }
    expect(geometry.corners[0].H).toHaveLength(9);
    expect(geometry.corners[0].T).toHaveLength(3);
    expect(geometry.corners[0].P).toHaveLength(8);
    expect(geometry.corners[0].F).toHaveLength(9);
  });

  it('says T ends up the rarest tile', () => {
    const limits = limitingProportions();
    const smallest = METATILES.reduce((best, type) =>
      limits[type] < limits[best] ? type : best,
    );
    expect(smallest).toBe('T');
  });

  it('says the supertile shapes are not similar to the metatiles', () => {
    // Normalised corner polygons at two levels are compared directly: if the
    // supertile were similar to the tile these would coincide.
    const geometry = buildGeometry(2);
    for (const type of METATILES) {
      const shapes = [0, 1].map((level) => {
        const points = geometry.corners[level][type].map(toCartesian);
        const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
        const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
        const centred = points.map((p) => ({ x: p.x - cx, y: p.y - cy }));
        const radius = centred.reduce((s, p) => s + Math.hypot(p.x, p.y), 0) / centred.length;
        return centred.map((p) => ({ x: p.x / radius, y: p.y / radius }));
      });
      const worst = Math.max(
        ...shapes[0].map((p, i) => Math.hypot(p.x - shapes[1][i].x, p.y - shapes[1][i].y)),
      );
      expect(worst).toBeGreaterThan(0.01);
    }
  });
});

describe('matching-rules', () => {
  it('says there are exactly five pairings and all of them are self-pairings', () => {
    for (const seed of METATILES) {
      const census = edgeCensus(buildPatch(seed as Metatile, 3));
      expect(census.mismatched).toBe(0);
      expect(census.pairs.length).toBeLessThanOrEqual(5);
      for (const pair of census.pairs) expect(pair.labels[0]).toBe(pair.labels[1]);
    }
    expect(edgeCensus(buildPatch('H', 3)).pairs).toHaveLength(5);
  });

  it('says H has three vertices in a row along one visual side', () => {
    // The page points at this, and it is what carries the matching rule.
    const outline = METATILE_OUTLINES.H;
    let collinearRuns = 0;
    for (let i = 0; i < outline.length; i++) {
      const p = outline[(i + outline.length - 1) % outline.length];
      const q = outline[i];
      const r = outline[(i + 1) % outline.length];
      const cross = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]);
      if (cross === 0) collinearRuns++;
    }
    expect(collinearRuns).toBeGreaterThanOrEqual(1);
  });

  it('says the forced Wang set has two tilings and needs no backtracking', () => {
    expect(countWangFillings(WANG_SETS.stripes.tiles, 5, 5)).toBe(2);
    expect(fillWangBox(WANG_SETS.stripes.tiles, 5, 5).backtracks).toBe(0);
  });

  it('says the loose set has one free choice per row', () => {
    expect(countWangFillings(WANG_SETS.free.tiles, 5, 5)).toBe(2 ** 5);
  });

  it('says the impossible set fits a two by two box exactly one way and no bigger', () => {
    expect(countWangFillings(WANG_SETS['dead-end'].tiles, 2, 2)).toBe(1);
    expect(countWangFillings(WANG_SETS['dead-end'].tiles, 3, 3)).toBe(0);
    expect(fillWangBox(WANG_SETS['dead-end'].tiles, 5, 5).complete).toBe(false);
  });
});

describe('the-hat', () => {
  it('says the hat straddles three hexagons', () => {
    const hexagons = new Set(hatKites().map((kite) => `${kite.centre[0]},${kite.centre[1]}`));
    expect(hexagons.size).toBe(3);
  });

  it('says thirteen sides in three lengths: six, six and one', () => {
    const lengths = edgeLengths(hatOutline());
    expect(lengths).toHaveLength(13);
    expect(lengths.filter((l) => Math.abs(l - 1) < 1e-9)).toHaveLength(6);
    expect(lengths.filter((l) => Math.abs(l - SQRT3) < 1e-9)).toHaveLength(6);
    expect(lengths.filter((l) => Math.abs(l - 2) < 1e-9)).toHaveLength(1);
  });

  it('says every angle is a multiple of 30 degrees and four exceed 180', () => {
    const angles = familyAngles();
    for (const angle of angles) {
      expect(Math.abs(angle / 30 - Math.round(angle / 30))).toBeLessThan(1e-9);
    }
    expect(angles.filter((a) => a > 180)).toHaveLength(4);
  });

  it('says the area is exactly eight kites, which is 8 root 3', () => {
    expect(hatArea()).toBeCloseTo(8 * SQRT3, 10);
    expect(describePolykite(hatKites()).area).toBe(8);
  });

  it('says there are 156 ways to line two polykites up', () => {
    // Twelve directions an edge can take, times thirteen edges to start from.
    expect(12 * hatOutline().length).toBe(156);
  });

  it('says there are 871 eight-kite shapes', () => {
    expect(POLYKITE_CENSUS[7]).toBe(871);
    expect(POLYKITE_CENSUS).toHaveLength(8);
  });

  it('offers a near miss that really is eight kites, one piece, and not the hat', () => {
    // The builder's "a shape that is not" button. If this were secretly the hat,
    // or secretly in two pieces, the demo's own caption would be wrong.
    const nearMiss = ['0,0,0', '0,0,1', '0,0,2', '0,0,3', '0,0,4', '0,0,5', '6,2,2', '6,2,3'].map(
      kiteFromKey,
    );
    const shape = describePolykite(nearMiss);
    expect(shape.kites).toBe(8);
    expect(shape.connected).toBe(true);
    expect(shape.holes).toBe(0);
    expect(shape.area).toBe(8);
    expect(matchesHat(nearMiss).isHat).toBe(false);
  });
});

describe('why-it-works', () => {
  it('says phi to the fourth is (7 + 3 root 5) / 2 = 6.854101966', () => {
    expect(INFLATION_EIGENVALUE).toBeCloseTo((7 + 3 * Math.sqrt(5)) / 2, 12);
    expect(INFLATION_EIGENVALUE.toFixed(9)).toBe('6.854101966');
    expect((GOLDEN_RATIO ** 2).toFixed(3)).toBe('2.618');
  });

  it('says the growth ratio comes down towards phi^4 from above, after the first step', () => {
    // The first step is not part of the claim, and cannot be: a T supertile has
    // only four children, so its first ratio is 4 — below the eigenvalue, not
    // above it. From the second step onward every seed decreases towards φ⁴.
    for (const seed of METATILES) {
      const counts: number[] = [];
      for (let generation = 0; generation <= 5; generation++) {
        counts.push(buildPatch(seed as Metatile, generation).tileCount);
      }
      const ratios = counts.slice(1).map((n, i) => n / counts[i]);
      const settled = ratios.slice(1);
      for (const ratio of settled) expect(ratio).toBeGreaterThan(INFLATION_EIGENVALUE);
      for (let i = 1; i < settled.length; i++) expect(settled[i]).toBeLessThan(settled[i - 1]);
      // Close enough by generation 5 that the page can say "towards 6.854".
      expect(settled[settled.length - 1]).toBeLessThan(INFLATION_EIGENVALUE * 1.02);
    }
    expect(buildPatch('T', 1).tileCount).toBe(4);
  }, 30000);

  it('says the matrix total is fractional and the patch holds roughly twice as many', () => {
    const seedCounts = { H: 1, T: 0, P: 0, F: 0 };
    const matrix = totalMetatiles(substituteRepeatedly(seedCounts, 5));
    const tiles = buildPatch('H', 5).tileCount;
    expect(Number.isInteger(matrix)).toBe(false);
    expect(tiles / matrix).toBeGreaterThan(1.5);
    expect(tiles / matrix).toBeLessThan(2.5);
  });

  it('says a level-10 supertile is a stated multiple of the tile it stands for', () => {
    const areas = generationAreas(10);
    const ratio = areas[10].H / areas[0].H;
    // The page quotes this, so it has to come from here rather than from φ⁴^10:
    // the early levels grow faster than the limit, so the two differ.
    expect(ratio).toBeGreaterThan(1e8);
    expect(Math.round(ratio / 1e6)).toBe(174);
  });

  it('says the limiting proportions are 1/3, 1/(3 phi^4), root5 - 2 and 2 - phi', () => {
    const limits = limitingProportions();
    expect(limits.H).toBeCloseTo(1 / 3, 12);
    expect(limits.T).toBeCloseTo(1 / (3 * GOLDEN_RATIO ** 4), 12);
    expect(limits.P).toBeCloseTo(Math.sqrt(5) - 2, 12);
    expect(limits.F).toBeCloseTo(2 - GOLDEN_RATIO, 12);
    expect(limits.H + limits.T + limits.P + limits.F).toBeCloseTo(1, 12);
  });

  it('says the proportions start at a quarter each', () => {
    const start = substituteRepeatedly({ H: 1, T: 1, P: 1, F: 1 }, 0);
    const total = totalMetatiles(start);
    for (const type of METATILES) expect(start[type] / total).toBeCloseTo(0.25, 12);
  });

  it('says one hat in 7.854 is reflected', () => {
    const ratio = reflectedHatRatio();
    expect(ratio).toBeCloseTo(GOLDEN_RATIO ** 4, 10);
    expect((ratio + 1).toFixed(3)).toBe('7.854');
    expect(((1 / (ratio + 1)) * 100).toFixed(2)).toBe('12.73');
  });

  it('says the level-0 areas are 33, 9, 16 and 15 unit triangles', () => {
    const level0 = generationAreas(0)[0];
    expect(level0).toEqual({ H: 33, T: 9, P: 16, F: 15 });
  });

  it('says the supertiles are not similar to the metatiles', () => {
    // The trap this module was built around: level-0 area ratios are nothing
    // like the eigenvector's, and only converge on it as the levels go up.
    const areas = generationAreas(8);
    const startRatio = areas[0].T / areas[0].H;
    const endRatio = areas[8].T / areas[8].H;
    expect(startRatio).toBeCloseTo(9 / 33, 12);
    expect(endRatio).toBeCloseTo(1 / (2 * GOLDEN_RATIO), 7);
    expect(Math.abs(startRatio - endRatio)).toBeGreaterThan(0.03);
  });
});

describe('penrose', () => {
  const radiusOf = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);

  /** Unpaired triangles, and how deep into the patch they reach. */
  function strandedProfile(halves: readonly HalfRhomb[]) {
    const assembly = assembleRhombi(halves);
    const extent = Math.max(...halves.map((half) => radiusOf(half.apex)));
    const distances = assembly.unpaired.map((half) => radiusOf(half.apex) / extent);
    return {
      unpaired: assembly.unpaired.length,
      inner: distances.filter((d) => d < 0.5).length,
      nearest: distances.length ? Math.min(...distances) : 1,
      mismatched: assembly.mismatched,
    };
  }

  it('says 50 of 1,440 triangles are unpaired when the halves are right, all on the rim', () => {
    const halves = deflateTimes(halvesOf(sun()), 5);
    expect(halves).toHaveLength(1440);
    const profile = strandedProfile(halves);
    expect(profile.unpaired).toBe(50);
    expect(profile.mismatched).toBe(0);
    // Not one of them is in the inner half of the patch.
    expect(profile.inner).toBe(0);
    expect(profile.nearest).toBeGreaterThan(0.6);
  });

  it('says 180 are unpaired when one half is written backwards, 75 of them interior', () => {
    // The chirality trap, made into an assertion. Every child is still an exact
    // Robinson triangle at 1/phi the parent's size — that is the point. The
    // decisive signal is not the count but the depth: these reach the centre.
    const wrong = sun().flatMap((rhomb) => {
      const [first, second] = halvesOfRhomb(rhomb);
      return [first, { ...second, left: second.right, right: second.left }];
    });
    const deflated = deflateTimes(wrong, 5);
    expect(deflated).toHaveLength(1440);
    const profile = strandedProfile(deflated);
    expect(profile.unpaired).toBe(180);
    expect(profile.inner).toBe(75);
    expect(profile.nearest).toBeLessThan(0.15);

    // ...and the local checks that miss it, so the page can say they miss it.
    const parentScale = halfScale(wrong[0]);
    for (const child of deflateTimes(wrong, 1)) {
      expect(halfScale(child)).toBeCloseTo(parentScale / PHI, 9);
      expect(apexAngle(child)).toBeCloseTo(child.kind === 'golden' ? 36 : 108, 6);
    }
  });

  it('says the seeds are five fat rhombi and ten thin ones round a point', () => {
    expect(sun()).toHaveLength(5);
    expect(thinWheel()).toHaveLength(10);
    expect(countRhombi(sun())).toEqual({ fat: 5, thin: 0 });
    expect(countRhombi(thinWheel())).toEqual({ fat: 0, thin: 10 });
  });

  it('says the fat-to-thin ratio tends to phi, though not monotonically', () => {
    // Worth stating precisely: the errors run 0.096, 0.018, 0.044, 0.019,
    // 0.007, 0.005, so it does not close in step by step. The boundary of the
    // patch is what wobbles it, and the trend over several steps is clear.
    const errors = [3, 4, 5, 6, 7, 8].map((steps) => {
      const counts = countRhombi(assembleRhombi(deflateTimes(halvesOf(sun()), steps)).rhombi);
      return Math.abs(counts.fat / counts.thin - PHI);
    });
    expect(errors[errors.length - 1]).toBeLessThan(0.01);
    expect(errors[errors.length - 1]).toBeLessThan(errors[0] / 10);
    expect(errors.some((e, i) => i > 0 && e > errors[i - 1])).toBe(true);
  });

  it('says there are five edge directions at every size', () => {
    for (const steps of [1, 2, 3, 4, 5]) {
      const rhombi = assembleRhombi(deflateTimes(halvesOf(sun()), steps)).rhombi;
      const directions = edgeDirections(rhombi, 1e-6);
      expect(directions).toHaveLength(5);
      const sorted = [...directions].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i] - sorted[i - 1]).toBeCloseTo(36, 6);
      }
    }
  });

  it('says no vertex totals more than 360 degrees', () => {
    for (const steps of [2, 4]) {
      const rhombi = assembleRhombi(deflateTimes(halvesOf(sun()), steps)).rhombi;
      const sums = Array.from(vertexAngleSums(rhombi).values());
      for (const total of sums) expect(total).toBeLessThan(360 + 1e-6);
      expect(sums.filter((t) => Math.abs(t - 360) < 1e-6).length).toBeGreaterThan(0);
    }
  });

  it('says the substitution matrix is [[2,1],[1,1]] with eigenvalue phi squared', () => {
    expect(RHOMB_SUBSTITUTION.fat).toEqual({ fat: 2, thin: 1 });
    expect(RHOMB_SUBSTITUTION.thin).toEqual({ fat: 1, thin: 1 });
    const trace = 3;
    const determinant = 1;
    const larger = (trace + Math.sqrt(trace * trace - 4 * determinant)) / 2;
    expect(larger).toBeCloseTo(PHI ** 2, 12);
  });
});

describe('the-spectre', () => {
  it('says every patch past the first generation contains H', () => {
    for (const seed of METATILES) {
      for (let generation = 1; generation <= 4; generation++) {
        const patch = buildPatch(seed as Metatile, generation);
        const data = patch.levels[0];
        let h = 0;
        for (let i = 0; i < data.count; i++) if (TYPE_BY_INDEX[data.type[i]] === 'H') h++;
        expect(h).toBeGreaterThan(0);
      }
    }
  }, 30000);

  it('says the T seed starts at a quarter H and climbs', () => {
    const shares = [1, 2, 3, 4, 5].map((generation) => {
      const patch = buildPatch('T', generation);
      const data = patch.levels[0];
      let h = 0;
      for (let i = 0; i < data.count; i++) if (TYPE_BY_INDEX[data.type[i]] === 'H') h++;
      return h / data.count;
    });
    expect(shares[0]).toBeCloseTo(0.25, 6);
    expect(shares[shares.length - 1]).toBeGreaterThan(shares[0]);
    expect(shares[shares.length - 1]).toBeLessThan(1 / 3 + 0.05);
  }, 30000);

  const collinearVertices = (polygon: readonly { x: number; y: number }[]) => {
    let count = 0;
    const n = polygon.length;
    for (let i = 0; i < n; i++) {
      const p = polygon[(i + n - 1) % n];
      const q = polygon[i];
      const r = polygon[(i + 1) % n];
      const cross = (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
      const scale = Math.hypot(q.x - p.x, q.y - p.y) * Math.hypot(r.x - q.x, r.y - q.y);
      if (scale > 0 && Math.abs(cross) / scale < 1e-9) count++;
    }
    return count;
  };

  it('says Tile(1,1) is a 13-gon with twelve unit edges and one of length two', () => {
    const polygon = spectreSkeleton();
    expect(polygon).toHaveLength(13);
    const lengths = edgeLengths(polygon);
    expect(lengths.filter((l) => Math.abs(l - 1) < 1e-9)).toHaveLength(12);
    expect(lengths.filter((l) => Math.abs(l - 2) < 1e-9)).toHaveLength(1);
    // Fourteen unit lengths in total, which is the usual way of counting it.
    expect(lengths.reduce((total, l) => total + Math.round(l), 0)).toBe(14);
    // As a 13-gon there is no straight angle: the double edge is one edge.
    expect(collinearVertices(polygon)).toBe(0);
  });

  it('says splitting the double edge gives the equilateral 14-gon with one straight angle', () => {
    // The picture the shape is usually drawn as. The straight angle exists only
    // once the extra vertex is inserted, which tileFamily does not do.
    const polygon = spectreSkeleton();
    const split: { x: number; y: number }[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i];
      const q = polygon[(i + 1) % polygon.length];
      split.push(p);
      if (Math.hypot(q.x - p.x, q.y - p.y) > 1.5) {
        split.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      }
    }
    expect(split).toHaveLength(14);
    for (const length of edgeLengths(split)) expect(length).toBeCloseTo(1, 9);
    expect(collinearVertices(split)).toBe(1);
  });

  it('says the three named areas are 8 root 3, 3 root 3 + 3, and 10 root 3', () => {
    expect(familyArea(1, SQRT3)).toBeCloseTo(8 * SQRT3, 9);
    expect(familyArea(1, 1)).toBeCloseTo(3 * SQRT3 + 3, 9);
    expect(familyArea(SQRT3, 1)).toBeCloseTo(10 * SQRT3, 9);
    expect(familyArea(1, 1).toFixed(6)).toBe('8.196152');
  });

  it('says every member of the family is chiral, including Tile(1,1)', () => {
    const chiral = (polygon: { x: number; y: number }[]) => {
      const mirror = polygon.map((p) => ({ x: p.x, y: -p.y })).reverse();
      return !sameShape(polygon, mirror);
    };
    for (const [a, b] of [[1, SQRT3], [1, 1], [SQRT3, 1], [2, 1], [1, 2]]) {
      expect(chiral(tileFamily(a, b))).toBe(true);
    }
    // And the test itself can say yes: a rectangle is not chiral.
    const rectangle = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 2 },
      { x: 0, y: 2 },
    ];
    expect(chiral(rectangle)).toBe(false);
  });

  it("says an S-curve fits its own reversal but not its reflection", () => {
    const polygon = spectreSkeleton();
    for (let i = 0; i < polygon.length; i++) {
      const from = polygon[i];
      const to = polygon[(i + 1) % polygon.length];
      expect(matchesReversed(from, to)).toBe(true);
      expect(matchesMirror(from, to)).toBe(false);
    }
    expect(curvedArea(polygon)).toBeCloseTo(familyArea(1, 1), 6);
  });
});

describe('the-family', () => {
  it('says both edge classes close on their own to within 2e-16', () => {
    for (const edgeClass of ['a', 'b'] as const) {
      const gap = classClosure(edgeClass);
      expect(Math.hypot(gap.x, gap.y)).toBeLessThan(1e-15);
    }
  });

  it('says six b-edges, six single a-edges and one double a-edge', () => {
    const a = FAMILY_EDGES.filter((edge) => edge.edgeClass === 'a');
    const b = FAMILY_EDGES.filter((edge) => edge.edgeClass === 'b');
    expect(b).toHaveLength(6);
    expect(a).toHaveLength(7);
    expect(a.filter((edge) => edge.multiple === 2)).toHaveLength(1);
    expect(a.filter((edge) => edge.multiple === 1)).toHaveLength(6);
    expect(FAMILY_EDGES.reduce((total, edge) => total + edge.multiple, 0)).toBe(14);
  });

  it('says the area coefficients are 2 root 3, 3 and root 3', () => {
    expect(FAMILY_AREA_COEFFICIENTS.aa).toBeCloseTo(2 * SQRT3, 12);
    expect(FAMILY_AREA_COEFFICIENTS.ab).toBe(3);
    expect(FAMILY_AREA_COEFFICIENTS.bb).toBeCloseTo(SQRT3, 12);
    // All positive, so no member degenerates anywhere in the quadrant.
    expect(FAMILY_AREA_COEFFICIENTS.aa).toBeGreaterThan(0);
    expect(FAMILY_AREA_COEFFICIENTS.ab).toBeGreaterThan(0);
    expect(FAMILY_AREA_COEFFICIENTS.bb).toBeGreaterThan(0);
  });

  it('says the closed form matches the polygon everywhere on the demo grid', () => {
    let worst = 0;
    let allSimple = true;
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 24; j++) {
        const a = 0.2 + (2.8 * i) / 23;
        const b = 0.2 + (2.8 * j) / 23;
        worst = Math.max(worst, Math.abs(familyArea(a, b) - familyAreaMeasured(a, b)));
        if (!isFamilyMemberSimple(a, b)) allSimple = false;
      }
    }
    expect(worst).toBeLessThan(1e-12);
    expect(allSimple).toBe(true);
  });

  it('says the angles do not move across the family', () => {
    const reference = familyAngles();
    for (const [a, b] of [[1, SQRT3], [1, 1], [SQRT3, 1], [0.4, 2.6], [2.6, 0.4], [3, 3], [0.25, 0.9]]) {
      const polygon = tileFamily(a, b);
      const n = polygon.length;
      const orientation = Math.sign(signedArea(polygon));
      const angles = polygon.map((p, i) => {
        const before = polygon[(i + n - 1) % n];
        const after = polygon[(i + 1) % n];
        const incoming = Math.atan2(p.y - before.y, p.x - before.x);
        const outgoing = Math.atan2(after.y - p.y, after.x - p.x);
        let turn = ((outgoing - incoming) * 180) / Math.PI;
        while (turn <= -180) turn += 360;
        while (turn > 180) turn -= 360;
        return 180 - orientation * turn;
      });
      for (let i = 0; i < angles.length; i++) {
        expect(Math.abs(angles[i] - reference[i])).toBeLessThan(1e-9);
      }
    }
    expect(reference.reduce((s, angle) => s + angle, 0)).toBeCloseTo(1980, 9);
  });
});

/** Are two polygons the same shape up to a rigid motion? Turning sequences. */
function sameShape(a: readonly { x: number; y: number }[], b: readonly { x: number; y: number }[]): boolean {
  const sequence = (polygon: readonly { x: number; y: number }[]) => {
    const n = polygon.length;
    const lengths = edgeLengths(polygon as { x: number; y: number }[]);
    return polygon.map((_, i) => {
      const p = polygon[i];
      const q = polygon[(i + 1) % n];
      const r = polygon[(i + 2) % n];
      const incoming = Math.atan2(q.y - p.y, q.x - p.x);
      const outgoing = Math.atan2(r.y - q.y, r.x - q.x);
      let turn = ((outgoing - incoming) * 180) / Math.PI;
      while (turn <= -180) turn += 360;
      while (turn > 180) turn -= 360;
      return { length: lengths[i], turn };
    });
  };
  const x = sequence(a);
  const y = sequence(b);
  if (x.length !== y.length) return false;
  for (let shift = 0; shift < x.length; shift++) {
    let ok = true;
    for (let i = 0; i < x.length && ok; i++) {
      const other = y[(i + shift) % x.length];
      if (Math.abs(x[i].length - other.length) > 1e-9) ok = false;
      else if (Math.abs(x[i].turn - other.turn) > 1e-6) ok = false;
    }
    if (ok) return true;
  }
  return false;
}
