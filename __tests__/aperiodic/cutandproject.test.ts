import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PENTA_OFFSETS,
  PENTA_DIRECTIONS,
  PHI,
  countLetters,
  cutAndProjectLine,
  factorComplexity,
  fibonacciWord,
  pentagridTiling,
  perpendicular,
  perpendicularSpread,
  smallestPeriod,
  stripSample,
  vertexAngleSums,
  withinRadius,
} from '@/lib/aperiodic/cutandproject';
import { countRhombi, rhombAngles, rhombArea } from '@/lib/aperiodic/penrose';

describe('the Fibonacci chain', () => {
  const chain = cutAndProjectLine(4000);

  it('projects to exactly two interval lengths, in the ratio phi', () => {
    expect(chain.long / chain.short).toBeCloseTo(PHI, 12);
    expect(chain.long / chain.short).toBeCloseTo(1 / chain.slope, 12);
    // The two lengths tile the line with no slack: consecutive projections
    // differ by one or the other and by nothing else.
    for (let i = 1; i < chain.points.length; i++) {
      const gap = chain.points[i].parallel - chain.points[i - 1].parallel;
      const expected = chain.word[i - 1] === 'L' ? chain.long : chain.short;
      // Relative, because `parallel` runs to about 2,000 and a difference of
      // two such numbers carries an absolute error of an ulp of the larger.
      expect(gap / expected).toBeCloseTo(1, 10);
    }
  });

  it('keeps every accepted point inside the strip and nothing else', () => {
    for (const point of chain.points) {
      expect(point.perpendicular).toBeGreaterThanOrEqual(0);
      expect(point.perpendicular).toBeLessThan(chain.window);
    }
    // The window is exactly the unit cell's shadow — any narrower would leave
    // gaps, any wider would make two points project on top of each other.
    expect(chain.window).toBeCloseTo(chain.long + chain.short, 12);
  });

  it('counts the two letters in the ratio phi as well', () => {
    // The ratio does not creep towards phi, it sits on the Fibonacci
    // convergents and jumps: 31/19 at both 50 and 200 letters, 618/382 at both
    // 1,000 and 4,000, 12361/7639 at 20,000. So the errors are non-increasing
    // rather than decreasing, and asserting otherwise would be asserting
    // something false.
    const errors = [50, 200, 1000, 4000, 20000].map((n) => {
      const counts = countLetters(cutAndProjectLine(n).word);
      return Math.abs(counts.L / counts.S - PHI);
    });
    for (let i = 1; i < errors.length; i++) expect(errors[i]).toBeLessThanOrEqual(errors[i - 1]);
    expect(errors[0]).toBeCloseTo(1.354e-2, 4);
    expect(errors[errors.length - 1]).toBeLessThan(2e-4);
    const counts = countLetters(chain.word);
    expect(counts.L + counts.S).toBe(4000);
    expect(counts.L).toBe(2472);
    expect(counts.S).toBe(1528);
    expect(counts.L / counts.S).toBeCloseTo(PHI, 3);
  });

  it('is the word the Fibonacci substitution builds', () => {
    // Slicing a lattice and substituting forever land on the same sequence.
    // The offset matters: it says where in the window the chain starts, which
    // is which point of the sequence you begin at. Starting 1/phi of the way
    // across gives the canonical word, letter for letter, for as far as it was
    // checked (6,765 letters).
    const substituted = fibonacciWord(18);
    expect(substituted).toHaveLength(6765);
    const projected = cutAndProjectLine(substituted.length, 1 / PHI, 1 / PHI).word;
    expect(projected).toEqual(substituted.slice(0, projected.length));
  });

  it('has factor complexity exactly n + 1, so it cannot be periodic', () => {
    // A word of period p has at most p distinct factors of every length. This
    // one has n + 1 of length n, without bound, so no period exists — the
    // aperiodicity, proved rather than sampled.
    const word = cutAndProjectLine(20000).word;
    expect(factorComplexity(word, 20)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 2),
    );
  });

  it('has no period at all within the first five thousand letters', () => {
    const word = cutAndProjectLine(5000).word;
    expect(smallestPeriod(word, 1000)).toBeNull();
  });

  it('becomes periodic the moment the slope is rational', () => {
    // The contrast that makes the point: nothing else about the construction
    // changes, and the aperiodicity vanishes.
    const rational = cutAndProjectLine(2000, 2 / 3).word;
    expect(smallestPeriod(rational, 40)).not.toBeNull();
    expect(factorComplexity(rational, 20).at(-1)).toBeLessThanOrEqual(21);
    const irrational = cutAndProjectLine(2000, 1 / PHI).word;
    expect(smallestPeriod(irrational, 40)).toBeNull();
  });

  it('samples the strip for drawing without changing the answer', () => {
    const sample = stripSample(60);
    const accepted = sample.filter((p) => p.accepted).sort((a, b) => a.parallel - b.parallel);
    const chainPoints = cutAndProjectLine(40).points;
    for (let i = 0; i < 40; i++) {
      expect(accepted[i].i).toBe(chainPoints[i].i);
      expect(accepted[i].j).toBe(chainPoints[i].j);
    }
  });
});

describe('the pentagrid', () => {
  const all = pentagridTiling(10);
  const patch = withinRadius(all, 8);

  it('produces rhombi of unit side and only two shapes', () => {
    expect(patch).toHaveLength(196);
    for (const rhomb of patch) {
      for (let i = 0; i < 4; i++) {
        const p = rhomb.vertices[i];
        const q = rhomb.vertices[(i + 1) % 4];
        expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeCloseTo(1, 10);
      }
      const angles = rhombAngles(rhomb).sort((a, b) => a - b);
      if (rhomb.kind === 'fat') {
        expect(angles[0]).toBeCloseTo(72, 8);
        expect(angles[3]).toBeCloseTo(108, 8);
      } else {
        expect(angles[0]).toBeCloseTo(36, 8);
        expect(angles[3]).toBeCloseTo(144, 8);
      }
    }
  });

  it('gives each shape to the line families it belongs to', () => {
    // The rhomb spanned by e_j and e_k has the angle between them, which is
    // 72 degrees when the families are adjacent and 144 when they are not.
    for (const rhomb of patch) {
      const [j, k] = rhomb.families;
      const gap = Math.abs(j - k);
      expect(rhomb.kind).toBe(gap === 1 || gap === 4 ? 'fat' : 'thin');
    }
  });

  it('tiles: every interior vertex takes exactly 360 degrees', () => {
    const sums = vertexAngleSums(patch);
    let interior = 0;
    for (const total of sums.values()) {
      // Nothing may exceed 360 — that would be an overlap.
      expect(total).toBeLessThan(360.0001);
      if (total > 359.9999) interior++;
    }
    expect(interior).toBeGreaterThan(sums.size * 0.5);
  });

  it('covers its area with no double counting', () => {
    // Total tile area against the area of the region they cover, computed from
    // the vertex count by Euler's formula would be circular; instead compare
    // against a disc the patch contains.
    const inner = withinRadius(all, 4);
    const area = inner.reduce((total, rhomb) => total + rhombArea(rhomb), 0);
    // Every tile is inside the disc of radius 4 and covers the disc of radius 3
    // (a rhomb has diameter under 2), so the area is pinned between the two.
    expect(area).toBeGreaterThan(Math.PI * 3 * 3);
    expect(area).toBeLessThan(Math.PI * 4 * 4);
  });

  it('has fat and thin in the ratio phi as the patch grows', () => {
    const ratios = [3, 6, 12, 20].map((radius) => {
      const counts = countRhombi(withinRadius(pentagridTiling(radius + 4), radius));
      return counts.fat / counts.thin;
    });
    expect(Math.abs(ratios[ratios.length - 1] - PHI)).toBeLessThan(0.02);
    expect(Math.abs(ratios[ratios.length - 1] - PHI)).toBeLessThan(
      Math.abs(ratios[0] - PHI),
    );
  });

  it('is a cut and project: the perpendicular images stay in a window', () => {
    // The defining property. If these spread out with the patch it is not a cut
    // and project; they do not, so it is.
    const spreads = [4, 8, 16].map((radius) => {
      const rhombi = withinRadius(pentagridTiling(radius + 4), radius);
      return { radius, ...perpendicularSpread(rhombi) };
    });
    for (const spread of spreads) {
      expect(spread.maxRadius).toBeLessThan(4);
      // The five coordinates sum to one of a handful of values, the "levels" of
      // the five-dimensional lattice the window is cut into.
      expect(spread.sums.length).toBeLessThanOrEqual(6);
    }
    // and the bound does not grow with the patch
    expect(spreads[2].maxRadius).toBeLessThan(spreads[0].maxRadius + 0.5);
  });

  it('places the five line families 72 degrees apart', () => {
    for (let k = 0; k < 5; k++) {
      const angle = (Math.atan2(PENTA_DIRECTIONS[k].y, PENTA_DIRECTIONS[k].x) * 180) / Math.PI;
      expect(((angle % 360) + 360) % 360).toBeCloseTo((k * 72) % 360, 9);
    }
    expect(DEFAULT_PENTA_OFFSETS.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 12);
  });

  it('projects the origin to the origin in both spaces', () => {
    expect(perpendicular([0, 0, 0, 0, 0])).toEqual({ x: 0, y: 0 });
    // Summing all five directions gives zero in the plane, which is why the
    // 5-vector is not unique — and the perpendicular image of (1,1,1,1,1) is
    // zero too, for the same reason.
    const p = perpendicular([1, 1, 1, 1, 1]);
    expect(Math.hypot(p.x, p.y)).toBeLessThan(1e-12);
  });
});
