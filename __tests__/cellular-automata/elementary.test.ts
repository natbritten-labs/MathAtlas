import { describe, expect, it } from 'vitest';
import { blockCodes, breakKey, coinTests, columnToTheLeft, family, historyRing, keyStream, middleColumn, parentsOf, reversibility, ringCycle, stepRing, stepVote, totalisticCode, totalisticTable, TOTALISTIC } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';

const random = (n: number, seed: number, p = 0.5) => {
  const r = mulberry(seed);
  return Uint8Array.from({ length: n }, () => (r() < p ? 1 : 0));
};
const finish = <T, R>(g: Generator<T, R>): R => {
  for (;;) {
    const s = g.next();
    if (s.done) return s.value;
  }
};

describe('elementary rules', () => {
  it('fall into 88 families', () => {
    expect(new Set(Array.from({ length: 256 }, (_, r) => family(r)[0])).size).toBe(88);
    expect(family(110)).toEqual([110, 124, 137, 193]);
  });
  it('gives the known middle column of Rule 30', () => {
    // OEIS A051023.
    expect([...finish(middleColumn(30, 31))].join('')).toBe('11011100110001011001001110101110');
  });
  it('agrees with the plain way for every kind of rule', () => {
    for (const rule of [30, 45, 90, 110, 1, 73, 135, 255]) {
      const n = 301;
      const first = new Uint8Array(n);
      first[150] = 1;
      expect([...finish(middleColumn(rule, 140))]).toEqual(historyRing(rule, first, 140).map((r) => r[150]));
    }
  });
  it('finds nothing odd in Rule 30, and plenty in Rule 90', () => {
    for (const t of coinTests(finish(middleColumn(30, 20_000)))) expect(Math.abs(t.sigmas), t.name).toBeLessThan(4);
    expect(coinTests(finish(middleColumn(90, 2000))).some((t) => Math.abs(t.sigmas) > 10)).toBe(true);
  });
  it('finds the loops of small rings', () => {
    // Checked against running the ring and remembering every row.
    for (const [rule, w] of [[30, 11], [45, 9], [110, 13], [90, 12]] as const) {
      const row = random(w, 7);
      const seen = new Map<string, number>();
      let r = row;
      let t = 0;
      while (!seen.has(r.join(''))) {
        seen.set(r.join(''), t++);
        r = stepRing(rule, r);
      }
      const start = seen.get(r.join(''))!;
      const bits = row.reduce((s, v, i) => s + v * 2 ** i, 0);
      expect(ringCycle(rule, bits, w), `${rule}`).toEqual({ before: start, loop: t - start });
    }
  });
});

describe('Rule 30 sideways', () => {
  it('rebuilds a column from the two on its right', () => {
    const h = historyRing(30, random(40, 3), 30);
    const col = (i: number) => Uint8Array.from(h, (r) => r[i]);
    expect([...columnToTheLeft(col(20), col(21))]).toEqual([...col(19)].slice(0, 30));
  });
  it('breaks short keys by trying half of them', () => {
    for (const w of [8, 9, 12, 15, 16]) {
      const ring = random(w, w);
      const keys = keyStream(ring, 3 * w);
      const found = finish(breakKey(keys, w));
      expect(found, `${w}`).not.toBeNull();
      expect(found!.tried).toBeLessThanOrEqual(2 ** Math.floor(w / 2));
      expect([...keyStream(found!.ring, 200)]).toEqual([...keyStream(ring, 200)]);
    }
  });
});

describe('going backwards on a row', () => {
  it('sorts the 256 rules', () => {
    const all = Array.from({ length: 256 }, (_, r) => reversibility(r));
    // Known: 30 rules reach every row, and 6 can be undone.
    expect(all.filter((r) => r.everyRowHasParent)).toHaveLength(30);
    expect(all.flatMap((r, i) => (r.reversible ? [i] : []))).toEqual([15, 51, 85, 170, 204, 240]);
    all.forEach((r, i) => {
      if (r.orphan !== null) expect(parentsOf(i, [...r.orphan].map(Number)), `${i}`).toHaveLength(0);
      else expect(parentsOf(i, [1, 0, 1, 1, 0]).length).toBe(4);
    });
  });
});

describe('one rule acting as another', () => {
  it('finds only codes that work', () => {
    for (const host of [90, 110, 54, 22]) {
      for (const { guest, zero, one } of blockCodes(host, 3).slice(0, 12)) {
        const row = random(15, host);
        const write = (r: Uint8Array) => Uint8Array.from([...r].flatMap((v) => [2, 1, 0].map((b) => ((v ? one : zero) >> b) & 1)));
        let big = write(row);
        for (let t = 0; t < 3; t++) big = stepRing(host, big);
        expect([...big], `${host} as ${guest}`).toEqual([...write(stepRing(guest, row))]);
      }
    }
    // Rule 90 in blocks of two acts as itself.
    expect(blockCodes(90, 2).some((c) => c.guest === 90)).toBe(true);
  });
});

describe('other rows', () => {
  it('numbers the three-colour rules', () => {
    for (const code of [0, 777, 912, TOTALISTIC - 1]) expect(totalisticCode(totalisticTable(code))).toBe(code);
  });
  it('settles most votes the right way', () => {
    let right = 0;
    for (let s = 0; s < 60; s++) {
      let row = random(149, s + 1);
      const want = row.reduce((a, b) => a + b, 0) > 74 ? 149 : 0;
      for (let t = 0; t < 400; t++) row = stepVote(row);
      if (row.reduce((a, b) => a + b, 0) === want) right++;
    }
    expect(right).toBeGreaterThan(40);
  });
});
