import { describe, expect, it } from 'vitest';
import { cantorFunction, fatCumulative, fatPieces, fatPoint, fromDigits, meetsCantor, meetsFat, piecesInWindow, removedInRound, splitIntoCantor, staircase, staircaseUnits } from '@/lib/measure-theory/cantor';
import { eventSpans, expectedCount, happenings, randomSigns, remainingSpread } from '@/lib/measure-theory/chance';
import { SHAPES, cantorMass, cheapestCover, dimensionOf, logPrice, quad, twoCopyDimension } from '@/lib/measure-theory/dimension';
import { dissect, isSimple, partWay, triangulate } from '@/lib/measure-theory/dissect';
import { circleOrbit, cycleLengths, inArc, meeting, order, power, returns, shuffle } from '@/lib/measure-theory/ergodic';
import { atomsOf, badCut, bell, everything, generated, lacking, outerMeasure, passing, patternAt, zones } from '@/lib/measure-theory/families';
import { frac, plus, readFraction, show, times, toNumber } from '@/lib/measure-theory/fraction';
import { LETTERS, ball, cellKey, gridBoundary, inverse, matrixOf, modFive, orbit, pieceSize, reduce, treeBoundary, treePoint, turn, wordCount, type Letter } from '@/lib/measure-theory/freegroup';
import { byHeight, byWidth, dirichlet, fatIndicator, preimage, roundDown, sampled, smallestDenominator, spikes, staircaseFunction, thomae } from '@/lib/measure-theory/functions';
import { FAMILIES, area, ceiling, ceilingArea, fatou } from '@/lib/measure-theory/limits';
import { common, coverFractions, coversUnit, endless, listFractions, member, totalLength, upTo, type EndlessFamily } from '@/lib/measure-theory/lines';
import { MODES, SEQUENCES, allowed, arrows, chain, counterexample, typewriter, type Setting } from '@/lib/measure-theory/modes';
import { conjugate, dot, farthest, gamma, inner, nearestOnLine, onBall, orthonormal, pBallVolume, pNorm, project } from '@/lib/measure-theory/norms';
import { ballSlice, ballVolume, bandShare, blockSum, land, simpson, sliceArea } from '@/lib/measure-theory/products';
import { seeded } from '@/lib/measure-theory/random';
import { discRegion, dustRegion, fatDustRegion, kochRegion, polygonRegion, rationalRegion, shoelace, tile, type Point } from '@/lib/measure-theory/regions';
import { averageOver, cantorSample, climb, density, dyadicMass, massBetween, mixtureMass, quantile, splitMass, variance } from '@/lib/measure-theory/spread';
import { chosenArcs, coveredBy, oddDigits, oddLength } from '@/lib/measure-theory/vitali';

describe('fractions', () => {
  it('adds, multiplies, reads and refuses', () => {
    expect(show(plus(frac(1, 3), frac(1, 6)))).toBe('1/2');
    expect(show(times(frac(-2, 3), frac(3, 4)))).toBe('−1/2');
    expect(show(readFraction('0.25').value!)).toBe('1/4');
    expect(readFraction('1/0').error).toBeTruthy();
    expect(readFraction('cat').error).toBeTruthy();
    expect(toNumber(frac(BigInt(1), BigInt(3) ** BigInt(400)) )).toBeCloseTo(3 ** -400, 200);
    expect(toNumber(frac(BigInt(3) ** BigInt(900) + BigInt(1), BigInt(3) ** BigInt(900)))).toBe(1);
  });
});

describe('Cantor sets', () => {
  it('knows which fractions survive', () => {
    expect(removedInRound(frac(1, 4))).toBe(0);
    expect(removedInRound(frac(1, 3))).toBe(0);
    expect(removedInRound(frac(1, 2))).toBe(1);
    expect(removedInRound(frac(1, 5))).toBe(2);
  });
  it('rounds the staircase down to any number of binary places', () => {
    for (const [n, d] of [[0, 1], [1, 4], [1, 3], [1, 2], [7, 9], [1, 13], [50, 81], [1, 1]] as const) for (const digits of [1, 8, 90]) {
      const exact = staircase(frac(n, d))!;
      expect(staircaseUnits(frac(n, d), digits), `${n}/${d} to ${digits} places`).toBe((exact.n << BigInt(digits)) / exact.d);
    }
  });
  it('climbs the staircase exactly', () => {
    expect(show(staircase(frac(1, 4))!)).toBe('1/3');
    expect(show(staircase(frac(1, 2))!)).toBe('1/2');
    expect(show(staircase(frac(1, 3))!)).toBe('1/2');
    expect(show(staircase(frac(1, 13))!)).toBe('1/7');
    const rand = seeded(3);
    for (let i = 0; i < 60; i++) {
      const x = frac(Math.floor(rand() * 500), 499 + Math.floor(rand() * 400));
      if (x.n > x.d) continue;
      expect(cantorFunction(toNumber(x))).toBeCloseTo(toNumber(staircase(x)!), 6);
    }
  });
  it('shows the same picture in a window three times smaller at the end', () => {
    const whole = piecesInWindow(frac(0), frac(1), 5);
    const deep = piecesInWindow(frac(0), frac(BigInt(1), BigInt(3) ** BigInt(50)), 55);
    expect(deep.kept.map((p) => p.a.toFixed(9))).toEqual(whole.kept.map((p) => p.a.toFixed(9)));
  });
  it('writes any number from 0 to 2 as a sum of two of its points', () => {
    for (const s of [frac(1), frac(7, 5), frac(1, 9), frac(2), frac(0)]) {
      const { x, y } = splitIntoCantor(s);
      expect(fromDigits(x, 3) + fromDigits(y, 3)).toBeCloseTo(toNumber(s), 12);
    }
  });
  it('keeps the chosen measure in the fat ones', () => {
    for (const m of [0, 0.3, 0.9]) {
      expect(totalLength(fatPieces(m, 10))).toBeCloseTo(m + (1 - m) * 2 ** -10, 9);
      expect(fatCumulative(m, 1)).toBeCloseTo(m, 12);
      expect(fatCumulative(m, 0.5)).toBeCloseTo(m / 2, 12);
      const x = fatPoint(m, [0, 1, 1, 0, 1]);
      expect(meetsFat(m, x, x + 1e-9)).toBe(true);
    }
    expect(meetsFat(0.5, 0.49, 0.51)).toBe(false);
    expect(meetsCantor(0.4, 0.6)).toBe(false);
    expect(meetsCantor(0.25, 0.25001)).toBe(true);
  });
});

describe('measuring regions', () => {
  it('traps the exact area at every level', () => {
    const square: Point[] = [[0.2, 0.2], [0.8, 0.3], [0.6, 0.9]];
    for (const [r, level] of [[discRegion(0.5, 0.5, 0.4), 9], [kochRegion(), 8], [polygonRegion(square, Math.abs(shoelace(square))), 9], [fatDustRegion(0.8), 7], [dustRegion, 7]] as const) {
      let last = 1;
      for (let k = 1; k <= level; k++) {
        const t = tile(r, k);
        expect(t.lower).toBeLessThanOrEqual(r.area! + 1e-12);
        expect(t.upper).toBeGreaterThanOrEqual(r.area! - 1e-12);
        expect(t.upper).toBeLessThanOrEqual(last + 1e-12);
        last = t.upper;
      }
    }
    expect(tile(discRegion(0.5, 0.5, 0.4), 9).upper - tile(discRegion(0.5, 0.5, 0.4), 9).lower).toBeLessThan(0.01);
  });
  it('leaves a box undecided when it only touches the border, or misses it by less than rounding', () => {
    const quarter: Point[] = [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]];
    expect(polygonRegion(quarter).classify(0.5, 0.5, 0.25)).toBe(0);
    expect(polygonRegion(quarter).classify(0.5 + 1e-14, 0.1, 0.25)).toBe(0);
    expect(discRegion(0.5, 0.5, 0.25).classify(0.75 + 1e-14, 0.4, 0.2)).toBe(0);
  });
  it('never decides the fractions or the insides of dust', () => {
    expect(tile(rationalRegion, 6)).toMatchObject({ lower: 0, upper: 1 });
    expect(tile(fatDustRegion(0.8), 7).lower).toBe(0);
  });
  it('cuts polygons into a square of the same area', () => {
    const l: Point[] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 3], [0, 3]];
    expect(isSimple(l)).toBe(true);
    expect(isSimple([[0, 0], [1, 1], [1, 0], [0, 1]])).toBe(false);
    // Two sides of an arrow lie on one line without touching.
    expect(isSimple([[0, 1], [2, 1], [2, 0], [4, 2], [2, 4], [2, 3], [0, 3]])).toBe(true);
    expect(triangulate(l)).toHaveLength(4);
    const { pieces, side } = dissect(l);
    expect(side).toBeCloseTo(2, 12);
    const sum = pieces.reduce((s, p) => s + Math.abs(shoelace(p.to)), 0);
    expect(sum).toBeCloseTo(4, 9);
    for (const p of pieces) {
      expect(Math.abs(shoelace(p.from))).toBeCloseTo(Math.abs(shoelace(p.to)), 9);
      for (const [x, y] of p.to) {
        expect(Math.min(x, y)).toBeGreaterThan(-1e-9);
        expect(Math.max(x, y)).toBeLessThan(2 + 1e-9);
      }
      partWay(p, 1, [0, 0]).forEach(([x, y], i) => {
        expect(x).toBeCloseTo(p.to[i][0], 9);
        expect(y).toBeCloseTo(p.to[i][1], 9);
      });
    }
  });
});

describe('sets on a line', () => {
  it('lists and covers the fractions within budget', () => {
    expect(listFractions(7)).toEqual([[0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);
    const c = coverFractions(0.1, 500);
    expect(c.covered).toBeLessThan(c.spent);
    expect(c.spent + c.left).toBeCloseTo(0.1, 12);
  });
  it('needs more than length 1 to cover the unit interval', () => {
    expect(coversUnit([[-0.1, 0.5], [0.5, 1.1]])).toBe(false);
    expect(coversUnit([[-0.1, 0.51], [0.5, 1.1]])).toBe(true);
    expect(common([[0, 1], [2, 3]], [[0.5, 2.5]])).toEqual([[0.5, 1], [2, 2.5]]);
  });
  it('decides the ends of endless unions and intersections', () => {
    const open: EndlessFamily = { a: 0, b: 1, step: 0.3, left: 1, right: -1, closed: true, join: 'union' };
    expect(endless(open)).toEqual({ from: 0, to: 1, hasFrom: false, hasTo: false });
    expect(endless({ ...open, left: -1, right: 1, closed: false, join: 'intersection' })).toEqual({ from: 0, to: 1, hasFrom: true, hasTo: true });
    expect(member(open, 3)[1]).toBeCloseTo(0.9, 12);
    expect(upTo(open, 3).from).toBeCloseTo(0.1);
  });
});

describe('families of sets', () => {
  it('generates sigma-algebras that lack nothing', () => {
    expect(generated(4, [0b0011, 0b0110])).toHaveLength(16);
    expect(generated(4, [0b0011])).toEqual([0, 3, 12, 15]);
    for (const g of [[], [1], [5, 6], [3, 5, 9]]) expect(lacking(4, new Set(generated(4, g)))).toEqual([]);
    expect(lacking(3, new Set([1])).map((l) => l.set).sort()).toEqual([0, 6]);
    expect(atomsOf(5, [0b11100])).toEqual([0b00011, 0b11100]);
  });
  it('counts them by Bell numbers', () => {
    expect([0, 1, 2, 3, 4, 5].map(bell)).toEqual([1, 1, 2, 5, 15, 52]);
    // Every family on three points that lacks nothing.
    let n = 0;
    for (let f = 0; f < 256; f++) if (!lacking(3, new Set([0, 1, 2, 3, 4, 5, 6, 7].filter((s) => (f >> s) & 1))).length) n++;
    expect(n).toBe(5);
  });
  it('makes outer measures whose passing sets form a sigma-algebra on which it adds up', () => {
    const rand = seeded(8);
    for (let k = 0; k < 60; k++) {
      const prices = new Map<number, number>([[7, 1 + rand()]]);
      for (let t = 1; t < 7; t++) if (rand() < 0.7) prices.set(t, Math.round(rand() * 8) / 4);
      const mu = outerMeasure(3, prices);
      for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
        expect(mu[a | b]).toBeLessThanOrEqual(mu[a] + mu[b] + 1e-9);
        if ((a & b) === a) expect(mu[a]).toBeLessThanOrEqual(mu[b] + 1e-9);
      }
      const good = passing(mu);
      expect(lacking(3, new Set(good))).toEqual([]);
      for (const a of good) for (const b of good) if (!(a & b)) expect(mu[a | b]).toBeCloseTo(mu[a] + mu[b], 9);
    }
    // One tile for everything: only the trivial sets pass.
    expect(passing(outerMeasure(3, new Map([[7, 1]])))).toEqual([0, 7]);
    expect(badCut(outerMeasure(3, new Map([[7, 1]])), 1)!.excess).toBeCloseTo(1);
    expect(everything(3)).toBe(7);
  });
  it('finds the zones of overlapping circles', () => {
    const three = [{ x: 0, y: 0, r: 1 }, { x: 1, y: 0, r: 1 }, { x: 0.5, y: 0.8, r: 1 }];
    expect(zones(three)).toHaveLength(8);
    expect(zones([{ x: 0, y: 0, r: 1 }, { x: 0, y: 0, r: 0.3 }]).map((z) => z.pattern)).toEqual([0, 1, 3]);
    expect(zones([])).toHaveLength(1);
    const rand = seeded(5);
    for (let k = 0; k < 20; k++) {
      const cs = Array.from({ length: 4 }, () => ({ x: rand(), y: rand(), r: 0.15 + 0.3 * rand() }));
      const known = new Set(zones(cs).map((z) => z.pattern));
      for (let i = 0; i < 4000; i++) expect(known.has(patternAt(cs, 2 * rand() - 0.5, 2 * rand() - 0.5))).toBe(true);
    }
  });
});

describe('the free group', () => {
  const b6 = ball(6);
  it('has the right number of words', () => {
    expect(b6.words).toHaveLength(wordCount(6));
    for (const l of LETTERS) expect(b6.words.filter((w) => w[0] === l)).toHaveLength(pieceSize(6));
    expect(reduce([0, 2, 3, 1, 0])).toEqual([0]);
  });
  it('is free: no word but the empty one is the identity', () => {
    for (const w of b6.words.slice(1)) expect(modFive(matrixOf(w)).some((v) => v !== 0)).toBe(true);
    // The matrix and its inverse cancel to 25 times the identity, which is 0 modulo 5.
    expect(modFive(matrixOf([0, 1])).every((v) => v === 0)).toBe(true);
  });
  it('agrees with exact matrices about where points go', () => {
    const p = [0.3, 0.5, Math.sqrt(1 - 0.34)] as const;
    const at = orbit(b6, p);
    for (const i of [1, 7, 100, 900]) {
      const m = matrixOf(b6.words[i]).map((v) => Number(v) / 5 ** b6.words[i].length);
      for (let r = 0; r < 3; r++) expect(at[i][r]).toBeCloseTo(m[3 * r] * p[0] + m[3 * r + 1] * p[1] + m[3 * r + 2] * p[2], 10);
    }
    expect(turn(1, turn(0, p))[0]).toBeCloseTo(p[0], 12);
  });
  it('swells one piece to three when it is turned', () => {
    for (const l of LETTERS) {
      const moved = b6.words.filter((w) => w[0] === inverse(l)).map((w) => reduce([l, ...w]));
      expect(moved.some((w) => w[0] === l)).toBe(false);
      // Every shorter word that does not start with l turns up.
      expect(new Set(moved.map((w) => w.join('')))).toEqual(new Set(ball(5).words.filter((w) => w[0] !== l).map((w) => w.join(''))));
    }
  });
  it('has long edges in the tree and short ones in the grid', () => {
    const grid = new Set<string>();
    for (let x = 0; x < 10; x++) for (let y = 0; y < 10; y++) grid.add(cellKey(x, y));
    expect(gridBoundary(grid)).toBe(40);
    for (const d of [1, 3, 5]) expect(treeBoundary(ball(d).words)).toBe(2 * wordCount(d) + 2);
    const some: Letter[][] = [[], [0], [0, 2], [3]];
    expect(treeBoundary(some)).toBe(2 * 4 + 2);
    expect(treePoint([0, 2])).toEqual([1, 0.5]);
  });
});

describe('two ways to integrate', () => {
  it('squeezes the tame ones from both sides', () => {
    for (const f of [sampled((x) => x * x)!, staircaseFunction, sampled((x) => Math.sin(6 * x))!]) for (const n of [4, 16, 64]) for (const s of [byWidth(f, n), byHeight(f, n)]) {
      expect(s.lower).toBeLessThanOrEqual(f.integral! + 1e-9);
      expect(s.upper).toBeGreaterThanOrEqual(f.integral! - 1e-9);
    }
    expect(sampled((x) => 1 / (x - x))).toBeNull();
    // Infinite at the end of a cell only, where the middles would not see it.
    expect(sampled((x) => 1 / x)).toBeNull();
    expect(sampled((x) => Math.log(x))).toBeNull();
    expect(sampled((x) => Math.sin(x) / x)).not.toBeNull();
    expect(sampled((x) => x * x)!.integral).toBeCloseTo(1 / 3, 7);
    expect(byHeight(sampled(() => 2)!, 8)).toMatchObject({ lower: 2, upper: 2 });
  });
  it('fails by width and works by height for the fractions', () => {
    for (const n of [1, 10, 100]) {
      expect(byWidth(dirichlet, n)).toMatchObject({ lower: 0, upper: 1 });
      expect(byHeight(dirichlet, n)).toMatchObject({ lower: 0, upper: 0 });
    }
  });
  it('sends Thomae’s upper sums to 0', () => {
    expect(smallestDenominator(0.4, 0.41)).toBe(5);
    expect(smallestDenominator(1 / 3, 0.34)).toBe(3);
    // Strips 0–0.1 … 0.9–1 hold 0, 1/5, 1/4, 1/3, 1/2, 1/2, 2/3, 3/4, 4/5 and 1.
    expect(byWidth(thomae, 10).upper).toBeCloseTo((1 + 1 / 5 + 1 / 4 + 1 / 3 + 1 / 2) / 5, 12);
    expect(byWidth(thomae, 1000).upper).toBeLessThan(byWidth(thomae, 100).upper);
    expect(byWidth(thomae, 1000).upper).toBeLessThan(0.08);
  });
  it('leaves a gap of m on a fat Cantor set', () => {
    const s = byWidth(fatIndicator(0.5), 4 ** 5);
    expect(s.lower).toBe(0);
    expect(s.upper).toBeGreaterThan(0.5);
    expect(byHeight(fatIndicator(0.5), 7).lower).toBeCloseTo(0.5, 12);
  });
  it('adds up the endless spikes to 1', () => {
    expect(byWidth(spikes, 50).upper).toBe(Infinity);
    for (const n of [6, 24, 96]) {
      const s = byHeight(spikes, n);
      expect(s.lower).toBeLessThanOrEqual(1 + 1e-12);
      expect(s.upper).toBeGreaterThanOrEqual(1 - 1e-12);
    }
    expect(byHeight(spikes, 96).upper - byHeight(spikes, 96).lower).toBeLessThan(0.1);
    expect(spikes.at(0.5)).toBe(2);
    expect(spikes.at(0.76)).toBe(0);
  });
  it('rounds down within 2^−n and finds preimages', () => {
    expect(roundDown(0.7, 2)).toBe(0.5);
    expect(roundDown(9, 2)).toBe(2);
    const p = preimage((x) => x * x, 0.25, 0.49);
    expect(p[0][0]).toBeCloseTo(0.5, 9);
    expect(p[0][1]).toBeCloseTo(0.7, 9);
    expect(preimage(() => 0.3, 0, 1)).toEqual([[0, 1]]);
  });
});

describe('limits', () => {
  const settings: Setting[] = ['any', 'finite', 'dominated'];
  it('has a chain or a counterexample for every pair of modes, never both', () => {
    for (const s of settings) for (const a of MODES) for (const b of MODES) {
      if (a === b) continue;
      expect(!!chain(s, a, b), `${s}: ${a} to ${b}`).toBe(!counterexample(s, a, b));
    }
  });
  it('describes each sequence rightly', () => {
    for (const q of SEQUENCES) {
      // The hammer's integrals and the typewriter's points are read at the ends of long rows.
      const far = [2 ** 16, 2 ** 16 + 777, 2 ** 17 - 1];
      const small = (f: (n: number) => number) => far.every((n) => f(n) < 0.1);
      expect(small((n) => q.sup(n)), q.id).toBe(q.tends.includes('uniform'));
      expect(small((n) => q.mean(n)), q.id).toBe(q.tends.includes('mean'));
      expect(small((n) => q.square(n)), q.id).toBe(q.tends.includes('square'));
      expect(small((n) => q.above(n, 0.01)), q.id).toBe(q.tends.includes('measure'));
      for (const [a, b] of arrows('any')) if (q.tends.includes(a)) expect(q.tends, q.id).toContain(b);
      for (const s of settings) if (allowed(q, s)) for (const [a, b] of arrows(s)) if (q.tends.includes(a)) expect(q.tends, `${q.id} ${s}`).toContain(b);
      for (const n of [3, 10]) {
        const top = q.finite ? 1 : n + 2;
        const N = 60000;
        let [m, sq] = [0, 0];
        for (let i = 0; i < N; i++) {
          const y = q.value(n, ((i + 0.5) / N) * top);
          m += (y * top) / N;
          sq += (y * y * top) / N;
        }
        expect(m).toBeCloseTo(q.mean(n), 2);
        expect(Math.sqrt(sq)).toBeCloseTo(q.square(n), 1);
      }
    }
    expect(typewriter(6)).toEqual({ row: 2, col: 2, from: 0.5, width: 0.25 });
  });
  it('prices the ceiling over escaping blocks', () => {
    expect(area({ a: 1, b: 1 }, 50)).toBeCloseTo(1);
    for (const e of [{ a: 0.5, b: 1 }, { a: -1.5, b: -0.5 }, { a: 0.4, b: 1.6 }]) {
      const total = simpson((u) => ceiling(e, Math.exp(u)) * Math.exp(u), -60, 0, 4000) + simpson((u) => ceiling(e, Math.exp(u)) * Math.exp(u), 1e-9, 60, 4000);
      expect(total).toBeCloseTo(ceilingArea(e), 2);
      for (const n of [1, 5, 30]) for (const x of [0.01, 0.4, 3]) expect(x < n ** -e.b ? n ** e.a : 0).toBeLessThanOrEqual(ceiling(e, x) + 1e-9);
    }
    expect(ceilingArea({ a: 1, b: 1 })).toBe(Infinity);
  });
  it('obeys Fatou on any cells', () => {
    const rand = seeded(2);
    for (let k = 0; k < 100; k++) {
      const f = fatou(Array.from({ length: 3 }, () => Array.from({ length: 6 }, () => rand())));
      expect(f.inside).toBeLessThanOrEqual(f.outside);
      expect(f.above).toBeGreaterThanOrEqual(f.aboveOutside);
    }
  });
  it('keeps every spike inside its window and under its least ceiling', () => {
    const f = FAMILIES.dominated.dropped;
    for (let n = 1; n <= 32; n++) {
      expect(f.range(n)[1]).toBeGreaterThan(n);
      expect(FAMILIES.fatou.dropped.range(n)[0]).toBeLessThan(-n);
      for (const x of [0.03, 0.2, 0.49, 0.9]) expect(f.value(n, x)).toBeLessThanOrEqual(f.leastCeiling!(x));
    }
  });
  it('states the integrals of the example families', () => {
    for (const f of Object.values(FAMILIES).flatMap((v) => [v.kept, v.dropped])) for (const n of [2, 5]) {
      if (!Number.isFinite(f.integral(n))) continue;
      expect(simpson((x) => f.value(n, x + 1e-9), 0, 1, 40000)).toBeCloseTo(f.integral(n), 2);
    }
  });
});

describe('spreading mass', () => {
  it('measures intervals by an increasing function with jumps', () => {
    const c = { rises: [0.2, 0.3], jumps: [{ at: 0.5, size: 0.5 }] };
    expect(climb(c, 1)).toBeCloseTo(1);
    expect(massBetween(c, 0.5, 0.5)).toBeCloseTo(0.5);
    expect(massBetween(c, 0, 0.25)).toBeCloseTo(0.1);
    expect(quantile((x) => climb(c, x), 0.5)).toBeCloseTo(0.5, 9);
  });
  it('splits consistently at every level', () => {
    const s = { first: [0.3, 0.6, 0.5, 0.2, 0.7, 0.9, 0.4], rest: 0.35 };
    for (const k of [1, 4, 8]) {
      let sum = 0;
      for (let i = 0; i < 2 ** k; i++) {
        expect(splitMass(s, i / 2 ** k)).toBeCloseTo(sum, 10);
        sum += dyadicMass(s, k, i);
      }
      expect(sum).toBeCloseTo(1, 12);
    }
    expect(splitMass({ first: Array(7).fill(0.5), rest: 0.5 }, 0.377)).toBeCloseTo(0.377, 10);
  });
  it('mixes three kinds of measure', () => {
    const m = { smooth: 0.5, cantor: 0.3, atom: 0.2, at: 0.5 };
    expect(mixtureMass(m, 0, 1).total).toBeCloseTo(1, 12);
    expect(mixtureMass(m, 0.25 - 1e-5, 0.25 + 1e-5).smooth / 2e-5).toBeCloseTo(0.5 * density(0.25), 5);
    const rand = seeded(4);
    const xs = Array.from({ length: 4000 }, () => cantorSample(rand));
    expect(xs.filter((x) => x < 0.3).length / 4000).toBeCloseTo(cantorFunction(0.3), 1);
    expect(xs.some((x) => x > 0.334 && x < 0.666)).toBe(false);
  });
  it('averages over cells, which splits the variance', () => {
    const rand = seeded(6);
    const v = Array.from({ length: 64 }, () => rand());
    const cells = v.map((_, i) => i >> 3);
    const g = averageOver(v, cells);
    expect(variance(v)).toBeCloseTo(variance(g) + variance(v.map((x, i) => x - g[i])), 12);
    const coarse = v.map((_, i) => i >> 4);
    averageOver(g, coarse).forEach((x, i) => expect(x).toBeCloseTo(averageOver(v, coarse)[i], 12));
  });
});

describe('products', () => {
  it('has a ledger whose total depends on the shape of the block', () => {
    expect([blockSum(5, 5), blockSum(5, 6), blockSum(5, 9), blockSum(8, 3)]).toEqual([1, 0, 0, 1]);
  });
  it('gives one volume in both orders', () => {
    const f = (x: number, y: number) => land([{ x: 0.3, y: 0.6, height: 1, spread: 0.2 }, { x: 0.8, y: 0.2, height: 0.5, spread: 0.1 }], x, y);
    expect(simpson((t) => sliceArea(f, t, 'x'), 0, 1)).toBeCloseTo(simpson((t) => sliceArea(f, t, 'y'), 0, 1), 9);
  });
  it('knows the volumes of balls', () => {
    expect(ballVolume(2)).toBeCloseTo(Math.PI, 10);
    expect(ballVolume(3)).toBeCloseTo((4 / 3) * Math.PI, 10);
    expect(ballVolume(0)).toBeCloseTo(1, 10);
    for (const n of [3, 5, 8]) expect(simpson((t) => ballSlice(n, t), -1, 1, 2000)).toBeCloseTo(ballVolume(n), 4);
    expect(gamma(5)).toBeCloseTo(24, 9);
    expect(bandShare(1, 0.01)).toBeCloseTo(0.01, 9);
    expect(bandShare(3, 0.3)).toBeCloseTo((3 * 0.3 - 0.3 ** 3) / 2, 9);
    for (const n of [1, 2, 7, 30]) expect(bandShare(n, 1)).toBeCloseTo(1, 12);
  });
});

describe('norms', () => {
  it('meets Hölder with equality at the farthest point', () => {
    const rand = seeded(9);
    for (const p of [1, 1.3, 2, 3.5, 12, Infinity]) {
      const q = conjugate(p);
      for (let k = 0; k < 40; k++) {
        const u = [2 * rand() - 1, 2 * rand() - 1];
        const x = farthest(u, p);
        expect(pNorm(x, p)).toBeCloseTo(1, 9);
        expect(dot(u, x)).toBeCloseTo(pNorm(u, q), 9);
        const y = onBall(6.3 * rand(), p);
        expect(dot(u, y)).toBeLessThanOrEqual(pNorm(u, q) + 1e-9);
      }
    }
    // Below 1 the best corner is still an axis point, although the ball is not convex.
    for (let t = 0; t < 6; t += 0.1) expect(dot([0.8, 0.5], onBall(t, 0.5))).toBeLessThanOrEqual(0.8 + 1e-9);
  });
  it('knows the volumes of the balls', () => {
    expect(pBallVolume(2, 2)).toBeCloseTo(Math.PI, 9);
    expect(pBallVolume(3, 1)).toBeCloseTo(4 / 3, 9);
    expect(pBallVolume(3, Infinity)).toBe(8);
  });
  it('bounds a product cell by cell, with an average that is Hölder’s bound', () => {
    const [f, g] = [[0.2, 0.9, 0.5, 0], [0.7, 0.1, 1, 0.4]];
    for (const p of [1.2, 2, 5]) {
      const q = conjugate(p);
      const [sf, sg] = [pNorm(f, p, 0.25), pNorm(g, q, 0.25)];
      const young = f.map((v, i) => sf * sg * ((v / sf) ** p / p + (g[i] / sg) ** q / q));
      young.forEach((b, i) => expect(f[i] * g[i]).toBeLessThanOrEqual(b + 1e-12));
      expect(young.reduce((s, b) => s + b / 4, 0)).toBeCloseTo(sf * sg, 12);
    }
  });
  it('drops a perpendicular when p is 2', () => {
    const { t, distance } = nearestOnLine([1, 2], [2, 1], 2);
    expect(t).toBeCloseTo(4 / 5, 6);
    expect(distance).toBeCloseTo(3 / Math.sqrt(5), 9);
  });
  it('projects onto orthonormal functions', () => {
    const f = Float64Array.from({ length: 240 }, (_, i) => Math.exp(i / 240) + (i > 100 ? 1 : 0));
    for (const kind of ['polynomials', 'waves', 'steps'] as const) {
      const e = orthonormal(kind, 8, 240);
      expect(e).toHaveLength(8);
      e.forEach((u, i) => e.forEach((v, j) => expect(inner(u, v)).toBeCloseTo(i === j ? 1 : 0, 9)));
      const { shadow, parts } = project(f, e);
      const rest = f.map((y, i) => y - shadow[i]);
      for (const u of e) expect(inner(rest, u)).toBeCloseTo(0, 9);
      expect(inner(f, f)).toBeCloseTo(parts.reduce((s, c) => s + c * c, 0) + inner(rest, rest), 9);
    }
  });
});

describe('dimension', () => {
  it('has a steady price exactly at the dimension', () => {
    for (const o of SHAPES) {
      const s = dimensionOf(o);
      expect(logPrice(o, 30, s)).toBeCloseTo(logPrice(o, 0, s), 9);
      expect(logPrice(o, 300, s - 0.1)).toBeGreaterThan(5);
      expect(logPrice(o, 300, s + 0.1)).toBeLessThan(-5);
    }
  });
  it('finds covers no dearer than any single size of box', () => {
    const levels = 6;
    const N = 64;
    const mask = Array.from({ length: N * N }, (_, i) => (i % N === Math.floor(i / N) || (i % N > 40 && i / N > 40) ? 1 : 0));
    const q = quad(mask, levels);
    for (const s of [0, 0.6, 1, 1.5, 2]) {
      const { cost, boxes } = cheapestCover(q, s);
      expect(boxes.reduce((t, b) => t + b[2] ** s, 0)).toBeCloseTo(cost, 9);
      for (let k = 0; k <= levels; k++) expect(cost).toBeLessThanOrEqual(q.ink[k].filter((v) => v).length * 2 ** (-k * s) + 1e-9);
      mask.forEach((v, i) => {
        if (v && i % 37 === 0) expect(boxes.some(([x, y, h]) => (i % N) / N >= x && (i % N) / N < x + h && Math.floor(i / N) / N >= y && Math.floor(i / N) / N < y + h)).toBe(true);
      });
    }
    expect(cheapestCover(q, 2).cost).toBeCloseTo(mask.filter(Boolean).length / N ** 2, 9);
    expect(cheapestCover(q, 0).cost).toBe(1);
    expect(cheapestCover(quad(mask.map(() => 0), levels), 1)).toEqual({ cost: 0, boxes: [] });
  });
  it('spreads mass in step with size', () => {
    expect(twoCopyDimension(1 / 3, 1 / 3)).toBeCloseTo(Math.log(2) / Math.log(3), 10);
    expect(cantorMass(1 / 3, 1 / 3, 0, 0.3)).toBeCloseTo(cantorFunction(0.3), 9);
    const s = twoCopyDimension(0.25, 0.5);
    expect(cantorMass(0.25, 0.5, 0, 0.25)).toBeCloseTo(0.25 ** s, 9);
    expect(cantorMass(0.25, 0.5, 0, 1)).toBeCloseTo(1, 9);
  });
});

describe('chance', () => {
  it('turns coin events into lengths', () => {
    expect(eventSpans(3, (d) => d[0] === 1)).toEqual([[0.5, 1]]);
    expect(totalLength(eventSpans(10, (d) => d.reduce((s, v) => s + v, 0) === 5))).toBeCloseTo(252 / 1024, 12);
  });
  it('counts happenings about as often as it should', () => {
    let n = 0;
    for (let seed = 0; seed < 200; seed++) n += happenings(seed, 1, 1, 500).length;
    expect(n / 200).toBeCloseTo(expectedCount(1, 1, 1, 500), 0);
  });
  it('settles random signs when the squares have a finite sum', () => {
    const at = [4000, 8000];
    let [fast, slow] = [0, 0];
    for (let seed = 1; seed <= 100; seed++) {
      const [a, b] = randomSigns(seed, 1, at);
      const [c, d] = randomSigns(seed, 0.3, at);
      fast += (b - a) ** 2 / 100;
      slow += (d - c) ** 2 / 100;
    }
    expect(Math.sqrt(fast)).toBeLessThan(0.03);
    expect(Math.sqrt(slow) / remainingSpread(0.3, 4000, 8000)).toBeCloseTo(1, 0);
  });
});

describe('repeating a map', () => {
  it('shuffles without losing a cell and comes home after its order', () => {
    for (const kind of ['cat', 'baker', 'shift', 'shear'] as const) for (const N of [8, 30, 64]) {
      const to = shuffle(kind, N);
      expect(new Set(to).size).toBe(N * N);
      const n = order(to);
      if (n < BigInt(100000)) expect(power(to, Number(n)).every((v, i) => v === i)).toBe(true);
      const cells = [...cycleLengths(to)].reduce((s, [l, c]) => s + l * c, 0);
      expect(cells).toBe(N * N);
    }
  });
  it('matches the known periods of the cat map, never above 3N', () => {
    expect([2, 3, 5, 10, 101, 124, 150].map((N) => Number(order(shuffle('cat', N))))).toEqual([3, 4, 10, 30, 25, 15, 300]);
    for (let N = 2; N < 60; N++) expect(Number(order(shuffle('cat', N)))).toBeLessThanOrEqual(3 * N);
  });
  it('obeys Kac’s lemma exactly', () => {
    const to = shuffle('cat', 20);
    const A = Uint8Array.from({ length: 400 }, (_, i) => (i % 20 < 5 && i < 100 ? 1 : 0));
    const r = returns(to, A);
    const met = new Set<number>();
    A.forEach((v, i) => {
      if (v) for (let j = i, k = 0; k === 0 || j !== i; j = to[j], k++) met.add(j);
    });
    expect(r.reached).toBe(met.size);
    expect(r.mean).toBeCloseTo(met.size / 25, 12);
    expect(meeting(power(to, 0), A, A)).toBe(25 / 400);
  });
  it('fills the circle evenly, except by turns through a fraction', () => {
    const golden = (Math.sqrt(5) - 1) / 2;
    const share = (o: Float64Array) => o.filter((x) => inArc(x, 0.9, 0.3)).length / o.length;
    expect(share(circleOrbit('turn', golden, 20000, 1))).toBeCloseTo(0.3, 3);
    expect(share(circleOrbit('double', 0, 40000, 1))).toBeCloseTo(0.3, 1);
    expect(new Set([...circleOrbit('turn', 0.25, 100, 1)].map((x) => x.toFixed(6))).size).toBe(4);
    const d = circleOrbit('double', 0, 200, 2);
    for (let i = 0; i < 199; i++) expect(Math.abs(((2 * d[i]) % 1) - d[i + 1])).toBeLessThan(1e-9);
  });
});

describe('choosing one point from every class', () => {
  it('tiles the circle with turned copies, whatever the choice', () => {
    const rand = seeded(7);
    for (const N of [1, 5, 12]) {
      const choice = Array.from({ length: 16 }, () => Math.floor(rand() * N));
      expect(chosenArcs(choice, N).reduce((s, [a, b]) => s + b - a, 0)).toBeCloseTo(1 / N, 12);
      for (let k = 0; k < 50; k++) expect(coveredBy(choice, N, rand())).toHaveLength(1);
    }
  });
  it('is odd on half of every stretch that the digits can see', () => {
    for (const n of [1, 3, 7]) for (const x of [0.2, 0.55, 0.9]) {
      const M = 20000;
      let c = 0;
      for (let i = 0; i < M; i++) if (oddDigits(((i + 0.5) / M) * x, n)) c++;
      expect(oddLength(x, n)).toBeCloseTo((c / M) * x, 3);
    }
    expect(oddLength(0.75, 6) - oddLength(0.5, 6)).toBeCloseTo(0.125, 12);
  });
});
