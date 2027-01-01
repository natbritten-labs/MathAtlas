import { describe, expect, it } from 'vitest';
import { edgeEndpoints, edgeIndex, largestMonochromaticClique, makeSeededRandom, randomColouring } from '@/lib/ramsey/colouring';
import { paleyColouring } from '@/lib/ramsey/constructions';
import { RAMSEY_VALUES } from '@/lib/ramsey/constants';
import { apart, crossings, eachGroup, eighteenth, FORCED, goodStringing, oneColourGroups, reasonFrom, startOf, type Goal } from '@/lib/ramsey/loom';

const colouringOf = (n: number, mask: number) => Uint8Array.from({ length: (n * (n - 1)) / 2 }, (_, e) => (mask >> e) & 1);
/** Goodman 1959: count the triangles of one colour from the red cords at each peg alone */
const goodman = (n: number, colouring: Uint8Array) => {
  const red = new Array<number>(n).fill(0);
  colouring.forEach((c, e) => { if (c === 0) for (const v of edgeEndpoints(n, e)) red[v]++; });
  return (n * (n - 1) * (n - 2)) / 6 - red.reduce((sum, r) => sum + r * (n - 1 - r), 0) / 2;
};
const SQUARES = [1, 2, 4, 8, 9, 13, 15, 16];

describe('three joined by one colour', () => {
  it('appears at least twice in all 32,768 stringings of six pegs', () => {
    let least = Infinity;
    for (let mask = 0; mask < 2 ** 15; mask++) {
      const c = colouringOf(6, mask);
      const found = oneColourGroups(6, c, 3).length;
      if (found !== goodman(6, c)) throw new Error(`mask ${mask}`);
      least = Math.min(least, found);
    }
    expect(least).toBe(2);
  });

  it('is avoided by five pegs only when each colour makes one ring of five', () => {
    let good = 0;
    for (let mask = 0; mask < 2 ** 10; mask++) {
      const c = colouringOf(5, mask);
      if (oneColourGroups(5, c, 3).length) continue;
      good++;
      for (const colour of [0, 1]) {
        // Walk along the cords of this colour: two at every peg, and back home after five
        const next = (v: number) => [0, 1, 2, 3, 4].filter((w) => w !== v && c[edgeIndex(5, v, w)] === colour);
        for (let v = 0; v < 5; v++) expect(next(v)).toHaveLength(2);
        let [from, at] = [-1, 0];
        const seen = new Set<number>();
        do { seen.add(at); const to = next(at).find((w) => w !== from)!; from = at; at = to; } while (at !== 0);
        expect(seen.size).toBe(5);
      }
    }
    expect(good).toBe(12);
    expect(goodman(5, goodStringing(5, 3)!)).toBe(0);
  });

  it('is found by the reason, from every peg of every stringing of six', () => {
    for (let mask = 0; mask < 2 ** 15; mask++) {
      const c = colouringOf(6, mask);
      for (let peg = 0; peg < 6; peg++) {
        const { colour, three, closing } = reasonFrom(peg, 6, c);
        const triangle = closing ? [peg, ...closing] : three;
        const seen = new Set([[0, 1], [0, 2], [1, 2]].map(([i, j]) => c[edgeIndex(6, triangle[i], triangle[j])]));
        if (seen.size !== 1 || seen.has(closing ? 1 - colour : colour)) throw new Error(`mask ${mask}, peg ${peg}`);
      }
    }
    expect(() => reasonFrom(0, 5, goodStringing(5, 3)!)).toThrow();
  });
});

describe('four joined by one colour', () => {
  const weave = goodStringing(17, 4)!;

  it('is nowhere among the 2,380 groups of the weave of seventeen', () => {
    // Written out from the list of differences, without the library's squares
    for (let a = 0; a < 17; a++) for (let b = a + 1; b < 17; b++) expect(weave[edgeIndex(17, a, b)]).toBe(SQUARES.includes(b - a) ? 0 : 1);
    let groups = 0, same = 0;
    for (let a = 0; a < 17; a++) for (let b = a + 1; b < 17; b++) for (let c = b + 1; c < 17; c++) for (let d = c + 1; d < 17; d++) {
      groups++;
      const red = [b - a, c - a, d - a, c - b, d - b, d - c].filter((x) => SQUARES.includes(x)).length;
      if (red === 0 || red === 6) same++;
    }
    expect([groups, same]).toEqual([2380, 0]);
    let visited = 0;
    eachGroup(17, 4, () => { visited++; });
    expect(visited).toBe(2380);
    expect(oneColourGroups(17, weave, 4)).toHaveLength(0);
  });

  it('has a weave that looks the same both ways round, and swaps its colours when multiplied by 3', () => {
    for (let d = 1; d < 17; d++) {
      expect(SQUARES.includes(d)).toBe(SQUARES.includes(17 - d));
      expect(SQUARES.includes(d)).toBe(!SQUARES.includes((3 * d) % 17));
    }
    for (let a = 0; a < 17; a++) for (let b = a + 1; b < 17; b++) {
      expect(weave[edgeIndex(17, (3 * a) % 17, (3 * b) % 17)]).toBe(1 - weave[edgeIndex(17, a, b)]);
    }
  });

  it('comes back however an eighteenth peg is joined to that weave', () => {
    // A new peg is safe only if the pegs it joins in red hold no red triangle, and those in blue no blue one
    const masks = [0, 1].map((colour) => oneColourGroups(17, paleyColouring(), 3).filter((g) => g.colour === colour).map((g) => g.pegs.reduce((m, v) => m | (1 << v), 0)));
    let safe = 0;
    for (let choice = 0; choice < 2 ** 17; choice++) {
      const red = ~choice & 0x1ffff;
      if (!masks[0].some((m) => (m & red) === m) && !masks[1].some((m) => (m & choice) === m)) safe++;
    }
    expect(safe).toBe(0);
    for (const choice of [0, 0x1ffff, 0x0a3c5, 0x15555]) expect(oneColourGroups(18, eighteenth(choice), 4).length).toBeGreaterThan(0);
  });

  it('is found exactly when the branch and bound search of the module finds it', () => {
    const random = makeSeededRandom(7);
    for (let k = 0; k < 60; k++) {
      const n = 8 + (k % 11), c = randomColouring(n, 2, random);
      const clique = Math.max(largestMonochromaticClique(n, c, 0).length, largestMonochromaticClique(n, c, 1).length);
      expect(oneColourGroups(n, c, 4).length > 0).toBe(clique >= 4);
    }
  });
});

it('offers a good stringing below the Ramsey number and none from there on', () => {
  for (const goal of [3, 4] as Goal[]) {
    const known = RAMSEY_VALUES.find((r) => r.s === goal && r.t === goal)!;
    expect(FORCED[goal]).toBe(known.lower);
    expect(FORCED[goal]).toBe(known.upper);
    for (let n = goal; n < 20; n++) {
      const good = goodStringing(n, goal);
      if (n >= FORCED[goal]) expect(good).toBeNull();
      else expect(oneColourGroups(n, good!, goal)).toHaveLength(0);
    }
  }
});

describe('the order of over and under', () => {
  const peg = (n: number, i: number) => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)];
  it('agrees from both cords at every crossing, and the crossings are where the cords really meet', () => {
    for (let n = 5; n <= 18; n++) for (let d = 1; 2 * d < n; d++) {
      const list = crossings(n, d);
      expect(list).toHaveLength(2 * (d - 1));
      list.forEach(({ shift, at, over }, i) => {
        if (i) { expect(at).toBeGreaterThan(list[i - 1].at); expect(over).toBe(!list[i - 1].over); }
        const other = list.find((c) => c.shift === -shift)!;
        expect(other.over).toBe(!over);
        const place = (s: number, t: number) => [0, 1].map((k) => peg(n, s)[k] * (1 - t) + peg(n, s + d)[k] * t);
        const [p, q] = [place(0, at), place(shift, other.at)];
        expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThan(1e-9);
      });
    }
  });
  it('walks each difference of seventeen as one unbroken cord', () => {
    for (let d = 1; d <= 8; d++) expect(new Set(Array.from({ length: 17 }, (_, j) => (j * d) % 17)).size).toBe(17);
    expect(apart(17, 2, 16)).toBe(3);
    expect(startOf(17, 2, 16)).toBe(16);
    expect(startOf(17, 2, 5)).toBe(2);
  });
});
