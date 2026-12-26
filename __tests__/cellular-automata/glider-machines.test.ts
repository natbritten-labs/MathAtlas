import { describe, expect, it } from 'vitest';
import { crossbarCells, crossbarLogic, CROSSBAR_SETTLES, GATES, meet, outputTable, readLamps, wiringFor } from '@/lib/cellular-automata/circuits';
import { gliderCells, later, sortOut, track, type Glider } from '@/lib/cellular-automata/gliders';
import { Hashlife, jump } from '@/lib/cellular-automata/hashlife';
import { buildMachine, GROUP, readGroup, SMALLEST, spiral110 } from '@/lib/cellular-automata/machine';
import { eaterFor, gliderOn, gunFor, PARTS, pathOf, snarkFor } from '@/lib/cellular-automata/parts';
import { readPattern } from '@/lib/cellular-automata/rle';
import { Tiles } from '@/lib/cellular-automata/tiles';

const key = (cells: readonly (readonly [number, number])[]) => cells.map((c) => c.join()).sort().join(' ');

describe('gliders', () => {
  it('are where the formula says, in all four directions', () => {
    for (const heading of [0, 1, 2, 3] as const) {
      for (let phase = 0; phase < 4; phase++) {
        const g: Glider = { heading, x: 5, y: -3, phase };
        const life = new Tiles(gliderCells(g));
        life.step(37);
        expect(key(life.cells())).toBe(key(gliderCells(later(g, 37))));
        const found = sortOut(life.cells());
        expect(found.rest).toEqual([]);
        expect(found.gliders).toHaveLength(1);
        expect(track(found.gliders[0], 37)).toEqual(track(g, 0));
      }
    }
  });
});

describe('the parts', () => {
  it('have the periods and sizes on their labels', () => {
    for (const [id, period] of [['gosper', 30], ['simkin', 120]] as const) {
      const cells = readPattern(PARTS[id].rle).cells;
      const life = new Tiles(cells);
      life.step(period * 6);
      const times = sortOut(life.cells())
        .gliders.map((g) => ({ g, ...pathOf(g, period * 6) }))
        // Gliders also fly about inside the gun, so look only at the ones that have left it.
        .filter(({ g }) => Math.abs(g.x) + Math.abs(g.y) > 60)
        .map((p) => p.at)
        .sort((a, b) => a - b);
      expect(times.length).toBeGreaterThanOrEqual(3);
      for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBe(period);
    }
    expect(readPattern(PARTS.gosper.rle).cells).toHaveLength(36);
  });
  it('turn a glider by a right angle and recover', () => {
    for (const heading of [0, 1, 2, 3] as const) {
      const path = { heading, lane: 4, at: 0 };
      const reflector = [10, 11, 12, 13].map((lane) => snarkFor(path, ((heading + 1) % 4) as 0 | 1 | 2 | 3, lane)).find(Boolean)!;
      const life = new Tiles([...reflector.cells, ...gliderCells(gliderOn(path, -200))]);
      life.step(600);
      const { gliders, rest } = sortOut(life.cells());
      expect(gliders).toHaveLength(1);
      expect(pathOf(gliders[0], 400)).toEqual(reflector.out);
      expect(key(rest)).toBe(key(reflector.cells));
    }
  });
  it('stop a glider without being harmed', () => {
    const path = { heading: 0 as const, lane: 0, at: 0 };
    const eater = eaterFor(0, 0, 40);
    const life = new Tiles([...eater, ...gliderCells(gliderOn(path, -200))]);
    life.step(500);
    expect(key(life.cells())).toBe(key(eater));
  });
  it('fire along the path asked for', () => {
    const path = { heading: 0 as const, lane: 10, at: 7 };
    const life = new Tiles(gunFor('simkin', path, -100));
    life.step(1200);
    const { gliders } = sortOut(life.cells());
    expect(gliders.length).toBeGreaterThan(5);
    // Gliders also fly about inside the gun.
    for (const g of gliders.filter((x) => x.x + x.y > -60)) {
      const p = pathOf(g, 1200);
      expect([p.heading, p.lane, (((p.at - 7) % 120) + 120) % 120]).toEqual([0, 10, 0]);
    }
  });
});

describe('meetings of two gliders', () => {
  it('sometimes leave nothing at all, and sometimes a block', () => {
    const all = [...Array(30)].flatMap((_, lane) => [0, 1, 2, 3].map((late) => meet(false, lane - 15, late)));
    expect(all.some((m) => m.kind === 'gone')).toBe(true);
    expect(all.some((m) => m.kind === 'still' && m.population === 4)).toBe(true);
    expect(all.some((m) => m.gliders > 0)).toBe(true);
  });
});

describe('the crossbar', () => {
  it('builds four of the five gates, and no wiring of it gives XOR', () => {
    for (const g of GATES) {
      const found = wiringFor(g.table);
      if (g.id === 'xor') expect(found).toBeNull();
      else expect(outputTable(found!.bar, found!.side, found!.lane)).toBe(g.table);
    }
  });
  it('does in Life what the logic says, for every input', () => {
    for (const g of GATES.filter((x) => x.id !== 'xor')) {
      const { bar } = wiringFor(g.table)!;
      for (let k = 0; k < 4; k++) {
        const life = new Tiles(crossbarCells(bar, k >> 1, k & 1));
        life.step(CROSSBAR_SETTLES);
        for (let more = 0; more < 3; more++) {
          expect(readLamps(bar, life.cells(), life.generation)).toEqual(crossbarLogic(bar, k >> 1, k & 1));
          life.step(120);
        }
      }
    }
  });
  it('agrees with the logic for fifty wirings picked at random', () => {
    let s = 12345;
    const pick = () => (['off', 'on', 'A', 'B'] as const)[(s = (s * 1103515245 + 12345) % 2147483648) >> 16 & 3];
    for (let t = 0; t < 50; t++) {
      const bar = { falling: [pick(), pick(), pick()], rising: [pick(), pick(), pick()] };
      const k = t % 4;
      const life = new Tiles(crossbarCells(bar, k >> 1, k & 1));
      life.step(CROSSBAR_SETTLES);
      expect(readLamps(bar, life.cells(), life.generation), JSON.stringify([bar, k])).toEqual(crossbarLogic(bar, k >> 1, k & 1));
    }
  });
});

describe('the Rule 110 machine', () => {
  it('computes the same rows as Rule 110, at several widths', () => {
    for (const width of [SMALLEST, 21, 32]) {
      const row = Array.from({ length: width }, (_, i) => (i && (i * i * 7 + width) % 5 < 2 ? 1 : 0));
      const machine = buildMachine(row);
      const life = new Hashlife(machine.cells);
      const rows = 6;
      const want = spiral110(row, rows).flat();
      const got: (number | null)[] = [];
      for (let i = 0; i < width * rows; i++) {
        const at = machine.first + i * GROUP;
        jump(life, at - life.generation);
        got.push(readGroup(life.cells(100000), life.generation, machine, i));
      }
      expect(got).toEqual(want);
    }
  }, 60000);
});
