import { describe, expect, it } from 'vitest';
import { newBoard, stepBoard } from '@/lib/cellular-automata/board';
import { asGlider, sortOut } from '@/lib/cellular-automata/gliders';
import { dropped, History, SEEDS, SIDE } from '@/lib/cellular-automata/history';
import { turned, type Turn } from '@/lib/cellular-automata/rle';
import { LIFE } from '@/lib/cellular-automata/rules';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { fingerprint } from '@/lib/cellular-automata/universe';

const HALF = SIDE / 2;

describe('a history of Life', () => {
  it('agrees with the plain board, cell by cell, and counts ages', () => {
    const history = new History(SEEDS.wheel);
    const board = newBoard(SIDE, SIDE);
    for (const [x, y] of SEEDS.wheel) board.cells[(y + HALF) * SIDE + x + HALF] = 1;
    const ages = Array.from(board.cells, Number);
    for (let t = 0; t < 120; t++) {
      const { cells, looks } = history.layer();
      const live = ages.flatMap((age, i) => (age ? [i % SIDE, Math.floor(i / SIDE)] : []));
      expect(cells).toEqual(live);
      expect(ages.every((age, i) => looks[2 * i] === age)).toBe(true);
      history.step();
      stepBoard(board, LIFE);
      board.cells.forEach((v, i) => { ages[i] = v ? ages[i] + 1 : 0; });
    }
  });
  it('measures crowding as the share of living cells in the square around', () => {
    const history = new History(SEEDS.rose);
    for (let t = 0; t < 40; t++) history.step();
    const { looks } = history.layer();
    for (const [x, y] of [[80, 80], [72, 85], [91, 78], [60, 60]]) {
      let n = 0;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (looks[2 * ((y + dy) * SIDE + x + dx)]) n++;
      expect(looks[2 * (y * SIDE + x) + 1]).toBe(Math.floor((255 * n) / 81));
    }
  });
  it('finds the middle of the pattern, and pays no heed to a glider that has left', () => {
    const alone = new History(dropped('block', 20, -10));
    const { x, y, reach } = alone.extent();
    alone.add([...dropped('blinker', 20, -4), ...dropped('blinker', 26, -10), ...dropped('block', 14, -10)]);
    const near = alone.extent();
    alone.add(dropped('glider', -40, 40));
    expect([x, y]).toEqual([20, -10]);
    expect(reach).toBeCloseTo(Math.SQRT1_2, 6);
    expect(alone.extent()).toEqual(near);
    expect(new History(SEEDS.rose).extent().x).toBeCloseTo(0.5, 6);
  });
  it('knows when nothing new happens', () => {
    const block = new History(dropped('block', 0, 0));
    const gun = new History(SEEDS.guns);
    for (let t = 0; t < 200; t++) { block.step(); gun.step(); }
    expect(block.settled).toBe(true);
    expect(gun.settled).toBe(false);
    block.add(dropped('pentomino', 9, 9));
    expect(block.settled).toBe(false);
  });
});

describe('the starts', () => {
  it('have the size and symmetry that the words give them, and keep it', () => {
    expect(SEEDS.wheel).toHaveLength(29);
    expect(SEEDS.rose).toHaveLength(33);
    for (const [seed, turns] of [[SEEDS.wheel, 4], [SEEDS.rose, 8]] as const) {
      const life = new Tiles(seed);
      life.step(150);
      const now = fingerprint(life.cells());
      expect(life.population).toBeGreaterThan(200);
      for (let t = 0; t < turns; t++) expect(fingerprint(turned(life.cells(), t as Turn).map(([x, y]) => [x + 0, y + 0]))).toBe(now);
    }
  });
  it('has four guns that each fire a glider every 30 generations, outwards', () => {
    const life = new Tiles(SEEDS.guns);
    life.step(300);
    const before = sortOut(life.cells()).gliders;
    life.step(30);
    const after = sortOut(life.cells()).gliders;
    expect(after.length - before.length).toBe(4);
    expect(new Set(after.map((g) => g.heading)).size).toBe(4);
    const far = after.filter((g) => Math.hypot(g.x, g.y) > 50);
    expect(far.length).toBeGreaterThan(3);
    for (const g of far) expect(g.x * [1, -1, -1, 1][g.heading]).toBeGreaterThan(0);
  });
  it('drops gliders that fly towards the middle', () => {
    for (const [x, y] of [[-20, -30], [20, -30], [20, 30], [-20, 30]]) {
      const life = new Tiles(dropped('glider', x, y));
      life.step(40);
      const g = asGlider(life.cells())!;
      expect(Math.hypot(g.x, g.y)).toBeLessThan(Math.hypot(x, y) - 12);
    }
  });
});
