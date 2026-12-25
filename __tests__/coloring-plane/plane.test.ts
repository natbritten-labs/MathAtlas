import { describe, expect, it } from 'vitest';
import { bestTortoise, inCroft, placeSpindle, tortoiseDensity } from '@/lib/coloring-plane/density';
import { chromaticNumber } from '@/lib/coloring-plane/exhaustive';
import { diamond, findPair, fourTortoises, octagon, octagonColor, seeded, SOIFER, soiferColor } from '@/lib/coloring-plane/near';
import { checkWord, PAPER_PLACEMENT, seesBoth, spindleAt, squeezed, surveyWords } from '@/lib/coloring-plane/palettes';
import { dyadicPart, fraction, plus, rationalColor, rationalSteps, show } from '@/lib/coloring-plane/rational';
import { arcColor, bestArcs, matchShare, orbit, TURN } from '@/lib/coloring-plane/rotation';
import { octantColor, rightAngles, THIRTEEN, type Vec3 } from '@/lib/coloring-plane/sphere';
import { solveColoring } from '@/lib/coloring-plane/solver';
import { oddWalk, ringColors, ringRadius, rowColors, rowHeight } from '@/lib/coloring-plane/strips';
import { bestRecipe, centerOf, contact, findClashes, PATCH, reach, recipePatch, tileAt, tiling, witness, workingSizes, type Shape, type Vec } from '@/lib/coloring-plane/tiles';

const SHAPES: Shape[] = ['hexagons', 'squares', 'bricks'];

describe('tiles', () => {
  it('have the diameter asked for and cover the plane once', () => {
    const random = seeded(3);
    for (const shape of SHAPES)
      for (const d of [0.6, 1, 1.2]) {
        const t = tiling(shape, d);
        expect(reach(t.polygon, [0, 0]).max).toBeCloseTo(d, 12);
        const area = t.polygon.reduce((s, [x, y], i) => s + (x * t.polygon[(i + 1) % t.polygon.length][1] - y * t.polygon[(i + 1) % t.polygon.length][0]) / 2, 0);
        expect(area).toBeCloseTo(Math.abs(t.u[0] * t.v[1] - t.u[1] * t.v[0]), 12);
        for (let k = 0; k < 200; k++) {
          const p: Vec = [random() * 10 - 5, random() * 10 - 5];
          const [cx, cy] = centerOf(t, ...tileAt(t, ...p));
          expect(Math.hypot(p[0] - cx, p[1] - cy)).toBeLessThanOrEqual(d / 2 + 1e-9);
        }
      }
  });

  it('give interior witnesses exactly one apart, in tiles of one color', () => {
    const random = seeded(11);
    for (const shape of SHAPES)
      for (const d of [0.62, 0.9, 1.25]) {
        const t = tiling(shape, d);
        const patch = Array.from({ length: PATCH * PATCH }, () => Math.floor(random() * 7));
        for (const c of findClashes(t, patch).filter((x) => x.kind === 'inside').slice(0, 60)) {
          const shift: Vec = [centerOf(t, ...c.to)[0] - centerOf(t, ...c.from)[0], centerOf(t, ...c.to)[1] - centerOf(t, ...c.from)[1]];
          const [p, q] = witness(t.polygon, shift);
          expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeCloseTo(1, 9);
          expect(tileAt(t, ...p)).toEqual([0, 0]);
          expect(tileAt(t, ...q)).toEqual([c.to[0] - c.from[0], c.to[1] - c.from[1]]);
        }
      }
  });

  it('agree with random throws about which patches are clean', () => {
    const random = seeded(5);
    const clean = recipePatch(bestRecipe('hexagons', 7));
    for (const d of [0.7, 0.8, 0.95, 1.05]) {
      const t = tiling('hexagons', d);
      const color = (x: number, y: number) => {
        const [i, j] = tileAt(t, x, y);
        return clean[(((j % 7) + 7) % 7) * 7 + (((i % 7) + 7) % 7)];
      };
      const inside = findClashes(t, clean).some((c) => c.kind === 'inside');
      expect(inside).toBe(d < 2 / Math.sqrt(7) || d > 1);
      expect(findPair(color, 1, 40_000, random) !== null).toBe(inside);
    }
  });

  it('let seven colors work on hexagons from 2/√7 to 1, and no smaller number work at all', () => {
    const [lo, hi] = workingSizes(bestRecipe('hexagons', 7))!;
    expect(lo).toBeCloseTo(2 / Math.sqrt(7), 12);
    expect(hi).toBe(1);
    for (const shape of SHAPES) for (let k = 1; k < 7; k++) expect(workingSizes(bestRecipe(shape, k)), `${shape} ${k}`).toBeNull();
    for (const k of [8, 9, 12]) expect(workingSizes(bestRecipe('hexagons', k)), `${k}`).not.toBeNull();
    expect(workingSizes(bestRecipe('squares', 7))).toBeNull();
  });

  it('separate borders from interiors', () => {
    expect(contact({ min: 1, max: 2 })).toBe('edge');
    expect(contact({ min: 0, max: 1 })).toBe('edge');
    expect(contact({ min: 0.5, max: 1.5 })).toBe('inside');
    expect(contact({ min: 1.1, max: 1.5 })).toBe('none');
    expect(findClashes(tiling('hexagons', 1), recipePatch(bestRecipe('hexagons', 7))).every((c) => c.kind === 'edge')).toBe(true);
  });
});

describe('strips and circles', () => {
  it('match the published heights for three, four and five colors', () => {
    expect(rowHeight(3)).toBeCloseTo(Math.sqrt(3) / 2, 12);
    expect(rowHeight(4)).toBeCloseTo(Math.sqrt(8) / 3, 12);
    expect(rowHeight(5)).toBeCloseTo(Math.sqrt(15) / 4, 12);
    expect([rowColors(0), rowColors(0.5), rowColors(0.9), rowColors(0.96), rowColors(1)]).toEqual([2, 3, 4, 5, null]);
  });

  it('close an odd walk of unit steps in a strip of any positive height', () => {
    for (const h of [0.05, 0.1, 0.2, 0.5, 0.87, 1]) {
      const { points, needs } = oddWalk(h);
      expect(needs).toBeLessThanOrEqual(h + 1e-9);
      expect(points.length % 2).toBe(1);
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeCloseTo(1, 9);
        expect(p[1]).toBeGreaterThanOrEqual(0);
        expect(p[1]).toBeLessThanOrEqual(h + 1e-9);
      });
    }
  });

  it('put q unit steps round a circle, and color them properly', () => {
    for (let q = 3; q <= 15; q++)
      for (let p = 1; 2 * p <= q; p++) {
        const r = ringRadius(p, q);
        expect(2 * r * Math.sin((Math.PI * p) / q)).toBeCloseTo(1, 12);
        const c = ringColors(q);
        expect(c.every((x, i) => x !== c[(i + 1) % q])).toBe(true);
      }
  });
});

describe('how much one color covers', () => {
  it('reproduces Croft’s 0.2293', () => {
    expect(bestTortoise()).toBeCloseTo(0.9655, 3);
    expect(tortoiseDensity(bestTortoise())).toBeCloseTo(0.22936, 4);
    expect(tortoiseDensity(1)).toBeCloseTo(Math.PI / (8 * Math.sqrt(3)), 12);
  });

  it('matches the measured share, and the set has no unit pair', () => {
    const random = seeded(1);
    const x = bestTortoise();
    let hits = 0;
    const N = 60_000;
    for (let i = 0; i < N; i++) if (inCroft(random() * 40, random() * 40, x)) hits++;
    expect(hits / N).toBeCloseTo(tortoiseDensity(x), 2);
    expect(findPair((a, b) => (inCroft(a, b, x) ? 0 : -1), 1, 40_000, random)).toBeNull();
  });

  it('catches at most two corners of a spindle, however it falls', () => {
    const random = seeded(2);
    let total = 0;
    for (let i = 0; i < 20_000; i++) {
      const n = placeSpindle(random() * 30, random() * 30, random() * 7).filter(([a, b]) => inCroft(a, b, 0.9655)).length;
      expect(n).toBeLessThanOrEqual(2);
      total += n;
    }
    expect(total / 20_000 / 7).toBeCloseTo(0.2294, 2);
  });
});

describe('rational points', () => {
  it('split off the powers of two', () => {
    expect(dyadicPart(fraction(1, 6))).toEqual([1, 2]);
    expect(dyadicPart(fraction(3, 5))).toEqual([0, 1]);
    expect(dyadicPart(fraction(-1, 4))).toEqual([3, 4]);
    expect(show(fraction(3, -6))).toBe('−1/2');
  });

  it('never match one unit apart', () => {
    const random = seeded(9);
    const steps = rationalSteps(65);
    expect(steps.length).toBeGreaterThan(20);
    for (const [a, b] of steps) expect(plus(fraction(a.num ** 2, a.den ** 2), fraction(b.num ** 2, b.den ** 2))).toEqual(fraction(1));
    for (let t = 0; t < 4000; t++) {
      const x = fraction(Math.floor(random() * 60) - 30, 1 + Math.floor(random() * 24));
      const y = fraction(Math.floor(random() * 60) - 30, 1 + Math.floor(random() * 24));
      const [a, b] = steps[Math.floor(random() * steps.length)];
      expect(rationalColor(plus(x, a), plus(y, b))).not.toBe(rationalColor(x, y));
    }
  });
});

describe('the sphere of radius 1/√2', () => {
  it('has a four-coloring with no two perpendicular directions alike, borders included', () => {
    const range = [-3, -2, -1, 0, 1, 2, 3];
    const all: Vec3[] = range.flatMap((x) => range.flatMap((y) => range.map((z): Vec3 => [x, y, z]))).filter((v) => v.some((c) => c));
    for (const p of all) for (const q of all) if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] === 0) expect(octantColor(p), `${p} ${q}`).not.toBe(octantColor(q));
  });

  it('needs four already for thirteen directions', () => {
    const edges = rightAngles(THIRTEEN);
    expect(edges).toHaveLength(24);
    expect(solveColoring({ n: 13, edges, k: 3 }).status).toBe('impossible');
    expect(chromaticNumber({ n: 13, edges })).toBe(4);
  });
});

describe('two pieces of the argument against five colors', () => {
  it('no word of six palettes meets both conditions', () => {
    expect(surveyWords()).toMatchObject({ total: 15625, neighborsFine: 100, perfect: 0, fewest: 1 });
    expect(checkWord([0, 1, 2, 3, 2, 1]).neighbors).toEqual([]);
    expect(checkWord([0, 1, 2, 3, 2, 1]).opposites.length).toBeGreaterThan(0);
  });

  it('the formula for the squeezed region matches its meaning', () => {
    const random = seeded(4);
    for (let i = 0; i < 20_000; i++) {
      const x = random() * 4 - 2;
      const y = random() * 4 - 2;
      if (Math.hypot(x, y) >= 1.999 || Math.abs(squeezed(x, y)) < 1e-9) continue;
      expect(squeezed(x, y) > 0, `${x},${y}`).toBe(seesBoth(x, y));
    }
  });

  it('a whole Moser spindle fits inside it', () => {
    const corners = spindleAt(PAPER_PLACEMENT.dx, PAPER_PLACEMENT.dy, PAPER_PLACEMENT.angle);
    expect(corners[0][0]).toBeCloseTo(-1.2906, 3);
    expect(corners[0][1]).toBeCloseTo(0.1876, 3);
    for (const [x, y] of corners) expect(squeezed(x, y)).toBeGreaterThan(5e-4);
  });
});

describe('near misses', () => {
  it('six colors with one distance changed never break either rule', () => {
    const random = seeded(8);
    expect(findPair((x, y) => (soiferColor(x, y) < 5 ? soiferColor(x, y) : -1), 1, 60_000, random)).toBeNull();
    expect(findPair((x, y) => (soiferColor(x, y) === 5 ? 5 : -1), SOIFER.square, 60_000, random)).toBeNull();
    expect(Math.max(...octagon().flatMap((p) => octagon().map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))))).toBeCloseTo(1, 12);
    expect(Math.max(...diamond().flatMap((p) => diamond().map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))))).toBeCloseTo(SOIFER.square, 12);
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if ((i || j) && octagonColor(i, j) === 0) expect(Math.hypot(i, j) * SOIFER.spacing).toBeGreaterThanOrEqual(2 - 1e-12);
  });

  it('four shifted tortoises cover 91.7% with no clash', () => {
    const random = seeded(12);
    const x = bestTortoise();
    let hits = 0;
    for (let i = 0; i < 60_000; i++) if (fourTortoises(random() * 40, random() * 40, x) >= 0) hits++;
    expect(hits / 60_000).toBeCloseTo(4 * tortoiseDensity(x), 2);
    expect(findPair((a, b) => fourTortoises(a, b, x), 1, 60_000, random)).toBeNull();
  });
});

describe('the circle where the axioms matter', () => {
  it('leaves some matches however many arcs are used', () => {
    const N = 20_000;
    for (const arcs of [2, 4, 6, 12, 58]) {
      let hits = 0;
      for (let i = 0; i < N; i++) if (arcColor((i + 0.5) / N, arcs) === arcColor((i + 0.5) / N + TURN, arcs)) hits++;
      expect(hits / N).toBeCloseTo(matchShare(arcs), 2);
      expect(matchShare(arcs)).toBeGreaterThan(0);
    }
    expect(matchShare(bestArcs(60))).toBeLessThan(0.05);
  });

  it('never visits a point twice', () => {
    const stops = orbit(0.1, 500).map((s) => s.at).sort((a, b) => a - b);
    for (let i = 1; i < stops.length; i++) expect(stops[i] - stops[i - 1]).toBeGreaterThan(1e-6);
  });
});
