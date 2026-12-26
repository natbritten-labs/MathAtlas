import { describe, expect, it } from 'vitest';
import { coarseFates, WHOLE } from '@/lib/chaos/islands';
import { copyPlanet, DAY, flap, mapGap, PLANET_STEP, settledPlanet, stepPlanet, windEnergy } from '@/lib/chaos/planet';
import { dividers, flowAt, oneWayBars, restPoints, roomLeft, type Piece, type Spot } from '@/lib/chaos/plane';
import { firstPatch, inwardOf, kickRing, measureRing, outwardCurve } from '@/lib/chaos/tangle';
import { circleExponent, lockOf, patternLength } from '@/lib/chaos/routes';
import { heldBack } from '@/lib/chaos/learning';

describe('the patch in the tangle', () => {
  it.each([0.8, 1.4, 2])('keeps its area while its edge grows, at strength %s', (K) => {
    const out = outwardCurve(K, 1, 0.03);
    const patch = firstPatch(out, inwardOf(out, K));
    expect(patch.length).toBeGreaterThan(20);
    const { area } = measureRing(patch);
    expect(area).toBeGreaterThan(0.001);
    for (const kicks of [1, 2, 3, 4, 5]) expect(measureRing(kickRing(patch, K, kicks)).area / area).toBeCloseTo(1, 2);
    if (K > 1) expect(measureRing(kickRing(patch, K, 5)).edge).toBeGreaterThan(3 * measureRing(patch).edge);
  });
  it('has nothing to show where the curves do not cross', () => {
    expect(firstPatch({ points: [[0, 0], [1, 1]], length: 1, cut: false }, { points: [[6, 0], [5, 1]], length: 1, cut: false })).toEqual([]);
  });
});
describe('weather that starts nearly settled', () => {
  it('has the energy of a long run from the first day, and still feels a flap', () => {
    const p = settledPlanet();
    const day = Math.round(DAY / PLANET_STEP);
    for (let i = 0; i <= 3 * day; i++) {
      // A run of a hundred days holds between 0.050 and 0.058.
      if (i % day === 0) expect(Math.abs(windEnergy(p) - 0.054)).toBeLessThan(0.008);
      stepPlanet(p);
    }
    const q = copyPlanet(p);
    flap(q, 38, 40, 1e-2);
    const first = mapGap(p, q);
    for (let i = 0; i < 20 * day; i++) {
      stepPlanet(p);
      stepPlanet(q);
    }
    expect(mapGap(p, q)).toBeGreaterThan(3 * first);
  });
});
describe('borders of a flow', () => {
  const pieces: Piece[] = [{ kind: 'whirl', x: -1.5, y: 0.3 }, { kind: 'source', x: 0.6, y: -0.6 }, { kind: 'saddle', x: 1.5, y: 0.8 }];
  it('draws four curves for each crossroads, and each follows the flow', () => {
    const rests = restPoints(pieces);
    const lines = dividers(pieces, rests);
    expect(lines).toHaveLength(4 * rests.filter((r) => r.kind === 'saddle').length);
    for (const { out, points } of lines)
      for (let i = 5; i + 1 < points.length; i += 9) {
        const [[x, y], [a, b]] = [points[i], points[i + 1]];
        const [u, v] = flowAt(pieces, (x + a) / 2, (y + b) / 2);
        const along = ((a - x) * u + (b - y) * v) / (Math.hypot(a - x, b - y) * Math.hypot(u, v));
        expect(out ? along : -along).toBeGreaterThan(0.99);
      }
  });
});
describe('a path that may not cross itself', () => {
  it('leaves less and less room as it winds inwards', () => {
    const path = Array.from({ length: 192 }, (_, i): Spot => {
      const a = (2 * Math.PI * i) / 48;
      const r = 0.45 - 0.07 * (a / (2 * Math.PI));
      return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
    });
    let last = 1;
    for (let n = 12; n <= path.length; n += 12) {
      const { share } = roomLeft(path.slice(0, n), oneWayBars(path.slice(0, n), 0.1));
      expect(share).toBeLessThanOrEqual(last + 0.005);
      last = share;
    }
    expect(last).toBeLessThan(0.15);
  });
});
describe('pictures without a graphics card', () => {
  it('come coarse first and end with the finest', () => {
    const all = [...coarseFates(WHOLE, 1.1, 60, [10, 20, 40])];
    expect(all[0].side).toBe(10);
    expect(all[all.length - 1].side).toBe(40);
    expect(all.length).toBeGreaterThan(4);
    for (const { side, pixels } of all) {
      expect(pixels).toHaveLength(4 * side * side);
      expect(pixels.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    }
  });
});
it('spreads the tests of a network over the part that was kept back', () => {
  expect(heldBack(0, 12, 4000, 6000, 600)).toBe(4000);
  expect(heldBack(11, 12, 4000, 6000, 600)).toBe(5400);
});
describe('buttons that promise something', () => {
  it('lock where they say so, and find a clear window', () => {
    expect(lockOf(0.35, 0.9)).toMatchObject({ p: 1, q: 3 });
    expect(circleExponent(0.35, 0.9)).toBeLessThan(-0.1);
    expect(patternLength(3.83)).toBe(3);
  });
});
