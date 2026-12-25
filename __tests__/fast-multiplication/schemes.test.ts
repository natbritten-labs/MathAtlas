import { describe, expect, it } from 'vitest';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { FlipWalk, bitCorrect, bitSchoolbook, flip, sharedPairs, split, toScheme } from '@/lib/fast-multiplication/flips';
import { ORDINARY, STRASSEN_METHOD, WINOGRAD_METHOD, bestDepth, countWork, firstWin, methodFrom, oneStepCrossover, randomMatrix, runScheme } from '@/lib/fast-multiplication/run';
import { STRASSEN, WINOGRAD, applyScheme, changeBasis, exponentOf, flipOver, inverse2, isCorrect, multiply, nest, plainAdditions, rankOf, rotate, schoolbookScheme, wrongEntries } from '@/lib/fast-multiplication/scheme';
import { ANSWERS, PAIRS, PRODUCTS, basisFrom, dimension, pairAt, tryExtras } from '@/lib/fast-multiplication/six';

describe('schemes', () => {
  it('checks the classical ones exactly', () => {
    for (const s of [STRASSEN, WINOGRAD, schoolbookScheme(2, 3, 4), schoolbookScheme(1, 1, 1)]) expect(wrongEntries(s)).toEqual([]);
    expect(plainAdditions(STRASSEN)).toBe(18);
    expect(plainAdditions(schoolbookScheme(3, 3, 3))).toBe(18);
  });
  it('notices any single changed coefficient', () => {
    for (const part of ['u', 'v', 'w'] as const)
      for (let k = 0; k < 7; k++)
        for (let i = 0; i < 4; i++) {
          const bad = { ...STRASSEN, [part]: STRASSEN[part].map((r, a) => r.map((x, b) => (a === k && b === i ? x + 1 : x))) };
          expect(isCorrect(bad)).toBe(false);
        }
  });
  it('verifies every bundled scheme, including the ones over other fields', () => {
    const all = publishedSchemes();
    expect(all).toHaveLength(17);
    for (const { id, scheme, products, note } of all) {
      expect(rankOf(scheme), id).toBe(products);
      expect(wrongEntries(scheme), id).toEqual([]);
      expect(note, id).not.toBe('');
    }
    const mod2 = all.find((s) => s.id === '4×4×4:47')!.scheme;
    expect(isCorrect({ ...mod2, mod2: undefined })).toBe(false);
  });
  it('multiplies numbers the same way as the definition', () => {
    const rand = makeRandom(3);
    for (const { scheme: s, over } of publishedSchemes()) {
      if (over !== 'any numbers') continue;
      const a = Array.from({ length: s.m * s.n }, () => Math.floor(rand() * 19) - 9);
      const b = Array.from({ length: s.n * s.p }, () => Math.floor(rand() * 19) - 9);
      expect(applyScheme(s, a, b).c.map((x) => x + 0)).toEqual(multiply(s.m, s.n, s.p, a, b).map((x) => x + 0));
    }
  });
  it('nests, rotates, turns over and changes basis without breaking', () => {
    const four = nest(STRASSEN, STRASSEN);
    expect([four.m, rankOf(four), isCorrect(four)]).toEqual([4, 49, true]);
    const s = publishedSchemes().find((q) => q.id === '2×3×4:20')!.scheme;
    const r = rotate(s);
    expect([r.m, r.n, r.p, isCorrect(r)]).toEqual([3, 4, 2, true]);
    expect(isCorrect(rotate(rotate(r)))).toBe(true);
    expect([flipOver(s).m, isCorrect(flipOver(s))]).toEqual([4, true]);
    const changed = changeBasis(STRASSEN, [1, 1, 0, 1], [2, 1, 1, 1], [0, 1, 1, 0]);
    expect(isCorrect(changed)).toBe(true);
    expect(changed.u).not.toEqual(STRASSEN.u);
    expect(() => inverse2([2, 0, 0, 1])).toThrow();
  });
  it('knows the exponents', () => {
    expect(exponentOf(2, 2, 2, 7)).toBeCloseTo(Math.log2(7), 12);
    expect(exponentOf(2, 2, 2, 8)).toBeCloseTo(3, 12);
    expect(exponentOf(4, 4, 4, 48)).toBeCloseTo(2.7925, 4);
    expect(exponentOf(3, 3, 3, 21)).toBeLessThan(Math.log2(7));
    expect(exponentOf(3, 3, 3, 22)).toBeGreaterThan(Math.log2(7));
  });
});

describe('flips', () => {
  it('keeps every scheme correct through flips and splits', () => {
    const rand = makeRandom(5);
    let s = bitSchoolbook(2, 3, 2);
    for (let t = 0; t < 400; t++) {
      const pairs = sharedPairs(s.rows);
      s = pairs.length && rand() < 0.95 ? flip(s, { ...pairs[Math.floor(rand() * pairs.length)], swap: rand() < 0.5 }) : split(s, 0, 1);
      expect(bitCorrect(s)).toBe(true);
    }
    expect(isCorrect(toScheme(s))).toBe(true);
  });
  it('rediscovers seven, and the known counts for small rectangles', () => {
    for (const [m, n, p, want] of [[2, 2, 2, 7], [2, 2, 3, 11], [2, 3, 3, 15]]) {
      const w = new FlipWalk(bitSchoolbook(m, n, p), makeRandom(7), 20_000);
      while (w.best.rows.length > want && w.steps < 6_000_000) w.run(10_000);
      expect(w.best.rows.length).toBe(want);
      expect(bitCorrect(w.best)).toBe(true);
      expect(bitCorrect(w.current())).toBe(true);
    }
  }, 60_000);
});

describe('six is not enough', () => {
  it('fails for every pair, and succeeds with three extras', () => {
    expect(PRODUCTS).toHaveLength(225);
    expect(dimension(ANSWERS)).toBe(4);
    expect(pairAt(0)).toEqual([0, 1]);
    expect(pairAt(PAIRS - 1)).toEqual([223, 224]);
    let best = 0;
    for (let i = 0; i < 225; i++) for (let j = i + 1; j < 225; j++) {
      const r = tryExtras([PRODUCTS[i].t, PRODUCTS[j].t]);
      if (r.space === 6) expect(r.reach).toBeLessThan(6);
      best = Math.max(best, r.reach);
    }
    expect(best).toBeGreaterThan(2);
    // Strassen's products, modulo 2, span the answers. Three of them complete the answers.
    const mask = (r: number[]) => r.reduce((t, x, i) => t | (x ? 1 << i : 0), 0);
    const tables = STRASSEN.u.map((u, k) => PRODUCTS.find((q) => q.x === mask(u) && q.y === mask(STRASSEN.v[k]))!.t);
    expect(dimension(tables)).toBe(7);
    expect(dimension([...tables, ...ANSWERS])).toBe(7);
    let found = 0;
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) for (let k = j + 1; k < 7; k++) {
      const r = tryExtras([tables[i], tables[j], tables[k]]);
      if (r.space === 7) {
        found++;
        expect(r.reach).toBe(7);
        expect(basisFrom(r.inside)).toHaveLength(7);
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});

describe('running it', () => {
  it('gives the right matrices and the counts of the formula', () => {
    const rand = makeRandom(11);
    const three = methodFrom('laderman', '3 × 3 in 23', publishedSchemes().find((s) => s.id === '3×3×3:23')!.scheme);
    for (const [method, n] of [[STRASSEN_METHOD, 16], [WINOGRAD_METHOD, 16], [three, 27], [STRASSEN_METHOD, 12], [ORDINARY, 7]] as const) {
      const a = randomMatrix(n, rand);
      const b = randomMatrix(n, rand);
      for (const stop of [1, 4]) {
        const { c, tally } = runScheme(method.scheme, n, a, b, stop);
        expect(Array.from(c, (x) => x + 0)).toEqual(multiply(n, n, n, Array.from(a), Array.from(b)).map((x) => x + 0));
        if (method.scheme) expect(tally).toEqual(countWork(method.side, method.products, method.additions, n, stop));
      }
    }
    expect(runScheme(STRASSEN, 8, randomMatrix(8, rand), randomMatrix(8, rand)).tally).toEqual({ mul: 343, add: 18 * (16 + 7 * 4 + 49) });
  });
  it('finds where the saving begins', () => {
    // With h = n/2, one step wins when 16h³ − 4h² exceeds 14h³ + (s − 7)h², that is 2h > s − 3.
    expect(oneStepCrossover(18)).toBe(16);
    expect(oneStepCrossover(15)).toBe(14);
    expect(firstWin(2, 7, 18)!.n).toBe(16);
    expect(firstWin(2, 8, 4)).toBeNull();
    const d = bestDepth(2, 7, 18, 1024);
    expect(d.work).toBeLessThan(d.plain);
    expect(d.depth).toBeGreaterThan(3);
  });
});
