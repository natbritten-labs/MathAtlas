import { describe, expect, it } from 'vitest';
import { FERN, IDENTITY, IFS_PRESETS, applyMap, areaChances, attractorPoints, chaosGame, composeMaps, hausdorffDistance, hutchinsonStep, isSimilarity, moranDimension, overlapShare, piecesAt, similarity, stretches } from '@/lib/fractals/ifs';
import { boxDimension, countCurveBoxes, countPictureBoxes, curveBoxes, fitLine, stampLine } from '@/lib/fractals/dimension';
import { KOCH, cantorPieces, curveInWindow, curveLength, dragonPoints, dragonTurns, growCurve, inCantorSet, patternRatios } from '@/lib/fractals/curves';
import { coast, COAST_NAMES } from '@/lib/fractals/data/coasts';
import { dividerDimension, flatten, meanLength, placeAt, toSpace, unpackPoints, walkDividers } from '@/lib/fractals/coast';
import { L_PRESETS, drawWord, hilbertIndex, hilbertPoint, readRules, rewrite, wordLengths, type Rules } from '@/lib/fractals/lsystem';

const preset = (id: string) => IFS_PRESETS.find((p) => p.id === id)!.maps;
const ratios = (id: string) => preset(id).map((m) => stretches(m)[0]);

describe('Moran’s equation', () => {
  it('gives the known dimensions', () => {
    expect(moranDimension(ratios('gasket'))).toBeCloseTo(Math.log(3) / Math.log(2), 12);
    expect(moranDimension(ratios('carpet'))).toBeCloseTo(Math.log(8) / Math.log(3), 12);
    expect(moranDimension(ratios('koch'))).toBeCloseTo(Math.log(4) / Math.log(3), 12);
    expect(moranDimension(ratios('dragon'))).toBeCloseTo(2, 12);
    // One half and one quarter: x + x² = 1 with x = 2^−s, so s = log₂ of the golden ratio.
    expect(moranDimension([0.5, 0.25])).toBeCloseTo(Math.log2((1 + Math.sqrt(5)) / 2), 12);
  });
  it('refuses what has no answer', () => {
    for (const r of [[], [1], [0.5, 1.2], [0], [NaN]]) expect(moranDimension(r)).toBeNull();
    expect(moranDimension([0.5])).toBe(0);
    expect(moranDimension([0.999, 0.999])).toBeGreaterThan(600);
  });
});

describe('iterated function systems', () => {
  it('composes and measures maps', () => {
    const [m, n] = [similarity(0.5, 1, 0.2, 0.3), similarity(0.3, -2, 0.1, 0, true)];
    const p: [number, number] = [0.7, -0.4];
    const a = applyMap(composeMaps(m, n), p);
    const b = applyMap(m, applyMap(n, p));
    expect(a[0]).toBeCloseTo(b[0], 12);
    expect(a[1]).toBeCloseTo(b[1], 12);
    expect(isSimilarity(n)).toBe(true);
    expect(isSimilarity(FERN[2].map)).toBe(false);
    expect(composeMaps(IDENTITY, m)).toEqual(m);
  });
  it.each(['gasket', 'carpet', 'koch', 'dragon', 'pentagon', 'dust'])('the chaos game and the exact construction of %s agree', (id) => {
    const maps = preset(id);
    const exact = attractorPoints(maps, 0.02);
    expect(exact.complete).toBe(true);
    const game = chaosGame(maps, areaChances(maps), 12000, 3);
    expect(hausdorffDistance(exact.points, game.points)).toBeLessThan(0.05);
  });
  it('shrinks the distance to the attractor by at least the largest ratio at each step', () => {
    const maps = preset('gasket');
    const n = 128;
    let cells = new Uint8Array(n * n).fill(1);
    const goal = attractorPoints(maps, 0.008).points;
    const points = (c: Uint8Array) => [...c].flatMap((v, k) => (v ? [((k % n) + 0.5) / n, (Math.floor(k / n) + 0.5) / n] : []));
    let last = hausdorffDistance(points(cells), goal);
    for (let k = 0; k < 4; k++) {
      cells = hutchinsonStep(cells, n, maps) as Uint8Array<ArrayBuffer>;
      const now = hausdorffDistance(points(cells), goal);
      expect(now).toBeLessThan(last / 2 + 2.5 / n);
      last = now;
    }
  });
  it.each(['gasket', 'carpet', 'koch', 'pentagon'])('carries a single speck to the whole of %s', (id) => {
    const maps = preset(id);
    const n = 243;
    let cells = new Uint8Array(n * n);
    cells[150 * n + 170] = 1;
    for (let k = 0; k < 8; k++) cells = hutchinsonStep(cells, n, maps) as Uint8Array<ArrayBuffer>;
    const got = [...cells].flatMap((v, k) => (v ? [((k % n) + 0.5) / n, (Math.floor(k / n) + 0.5) / n] : []));
    expect(hausdorffDistance(got, attractorPoints(maps, 0.012, 6000).points)).toBeLessThan(0.03);
  });
  it('joins the four pieces of the Koch curve end to end', () => {
    const maps = preset('koch');
    const ends = maps.map((m) => [applyMap(m, [0, 0.35]), applyMap(m, [1, 0.35])]);
    expect(ends[0][0][1]).toBeCloseTo(0.35, 12);
    for (let k = 1; k < 4; k++) for (const i of [0, 1]) expect(ends[k][0][i]).toBeCloseTo(ends[k - 1][1][i], 12);
    expect(ends[3][1][0]).toBeCloseTo(1, 12);
  });
  it('tells touching pieces from overlapping ones', () => {
    const share = (maps: ReturnType<typeof preset>) => {
      const { points, first } = attractorPoints(maps, 0.004);
      return overlapShare(points, first, 64);
    };
    expect(share(preset('gasket'))).toBeLessThan(0.06);
    expect(share([similarity(0.7, 0, 0, 0), similarity(0.7, 0, 0.3, 0), similarity(0.7, 0, 0.15, 0.3)])).toBeGreaterThan(0.4);
  });
  it('has a fern whose chances add to one', () => {
    expect(FERN.reduce((s, f) => s + f.chance, 0)).toBeCloseTo(1, 12);
    expect(piecesAt(preset('carpet'), 9, 5000).pieces.length).toBe(4096);
  });
});

describe('box counting', () => {
  it('fits lines with an error', () => {
    const f = fitLine([0, 1, 2, 3], [1, 3, 5, 7])!;
    expect([f.slope, f.intercept, f.error, f.r2]).toEqual([2, 1, 0, 1]);
    expect(fitLine([1, 1], [2, 3])).toBeNull();
  });
  it('finds every box a line crosses', () => {
    expect(curveBoxes([0.5, 0.5, 3.5, 0.5], 1).length / 2).toBe(4);
    expect(curveBoxes([0.5, 0.5, -2.5, -0.5], 1).length / 2).toBe(5);
    expect(countCurveBoxes([0, 0, 1, 0], 0.1)).toBeLessThanOrEqual(11);
  });
  it('recovers known dimensions', () => {
    const sizes = [1 / 9, 1 / 27, 1 / 81, 1 / 243];
    const koch = growCurve(KOCH, [0, 0, 1, 0], 7).points;
    const d = boxDimension(sizes.map((size) => ({ size, count: countCurveBoxes(koch, size) })))!;
    expect(Math.abs(d.slope - Math.log(4) / Math.log(3))).toBeLessThan(0.06);
    const circle = Array.from({ length: 2001 }, (_, k) => [Math.cos((k * Math.PI) / 1000), Math.sin((k * Math.PI) / 1000)]).flat();
    expect(boxDimension(sizes.map((size) => ({ size, count: countCurveBoxes(circle, size) })))!.slope).toBeCloseTo(1, 1);
    const n = 256;
    const picture = new Uint8Array(n * n);
    const { points } = attractorPoints(preset('gasket'), 1 / 300);
    for (let k = 0; k < points.length; k += 2) picture[Math.floor(points[k + 1] * n) * n + Math.floor(points[k] * n)] = 1;
    const p = boxDimension([2, 4, 8, 16, 32].map((side) => ({ size: side, count: countPictureBoxes(picture, n, n, side) })))!;
    expect(Math.abs(p.slope - Math.log2(3))).toBeLessThan(0.08);
    const full = new Uint8Array(n * n).fill(1);
    expect(boxDimension([2, 4, 8, 16].map((side) => ({ size: side, count: countPictureBoxes(full, n, n, side) })))!.slope).toBeCloseTo(2, 6);
  });
  it('stamps lines on a picture and ignores what is outside', () => {
    const c = new Uint8Array(100);
    stampLine(c, 10, 10, -5, 5, 20, 5);
    expect(c.reduce((a, b) => a + b, 0)).toBe(10);
  });
});

describe('exact constructions', () => {
  it('multiplies the Koch length by 4/3 each round', () => {
    for (let k = 0; k < 6; k++) expect(curveLength(growCurve(KOCH, [0, 0, 1, 0], k).points)).toBeCloseTo((4 / 3) ** k, 10);
    expect(moranDimension(patternRatios(KOCH))).toBeCloseTo(Math.log(4) / Math.log(3), 12);
    expect(growCurve(KOCH, [0, 0, 1, 0], 50).rounds).toBeLessThan(9);
  });
  it('draws the same curve in a window as the whole construction does, and goes far deeper', () => {
    const whole = growCurve(KOCH, [0, 0, 1, 0], 6).points;
    const { runs } = curveInWindow(KOCH, { x: 0.5, y: 0.1, half: 2 }, 1.01 / 729);
    expect(runs).toHaveLength(1);
    expect(hausdorffDistance(runs[0], whole)).toBeLessThan(1e-9);
    const deep = curveInWindow(KOCH, { x: 1 / 3, y: 0, half: 1e-9 }, 1e-11);
    expect(deep.depth).toBeGreaterThan(20);
    expect(deep.complete).toBe(true);
    expect(deep.runs.flat().length).toBeGreaterThan(100);
  });
  it('folds paper', () => {
    expect([...dragonTurns(3)]).toEqual([1, 1, -1, 1, 1, -1, -1]);
    const p = dragonPoints(10, Math.PI / 2);
    // The ends of an n-times folded strip are 2^(n/2) apart.
    expect(Math.hypot(p[p.length - 2], p[p.length - 1])).toBeCloseTo(32, 9);
    const seen = new Set<string>();
    for (let k = 0; k + 3 < p.length; k += 2) {
      const e = [[p[k], p[k + 1]], [p[k + 2], p[k + 3]]].map((q) => q.map(Math.round).join(',')).sort().join(' ');
      expect(seen.has(e)).toBe(false);
      seen.add(e);
    }
  });
  it('cuts Cantor’s dust', () => {
    expect(cantorPieces(5)).toHaveLength(32);
    expect(cantorPieces(5).reduce((s, p) => s + p.to - p.from, 0)).toBeCloseTo((2 / 3) ** 5, 12);
    expect(inCantorSet(1, 4)).toMatchObject({ inside: true, digits: [0, 2], repeatFrom: 0 });
    expect(inCantorSet(1, 3).inside).toBe(true);
    expect(inCantorSet(2, 3).inside).toBe(true);
    expect(inCantorSet(1, 2).inside).toBe(false);
    expect(inCantorSet(4, 9).inside).toBe(false);
    expect(inCantorSet(7, 9).inside).toBe(true);
    expect(inCantorSet(0, 5).inside).toBe(true);
    expect(inCantorSet(1, 1).inside).toBe(true);
  });
});

describe('coastlines', () => {
  it('unpacks the Natural Earth points', () => {
    expect([...unpackPoints('CDkgB')]).toHaveLength(3);
    const gb = coast('great-britain');
    expect([gb.points[0], gb.points[1]]).toEqual([-3.323, 56.366]);
    expect(gb.points.length / 2).toBe(3705);
    // Full lengths found directly from the source file, to the nearest km, before rounding.
    const full = { 'great-britain': 7318, ireland: 3712, iceland: 5146, norway: 13266, sicily: 942, 'south-africa': 2981, 'spain-portugal': 1064 };
    for (const { id } of COAST_NAMES) {
      const s = toSpace(coast(id).points);
      let l = 0;
      for (let k = 3; k < s.length; k += 3) l += Math.hypot(s[k] - s[k - 3], s[k + 1] - s[k - 2], s[k + 2] - s[k - 1]);
      expect(Math.abs(l / full[id as keyof typeof full] - 1), id).toBeLessThan(0.004);
    }
  });
  it('walks dividers exactly on a straight line and a circle', () => {
    const line = Float64Array.from([0, 0, 0, 3, 0, 0, 10, 0, 0]);
    expect(walkDividers(line, 2)).toMatchObject({ steps: 5, length: 10 });
    expect(walkDividers(line, 4).length).toBeCloseTo(10, 12);
    const circle = Float64Array.from(Array.from({ length: 721 }, (_, k) => [Math.cos((k * Math.PI) / 360), Math.sin((k * Math.PI) / 360), 0]).flat());
    expect(walkDividers(circle, 2 * Math.sin(Math.PI / 12), true).length).toBeCloseTo(24 * Math.sin(Math.PI / 12), 2);
  });
  it('gives every step the same length, on a real coast', () => {
    const { points } = coast('sicily');
    const space = toSpace(points);
    const w = walkDividers(space, 20, true);
    const at = w.stops.slice(1).map((s) => toSpace(placeAt(points, s)));
    for (let k = 1; k < at.length; k++) expect(Math.hypot(at[k][0] - at[k - 1][0], at[k][1] - at[k - 1][1], at[k][2] - at[k - 1][2])).toBeCloseTo(20, 1);
    expect(walkDividers(space, 1e5, true).steps).toBeLessThan(1);
  });
  it('finds Norway rougher than Britain, and South Africa the smoothest', () => {
    const steps = [200, 126, 80, 50, 32, 20, 12.6];
    const D = (id: string) => {
      const c = coast(id);
      const s = toSpace(c.points);
      return dividerDimension(steps, steps.map((d) => meanLength(s, d, c.closed)))!.dimension;
    };
    const [no, gb, za] = [D('norway'), D('great-britain'), D('south-africa')];
    expect(no).toBeGreaterThan(gb);
    expect(gb).toBeGreaterThan(za);
    expect(gb).toBeGreaterThan(1.15);
    expect(gb).toBeLessThan(1.35);
    expect(za).toBeLessThan(1.06);
  });
  it('flattens to kilometres', () => {
    const f = flatten([0, 0, 1, 0, 1, 1]);
    expect(f[2] - f[0]).toBeCloseTo(111.19, 1);
  });
});

describe('L-systems', () => {
  const rulesOf = (id: string) => {
    const p = L_PRESETS.find((q) => q.id === id)!;
    const r = readRules(p.axiom, p.rules);
    if ('error' in r) throw new Error(r.error);
    return { p, r };
  };
  it('reads good rules and explains bad ones', () => {
    for (const { id } of L_PRESETS) expect(rulesOf(id).r.rules.size).toBeGreaterThan(0);
    expect(readRules('F', 'F → F−F')).toEqual({ axiom: 'F', rules: new Map([['F', 'F-F']]) });
    for (const [a, r] of [['', 'F=F'], ['F', 'FF=F'], ['F', 'F'], ['F', 'F=F=F'], ['F', 'F=F[+F'], ['F', 'F=]F['], ['F', 'F=2'], ['F]', 'F=F'], ['F', 'F=F\nF=G'], ['F', 'F=' + 'F'.repeat(200)], ['F', 'A=A,B=B,C=C,D=D,E=E,F=F,G=G,H=H,I=I']]) expect(readRules(a, r)).toHaveProperty('error');
  });
  it('reproduces Lindenmayer’s algae: Fibonacci lengths', () => {
    const rules: Rules = new Map([['A', 'AB'], ['B', 'A']]);
    expect(wordLengths('A', rules, 7)).toEqual([1, 2, 3, 5, 8, 13, 21, 34]);
    expect(rewrite('A', rules, 4).word).toBe('ABAABABA');
  });
  it('stops growth in time', () => {
    const r = readRules('F', 'F=' + 'F'.repeat(120));
    if ('error' in r) throw new Error();
    const out = rewrite(r.axiom, r.rules, 12);
    expect(out.rounds).toBe(2);
    expect(wordLengths(r.axiom, r.rules, 12)[12]).toBeGreaterThan(1e20);
  });
  it('closes the snowflake and visits every cell of the Hilbert square once', () => {
    const { p, r } = rulesOf('koch');
    const d = drawWord(rewrite(r.axiom, r.rules, 3).word, p.angle, p.heading);
    expect(d.strokes.length / 4).toBe(3 * 4 ** 3);
    expect(Math.hypot(d.strokes[d.strokes.length - 2], d.strokes[d.strokes.length - 1])).toBeLessThan(1e-9);
    const h = rulesOf('hilbert');
    const w = drawWord(rewrite(h.r.axiom, h.r.rules, 4).word, 90, 0);
    const cells = new Set(Array.from({ length: w.strokes.length / 4 }, (_, k) => `${Math.round(w.strokes[4 * k + 2])},${Math.round(w.strokes[4 * k + 3])}`));
    expect(cells.size).toBe(255);
    for (let i = 0; i < 256; i++) {
      const [x, y] = hilbertPoint(4, i);
      expect(hilbertIndex(4, x, y)).toBe(i);
      if (i) expect(Math.abs(x - hilbertPoint(4, i - 1)[0]) + Math.abs(y - hilbertPoint(4, i - 1)[1])).toBe(1);
    }
  });
});
