import { describe, expect, it } from 'vitest';
import * as blocks from '@/lib/cellular-automata/blocks';
import { burnOut, nameOf, soup } from '@/lib/cellular-automata/census';
import { lambdaOf, measure, newDial, tableAt } from '@/lib/cellular-automata/dial';
import { childOf, findParent, ORPHANS, targetOf } from '@/lib/cellular-automata/eden';
import * as gas from '@/lib/cellular-automata/gas';
import { Hashlife, jump } from '@/lib/cellular-automata/hashlife';
import * as lenia from '@/lib/cellular-automata/lenia';
import { bodies, firstLoop, loopRule, newColony, stepColony } from '@/lib/cellular-automata/loops';
import * as media from '@/lib/cellular-automata/media';
import { GROWERS, LONG_LIVED, OSCILLATORS, SHIPS } from '@/lib/cellular-automata/patterns';
import { mulberry } from '@/lib/cellular-automata/random';
import { readPattern } from '@/lib/cellular-automata/rle';
import * as sand from '@/lib/cellular-automata/sandpile';
import { Tiles } from '@/lib/cellular-automata/tiles';
import * as traffic from '@/lib/cellular-automata/traffic';

const cellsOf = (rle: string) => readPattern(rle).cells;
const anchored = (cells: readonly (readonly [number, number])[]) => {
  const x = Math.min(...cells.map((c) => c[0]));
  const y = Math.min(...cells.map((c) => c[1]));
  return { x, y, shape: cells.map(([a, b]) => `${a - x},${b - y}`).sort().join(' ') };
};

describe('the pattern collection', () => {
  it('has an oscillator of every period from 1 to 43', () => {
    expect(OSCILLATORS.map((o) => o.period)).toEqual(Array.from({ length: 43 }, (_, i) => i + 1));
    for (const o of OSCILLATORS) {
      const life = new Tiles(cellsOf(o.rle));
      const start = anchored(life.cells());
      let period = 0;
      do {
        life.step(1);
        period++;
      } while (period < 60 && JSON.stringify(anchored(life.cells())) !== JSON.stringify(start));
      expect(period, o.name).toBe(o.period);
    }
  });
  it('has spaceships that move as their labels say', () => {
    for (const s of SHIPS) {
      const life = new Tiles(cellsOf(s.rle));
      const a = anchored(life.cells());
      life.step(s.period);
      const b = anchored(life.cells());
      expect(b.shape, s.name).toBe(a.shape);
      expect([Math.abs(b.x - a.x), Math.abs(b.y - a.y)].sort((p, q) => q - p), s.name).toEqual([s.along, s.across]);
    }
    expect(cellsOf(SHIPS.find((s) => s.id === 'robin')!.rle)).toHaveLength(282);
  });
  it('has methuselahs that settle when their labels say', () => {
    for (const p of LONG_LIVED) {
      const out = burnOut(cellsOf(p.rle) as [number, number][], 40000);
      expect(Math.abs(out.settled! - p.settles), p.name).toBeLessThanOrEqual(12);
      expect(out.life.population).toBe({ r: 116, acorn: 633, lidka: 1623, diehard: 0 }[p.id]);
    }
  }, 30000);
  it('has small patterns that keep growing', () => {
    for (const p of GROWERS) {
      const life = new Hashlife(cellsOf(p.rle));
      const sizes = [14, 15, 16, 17, 18].map((j) => {
        jump(life, 2 ** j - life.generation);
        return life.population;
      });
      const last = sizes[4] / sizes[3];
      if (p.id === 'twenty') expect(last).toBeGreaterThan(2.5);
      else expect(last).toBeCloseTo(2, 1);
    }
    expect(GROWERS.map((p) => cellsOf(p.rle).length)).toEqual([10, 13, 28, 20]);
  }, 60000);
  it('names what a soup leaves', () => {
    expect(nameOf(cellsOf('2o$2o!') as [number, number][])).toBe('Block');
    expect(nameOf([[0, 0], [0, 1], [0, 2]])).toBe('Blinker');
    const out = burnOut(soup(16, 3));
    expect(out.settled).not.toBeNull();
    expect(Object.values(out.things).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});

describe('loops', () => {
  it('copy themselves in 151 steps under Langton’s rule', () => {
    const c = newColony('langton', 120, 120);
    expect(c.cells.filter(Boolean)).toHaveLength(86);
    for (let t = 0; t < 151; t++) stepColony(c);
    expect(bodies(c).filter((b) => b.alive && b.cells > 80)).toHaveLength(2);
  });
  it('make smaller kinds under Sayama’s rule', () => {
    expect(loopRule('evoloop').table).toHaveLength(9 ** 5);
    expect(firstLoop('evoloop')).toHaveLength(17);
    const c = newColony('evoloop', 160, 160);
    let smallest = 99;
    for (let t = 0; t < 7000; t++) {
      stepColony(c);
      if (t % 500 === 0) for (const b of bodies(c)) if (b.alive && Math.min(b.width, b.height) >= 6) smallest = Math.min(smallest, b.width, b.height);
    }
    expect(smallest).toBeLessThan(17);
  }, 20000);
});

describe('sand', () => {
  it('settles to the same pile in any order, with the same count on every square', () => {
    const p = sand.newPile(21, 21);
    p.grains[220] = 900;
    const rounds = sand.copyPile(p);
    const counts = new Uint32Array(441);
    sand.settle(rounds, undefined, counts);
    const fast = sand.copyPile(p);
    const fastCounts = new Float64Array(441);
    sand.settleFast(fast, fastCounts);
    expect(sand.samePile(rounds, fast)).toBe(true);
    expect([...fastCounts]).toEqual([...counts]);
    for (const seed of [1, 2, 3]) {
      const q = sand.copyPile(p);
      const out = sand.settleShuffled(q, seed);
      expect(out.done && sand.samePile(q, rounds)).toBe(true);
      expect([...out.counts]).toEqual([...counts]);
    }
  });
  it('has a pile that changes nothing', () => {
    for (const [w, h] of [[5, 5], [16, 16], [33, 20]]) {
      const e = sand.identityPile(w, h);
      expect(sand.isRecurrent(e)).toBe(true);
      expect(sand.samePile(sand.addPiles(e, e), e)).toBe(true);
      const p = sand.newPile(w, h, 3);
      sand.avalanches(p, 300, mulberry(4));
      expect(sand.isRecurrent(p)).toBe(true);
      expect(sand.samePile(sand.addPiles(p, e), p)).toBe(true);
    }
    expect(sand.isRecurrent(sand.newPile(5, 5))).toBe(false);
  });
  it('counts the piles that come back, by brute force on 2 × 2', () => {
    let n = 0;
    for (let k = 0; k < 256; k++) if (sand.isRecurrent({ width: 2, height: 2, grains: Int32Array.from([k & 3, (k >> 2) & 3, (k >> 4) & 3, k >> 6]) })) n++;
    expect(n).toBe(192);
    expect(10 ** sand.logRecurrent(2, 2)).toBeCloseTo(192, 6);
  });
  it('has avalanches of every size', () => {
    const p = sand.newPile(40, 40, 3);
    const random = mulberry(9);
    sand.avalanches(p, 6000, random);
    const bins = sand.doublingBins(sand.avalanches(p, 12000, random).map((a) => a.area), 12000);
    const slope = (Math.log(bins[7][1]) - Math.log(bins[1][1])) / (Math.log(bins[7][0]) - Math.log(bins[1][0]));
    expect(slope).toBeGreaterThan(-1.3);
    expect(slope).toBeLessThan(-0.9);
  });
});

describe('media, roads and rooms', () => {
  it('keep a spiral turning for ever once a wave is broken', () => {
    const s = media.newSheet(100, 100);
    media.brokenWave(s);
    for (let t = 0; t < 500; t++) media.stepSheet(s);
    expect(media.litCells(s)).toBeGreaterThan(500);
  });
  it('burn exactly one stand of trees', () => {
    const f = media.newForest(30, 30, 0.6, 2);
    const before = media.treesIn(f);
    const start = f.cells.indexOf(1);
    const burnt = media.burn(f, start).flat();
    expect(new Set(burnt).size).toBe(burnt.length);
    expect(media.treesIn(f)).toBe(before - burnt.length);
  });
  it('move cars without crashes, and match the exact flow when nobody dawdles', () => {
    const r = traffic.newRoad(200, 50, { even: false, seed: 3 });
    for (let t = 0; t < 400; t++) {
      traffic.stepRoad(r);
      expect(new Set(r.at).size).toBe(50);
    }
    for (const d of [0.05, 0.15, 1 / 6, 0.3, 0.6]) expect(traffic.flow(600, d, { dawdle: 0 })).toBeCloseTo(traffic.flowWithoutDawdling(d, 5), 2);
    expect(traffic.flow(600, 0.15)).toBeLessThan(0.5);
  });
  it('empty a room, slower when people push', () => {
    const time = (push: number) => traffic.emptying(traffic.newRoom(30, 20, 1, 100, { push, seed: 2 }))!;
    expect(time(0)).toBeGreaterThanOrEqual(100);
    expect(time(0.8)).toBeGreaterThan(1.5 * time(0));
  });
});

describe('gases made of bits', () => {
  it('keep every particle and all the momentum', () => {
    for (const kind of ['square', 'hexagon'] as const) {
      const g = gas.newGas(kind, 40, 40);
      gas.fillGas(g, 0.3, () => [0.1, 0], mulberry(5));
      const sum = () => [gas.particles(g), kind === 'hexagon' ? g.cells.reduce((s, c) => s + gas.HEX_X[c], 0) : g.cells.reduce((s, c) => s + (c & 1) - ((c >> 2) & 1), 0), kind === 'hexagon' ? g.cells.reduce((s, c) => s + gas.HEX_Y[c], 0) : 0];
      const before = sum();
      for (let t = 0; t < 200; t++) gas.stepGas(g);
      expect(sum()).toEqual(before);
    }
  });
  it('run backwards to the bit on squares', () => {
    const g = gas.newGas('square', 50, 50);
    gas.fillGas(g, 0.2, () => [0, 0], mulberry(6));
    for (let k = 0; k < 40; k++) g.cells[1200 + k] = 128;
    const start = g.cells.slice();
    for (let t = 0; t < 777; t++) gas.stepGas(g);
    expect(g.cells).not.toEqual(start);
    for (let t = 0; t < 777; t++) gas.unstepSquare(g);
    expect(g.cells).toEqual(start);
  });
  it('have a viscosity on hexagons that does not depend on the size of the box, and none along the rows on squares', () => {
    const nu = [48, 64, 80].map((h) => gas.viscosity('hexagon', gas.shearDecay('hexagon', 0.28, 512, h, 0.15, 20, 60, h), h)!);
    for (const v of nu) expect(Math.abs(v - 0.13)).toBeLessThan(0.03);
    const s = gas.shearDecay('square', 0.28, 512, 64, 0.15, 200, 4, 1);
    expect(s[4].amplitude / s[0].amplitude).toBeGreaterThan(0.95);
  });
});

describe('running backwards', () => {
  it('undoes every block rule', () => {
    for (const rule of Object.values(blocks.BLOCK_RULES)) {
      expect(blocks.canGoBack(rule)).toBe(true);
      const g = blocks.newBlockGrid(30, 30);
      const random = mulberry(7);
      g.cells.forEach((_, i) => (g.cells[i] = random() < 0.4 ? 1 : 0));
      const start = g.cells.slice();
      for (let t = 0; t < 301; t++) blocks.stepBlocks(g, rule);
      const back = blocks.inverse(rule);
      for (let t = 0; t < 301; t++) blocks.unstepBlocks(g, back);
      expect(g.cells).toEqual(start);
    }
  });
  it('computes AND with two balls', () => {
    for (const [a, b] of [[false, false], [true, false], [false, true], [true, true]]) {
      const g = blocks.ballGate(a, b);
      for (let t = 0; t < blocks.GATE_STEPS; t++) blocks.stepBlocks(g, blocks.BLOCK_RULES.billiard);
      expect(blocks.gateReads(g)).toEqual([b && !a, a && b, a && b, a && !b]);
    }
  });
  it('finds parents that really are parents', () => {
    const random = mulberry(8);
    for (const [w, h] of [[1, 1], [2, 5], [5, 2], [3, 3], [6, 4], [8, 6], [7, 9]]) {
      const target = Array.from({ length: h }, () => Array.from({ length: w }, () => (random() < 0.5 ? 1 : 0) as 0 | 1));
      const out = findParent(target);
      expect('found' in out && childOf(out.found)).toEqual(target);
    }
  });
  it('confirms the three orphans, and that one flipped cell gives a parent back', () => {
    for (const [name, live, matter] of [['twelve', 57, 96], ['eleven', 66, 99], ['fewest', 50, 88]] as const) {
      const target = targetOf(ORPHANS[name]);
      expect(target.flat().filter((c) => c === 1)).toHaveLength(live);
      expect(target.flat().filter((c) => c !== null)).toHaveLength(matter);
      expect(findParent(target)).toHaveProperty('orphan');
      const other = target.map((r) => [...r]);
      other[3][3] = other[3][3] ? 0 : 1;
      const out = findParent(other);
      expect('found' in out && childOf(out.found).every((r, y) => r.every((v, x) => other[y][x] === null || other[y][x] === v))).toBe(true);
    }
  });
});

describe('smooth worlds and dials', () => {
  it('grow a swimmer out of a random blob', () => {
    expect(lenia.kernelOf(13).weight.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
    const out = lenia.fateOf(lenia.blob(35, 27), 35, lenia.CREATURE_RULE);
    expect(out.fate).toBe('swims');
    expect(out.speed).toBeGreaterThan(0.5);
  });
  it('turn up entries one by one, from still to noisy', () => {
    const dial = newDial(1);
    for (const l of [0.1, 0.4, 0.75]) expect(Math.abs(lambdaOf(tableAt(dial, l)) - l)).toBeLessThan(0.003);
    expect(measure(tableAt(dial, 0.1), 120, 150, 1).settles).not.toBeNull();
    const wild = measure(tableAt(dial, 0.75), 120, 150, 1);
    expect(wild.settles).toBeNull();
    expect(wild.variety).toBeGreaterThan(0.95);
    expect(wild.damage).toBeGreaterThan(0.5);
  });
});
