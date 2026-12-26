import { describe, expect, it } from 'vitest';
import { Hashlife, jump } from '@/lib/cellular-automata/hashlife';
import { readPattern, turned, writeRle, type Turn } from '@/lib/cellular-automata/rle';
import { LIFE, NAMED_RULES, next, parseRule, ruleText, sameRule, step32 } from '@/lib/cellular-automata/rules';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { fingerprint } from '@/lib/cellular-automata/universe';
import { mulberry } from '@/lib/cellular-automata/random';

const GUN = '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!';
const R = 'b2o$2o$bo!';
const cellsOf = (rle: string) => readPattern(rle).cells;
const soup = (w: number, h: number, seed: number, density = 0.4) => {
  const rnd = mulberry(seed);
  const out: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rnd() < density) out.push([x - 13, y - 57]);
  return out;
};
/** The rule as written, cell by cell, as a third opinion. */
function naive(cells: [number, number][], rule = LIFE): [number, number][] {
  const n = new Map<string, number>();
  const live = new Set(cells.map((c) => c.join()));
  for (const [x, y] of cells) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n.set(`${x + dx},${y + dy}`, (n.get(`${x + dx},${y + dy}`) ?? 0) + 1);
  for (const k of live) if (!n.has(k)) n.set(k, 0);
  return [...n].filter(([k, c]) => next(rule, live.has(k) ? 1 : 0, c)).map(([k]) => k.split(',').map(Number) as [number, number]);
}

describe('rules', () => {
  it('reads and writes rules', () => {
    expect(ruleText(parseRule('b36/s23')!)).toBe('B36/S23');
    expect(sameRule(parseRule('23/3')!, LIFE)).toBe(true);
    expect(sameRule(parseRule('S23/B3')!, LIFE)).toBe(true);
    for (const t of ['', 'B9/S2', 'Life', 'B3/S2x']) expect(parseRule(t)).toBeNull();
    for (const r of NAMED_RULES) expect(ruleText(parseRule(r.rule)!)).toBe(r.rule);
  });
  it('counts 32 cells at once as it counts one', () => {
    const rnd = mulberry(5);
    for (const { rule } of NAMED_RULES) {
      const r = parseRule(rule)!;
      for (let t = 0; t < 40; t++) {
        const w = Array.from({ length: 9 }, () => (rnd() * 2 ** 32) | 0);
        const out = step32(r, w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7], w[8]);
        for (let i = 0; i < 32; i++) expect((out >>> i) & 1).toBe(next(r, (w[0] >>> i) & 1, w.slice(1).reduce((s, v) => s + ((v >>> i) & 1), 0)));
      }
    }
  });
});

describe('patterns as text', () => {
  it('survives a round trip, turned any way', () => {
    for (let t = 0; t < 8; t++) {
      const cells = turned(cellsOf(GUN), t as Turn);
      const back = readPattern(writeRle(cells)).cells;
      const [dx, dy] = [Math.min(...cells.map((c) => c[0])), Math.min(...cells.map((c) => c[1]))];
      expect(fingerprint(back)).toBe(fingerprint(cells.map(([x, y]) => [x - dx, y - dy])));
    }
  });
  it('reads dots, headers and comments, and says what is wrong', () => {
    expect(readPattern('.O.\n..O\nOOO').cells).toHaveLength(5);
    expect(readPattern('#N x\nx = 3, y = 3, rule = B36/S23\nbo$2bo$3o!').rule).toEqual(parseRule('B36/S23'));
    for (const t of ['', '#C only a comment', 'hello', '999999999o!', 'x = 1, y = 1, rule = WireWorld\nA!']) expect(readPattern(t).error).toBeTruthy();
  });
});

describe('two engines', () => {
  it('agree with each other and with the rule as written', () => {
    for (const { rule } of NAMED_RULES) {
      const r = parseRule(rule)!;
      let cells = soup(40, 40, 3);
      const plain = new Tiles(cells, r);
      const hash = new Hashlife(cells, r);
      for (let g = 0; g < 24; g++) {
        cells = naive(cells, r);
        plain.step();
        hash.advance(0);
        expect(fingerprint(plain.cells())).toBe(fingerprint(cells));
        expect(fingerprint(hash.cells())).toBe(fingerprint(cells));
        expect(plain.population).toBe(cells.length);
        expect(hash.population).toBe(cells.length);
        expect(plain.bounds()).toEqual(hash.bounds());
      }
    }
  });
  it('agree for every length of jump', () => {
    for (const [name, cells] of [['gun', cellsOf(GUN)], ['R', cellsOf(R)], ['soup', soup(64, 64, 9)]] as const) {
      for (const n of [1, 2, 3, 7, 16, 100, 129, 1000, 2047]) {
        const plain = new Tiles(cells);
        plain.step(n);
        const hash = new Hashlife(cells);
        expect(jump(hash, n)).toBe('done');
        expect(hash.generation).toBe(n);
        expect(fingerprint(hash.cells()), `${name} ${n}`).toBe(fingerprint(plain.cells()));
      }
    }
  });
  it('gives the same view at every zoom', () => {
    const cells = soup(90, 90, 4);
    const [plain, hash] = [new Tiles(cells), new Hashlife(cells)];
    const [p, q] = [new Float32Array(40 * 30), new Float32Array(40 * 30)];
    for (const size of [1, 2, 4, 8, 16, 64]) {
      plain.view(p, 40, 30, -3 * size, -20 * size, size);
      hash.view(q, 40, 30, -3 * size, -20 * size, size);
      p.forEach((v, i) => expect(Math.abs(v - q[i])).toBeLessThan(1e-6));
    }
  });
  it('edits cells, near and far', () => {
    const hash = new Hashlife(cellsOf(R));
    const plain = new Tiles(cellsOf(R));
    for (const [x, y, on] of [[5, 5, true], [-300, 40, true], [1, 1, false], [-1, -1, true], [2000, -900, true]] as const) {
      hash.set(x, y, on);
      plain.set(x, y, on);
      expect(hash.get(x, y)).toBe(on ? 1 : 0);
    }
    expect(fingerprint(hash.cells())).toBe(fingerprint(plain.cells()));
    expect(hash.get(1e9, 0)).toBe(0);
  });
});

describe('Hashlife far ahead', () => {
  it('runs the gun for a million million generations', () => {
    const g = new Hashlife(cellsOf(GUN));
    expect(g.advance(40)).toBe('done');
    // One glider of five cells every thirty generations, and the gun itself.
    const at = 2 ** 40 % 30;
    const small = new Tiles(cellsOf(GUN));
    small.step(at + 300);
    expect(g.population).toBe(small.population + 5 * ((2 ** 40 - at - 300) / 30));
    expect(g.nodes).toBeLessThan(20_000);
  });
  it('can be interrupted and resumed', () => {
    const cells = soup(200, 200, 1);
    const g = new Hashlife(cells);
    let calls = 0;
    while (g.advance(9, 2) === 'more') if (++calls > 5000) throw new Error('never ends');
    expect(calls).toBeGreaterThan(0);
    const plain = new Tiles(cells);
    plain.step(512);
    expect(fingerprint(g.cells())).toBe(fingerprint(plain.cells()));
  });
  it('stops safely when memory runs out, with the pattern intact', () => {
    const cells = soup(300, 300, 2);
    const g = new Hashlife(cells, LIFE, 20_000);
    expect(g.advance(8)).toBe('full');
    expect(g.generation).toBe(0);
    expect(fingerprint(g.cells())).toBe(fingerprint(cells));
  });
  it('forgets without changing anything', () => {
    const g = new Hashlife(cellsOf(GUN));
    g.advance(10);
    const before = fingerprint(g.cells());
    g.collect();
    expect(fingerprint(g.cells())).toBe(before);
    g.advance(5);
    const plain = new Tiles(cellsOf(GUN));
    plain.step(1056);
    expect(fingerprint(g.cells())).toBe(fingerprint(plain.cells()));
  });
});
