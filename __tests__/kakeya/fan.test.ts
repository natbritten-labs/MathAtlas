import { describe, expect, it } from 'vitest';
import { coveredArea, crossed, directionOf, FINEST, holderOf, jointArea, PIVOT, slideBlades, SLIVERS, sliverAt, sliverFor } from '@/lib/kakeya/fan';
import { countCoveredDirections, defaultAlpha, insideConvex, rotateAbout, twoTreeCover } from '@/lib/kakeya/besicovitch';
import { type Point, unionArea } from '@/lib/kakeya/geometry';
import { DELTOID_AREA, DISC_AREA, deltoidNeedle, deltoidPolygon, needleLength, signedBoundaryDistance, sweepRegion } from '@/lib/kakeya/needle';
import { perronOffsets, perronTriangles } from '@/lib/kakeya/perron';

const DEPTHS = Array.from({ length: FINEST }, (_, i) => i + 1);

/** Every blade of a fan of 2ᵏ as one whole triangle, read back from its first and last sliver */
function blades(k: number, shifts: Float64Array): Point[][] {
  const each = SLIVERS / 2 ** k;
  return Array.from({ length: 2 ** k }, (_, b) => {
    const [from] = sliverAt(b * each, shifts[b * each]);
    const [, to, top] = sliverAt((b + 1) * each - 1, shifts[(b + 1) * each - 1]);
    return [from, to, top];
  });
}

/** Share of a fine grid of points that lie under a blade, times the area of the grid */
function sampledArea(polygons: Point[][], n: number): number {
  let hit = 0;
  for (let j = -n; j < 2 * n; j++) for (let i = 0; i < 3 * n; i++) {
    const p: Point = [-1.5 + (i + 0.5) / n, (j + 0.5) / n];
    if (polygons.some((t) => insideConvex(t, p))) hit++;
  }
  return hit / n / n;
}

describe('The painted fan', () => {
  it('starts as the whole fan, of area 1, centred', () => {
    const open = slideBlades(FINEST, 0);
    expect(new Set(open)).toEqual(new Set([-1]));
    expect(coveredArea(open)).toBeCloseTo(1, 10);
  });

  it('ends as the module’s Perron tree, whatever the number of cuts', () => {
    for (const k of DEPTHS) {
      const mine = blades(k, slideBlades(k, 1));
      const theirs = perronOffsets({ k, alpha: defaultAlpha(k) });
      const gap = mine[0][2][0] - 1 - theirs[0];
      mine.forEach((t, i) => expect(t[2][0] - 1 - theirs[i]).toBeCloseTo(gap, 10));
    }
  });

  it('only ever slides: the slivers of a blade stay together, and no blade turns', () => {
    for (const k of DEPTHS) for (const t of [0, 0.21, 0.5, 0.83, 1]) {
      const shifts = slideBlades(k, t);
      const each = SLIVERS / 2 ** k;
      for (let i = 0; i < SLIVERS; i++) expect(shifts[i]).toBe(shifts[i - (i % each)]);
      const start = perronTriangles({ k: 0, alpha: 0.5 })[0];
      blades(k, shifts).forEach(([a, b, top], j) => {
        // Compared with straight lines from the top of the uncut triangle to equal steps along its base
        const [home, next] = [j, j + 1].map((s) => Math.atan2(1, start[2][0] - (s * 2) / 2 ** k));
        expect(Math.atan2(top[1] - a[1], top[0] - a[0])).toBeCloseTo(home, 10);
        expect(Math.atan2(top[1] - b[1], top[0] - b[0])).toBeCloseTo(next, 10);
      });
    }
  });

  it('measures the exact area, during the slide as well', () => {
    for (const k of [1, 2, 3, 5, 7]) for (const t of [0.15, 0.4, 0.6, 0.85, 1]) {
      const shifts = slideBlades(k, t);
      expect(Math.abs(coveredArea(shifts) - unionArea(blades(k, shifts)))).toBeLessThan(4e-4);
    }
    const finest = slideBlades(FINEST, 1);
    expect(Math.abs(coveredArea(finest) - unionArea(blades(FINEST, finest)))).toBeLessThan(4e-4);
  });

  it('agrees with counting points on a grid', () => {
    for (const [k, t] of [[1, 1], [3, 0.5], [3, 1], [6, 1]]) {
      const shifts = slideBlades(k, t);
      expect(Math.abs(coveredArea(shifts) - sampledArea(blades(k, shifts), 260))).toBeLessThan(6e-3);
    }
  });

  it('covers less with every cut, and less all the way through each slide', () => {
    const areas = DEPTHS.map((k) => coveredArea(slideBlades(k, 1)));
    // Two blades overlap in a triangle: α² + 2(1 − α)² at α = 2/3
    expect(areas[0]).toBeCloseTo(2 / 3, 4);
    for (let i = 1; i < areas.length; i++) expect(areas[i]).toBeLessThan(areas[i - 1]);
    expect(areas[FINEST - 1]).toBeGreaterThan(0.21);
    expect(areas[FINEST - 1]).toBeLessThan(0.215);
    for (const k of DEPTHS) {
      let last = 1 + 1e-9;
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const now = coveredArea(slideBlades(k, t));
        expect(now).toBeLessThan(last + 1e-3);
        last = now;
      }
    }
  });

  it('keeps a whole needle in every direction of the quarter turn', () => {
    for (const k of DEPTHS) for (const t of [0, 0.5, 1]) {
      const shifts = slideBlades(k, t);
      for (let s = 0; s <= 300; s++) {
        const angle = Math.PI / 4 + (Math.PI / 2) * (s / 300);
        const i = sliverFor(angle);
        const blade = sliverAt(i, shifts[i]);
        const top = blade[2];
        const point: Point = [top[0] - Math.cos(angle), top[1] - Math.sin(angle)];
        expect(insideConvex(blade, top, 1e-9) && insideConvex(blade, point, 1e-9)).toBe(true);
      }
    }
    for (let i = 0; i < SLIVERS; i++) expect(sliverFor(directionOf(i))).toBe(i);
  });

  it('turns the needle inside a circle of area π/4 and a deltoid of area π/8', () => {
    expect(DISC_AREA).toBeCloseTo(Math.PI / 4, 12);
    expect(DELTOID_AREA).toBeCloseTo(Math.PI / 8, 12);
    expect(sweepRegion('disc', 500).area).toBeCloseTo(Math.PI / 4, 1.8);
    expect(sweepRegion('deltoid', 500).area).toBeCloseTo(Math.PI / 8, 1.8);
    const edge = deltoidPolygon(2000);
    for (let s = 0; s < 60; s++) {
      const needle = deltoidNeedle((Math.PI * s) / 60);
      expect(needleLength(needle)).toBeCloseTo(1, 12);
      for (const f of [0, 0.2, 0.5, 0.8, 1]) {
        const p: Point = [needle[0][0] + f * (needle[1][0] - needle[0][0]), needle[0][1] + f * (needle[1][1] - needle[0][1])];
        expect(signedBoundaryDistance(edge, p)).toBeGreaterThan(-1e-5);
      }
    }
  });
});

describe('The two crossed fans', () => {
  const both = (k: number, t: number) => { const one = blades(k, slideBlades(k, t)); return [...one, ...one.map((b) => b.map(crossed))]; };

  it('are the module’s cover by two trees, one turned a quarter turn', () => {
    for (const p of [[0, 0], [0.3, -0.7], [-1, 1]] as Point[]) {
      rotateAbout(p, Math.PI / 2, PIVOT).forEach((x, i) => expect(crossed(p)[i]).toBeCloseTo(x, 12));
    }
    for (const k of DEPTHS) {
      const mine = both(k, 1);
      const plain = twoTreeCover(k, defaultAlpha(k));
      const [first, second] = plain.copies;
      // The module’s first tree stands elsewhere on the table, and its second is then moved to match
      const off = first[0][2][0] - mine[0][2][0];
      const cover = twoTreeCover(k, defaultAlpha(k), [mine[2 ** k][2][0] + off - second[0][2][0], mine[2 ** k][2][1] - second[0][2][1]]);
      cover.triangles.forEach((t, i) => t.forEach((p, c) => {
        expect(p[0] - off).toBeCloseTo(mine[i][c][0], 9);
        expect(p[1]).toBeCloseTo(mine[i][c][1], 9);
      }));
      expect(countCoveredDirections(cover, 2000)).toBe(2000);
    }
  });

  it('hold a whole needle in every direction of the full turn, at every stage of the slide', () => {
    for (const k of DEPTHS) for (const t of [0, 0.5, 1]) {
      const shifts = slideBlades(k, t);
      for (let s = 0; s < 720; s++) {
        const angle = (Math.PI * s) / 360;
        const held = holderOf(angle);
        const blade = sliverAt(held.sliver, shifts[held.sliver]).map((p) => (held.second ? crossed(p) : p));
        const own = sliverAt(held.sliver, shifts[held.sliver])[2];
        const far: Point = [own[0] - Math.cos(held.angle), own[1] - Math.sin(held.angle)];
        const [a, b] = [own, far].map((p) => (held.second ? crossed(p) : p));
        // The segment between them points the way that was asked for, and both of its ends are on the silk
        expect(Math.abs((a[0] - b[0]) * Math.sin(angle) - (a[1] - b[1]) * Math.cos(angle))).toBeLessThan(1e-9);
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(1, 12);
        expect(insideConvex(blade, a, 1e-9) && insideConvex(blade, b, 1e-9)).toBe(true);
      }
    }
  });

  it('cover the exact joint area, during the slide as well', () => {
    for (const [k, t] of [[1, 0], [1, 1], [2, 0.5], [3, 0.4], [3, 1], [5, 0.7], [6, 1]]) {
      const area = jointArea(slideBlades(k, t), 2400);
      expect(Math.abs(area - unionArea(both(k, t)))).toBeLessThan(6e-4);
      // The quick count used while the blades move
      expect(Math.abs(area - jointArea(slideBlades(k, t)))).toBeLessThan(3e-3);
      expect(Math.abs(area - sampledArea(both(k, t), 200))).toBeLessThan(1e-2);
    }
  });

  it('cover less than twice one tree, and less with every cut', () => {
    const areas = DEPTHS.map((k) => jointArea(slideBlades(k, 1)));
    DEPTHS.forEach((k, i) => {
      const one = coveredArea(slideBlades(k, 1));
      expect(areas[i]).toBeGreaterThan(one);
      expect(areas[i]).toBeLessThan(2 * one);
      if (i) expect(areas[i]).toBeLessThan(areas[i - 1]);
    });
    expect(areas[FINEST - 1]).toBeCloseTo(0.366, 2);
  });
});
