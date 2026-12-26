import { describe, expect, it } from 'vitest';
import { Ant, HIGHWAY, TEN_SQUARES } from '@/lib/cellular-automata/ant';
import { growCrystal, liveIn, newBoard, newCrystal, stepBoard } from '@/lib/cellular-automata/board';
import { mirrorLoop } from '@/lib/cellular-automata/circuits';
import { fingerprint } from '@/lib/cellular-automata/universe';
import { mulberry } from '@/lib/cellular-automata/random';
import { LIFE } from '@/lib/cellular-automata/rules';
import { Tiles } from '@/lib/cellular-automata/tiles';

const highwayAt = (squares: readonly (readonly [number, number])[], limit: number) => {
  const ant = new Ant(squares);
  while (ant.steps < limit && ant.matching < HIGHWAY) ant.step(1);
  return ant.matching >= HIGHWAY ? ant.steps : null;
};

describe('mirror loops', () => {
  it('repeat with exactly the period asked for', () => {
    expect(mirrorLoop(42)).toBeNull();
    for (const period of [43, 44, 46, 61, 97, 120]) {
      const loop = mirrorLoop(period)!;
      expect(loop.gliders * period).toBe(loop.round);
      const life = new Tiles(loop.cells);
      const first = fingerprint(life.cells());
      const back = [];
      for (let t = 1; t <= period; t++) {
        life.step(1);
        if (fingerprint(life.cells()) === first) back.push(t);
      }
      expect(back, `period ${period}`).toEqual([period]);
    }
  });
});

describe('Langton’s ant', () => {
  it('builds its highway after about ten thousand steps on an empty plane', () => {
    const t = highwayAt([], 20000)!;
    expect(t - HIGHWAY).toBeGreaterThan(9000);
    expect(t - HIGHWAY).toBeLessThan(11000);
  });
  it('has built none from the ten squares after 300,000 steps, but does when any of them is missing', () => {
    expect(TEN_SQUARES).toHaveLength(10);
    expect(highwayAt(TEN_SQUARES, 300_000)).toBeNull();
    for (let i = 0; i < 10; i++) expect(highwayAt(TEN_SQUARES.filter((_, k) => k !== i), 60_000), `without ${i}`).not.toBeNull();
  });
});

describe('finite boards', () => {
  it('agree with the unlimited engine while nothing reaches the edge', () => {
    const random = mulberry(4);
    const b = newBoard(60, 60);
    const cells: [number, number][] = [];
    for (let y = 25; y < 35; y++) for (let x = 25; x < 35; x++) if (random() < 0.4) {
      cells.push([x, y]);
      b.cells[y * 60 + x] = 1;
    }
    const t = new Tiles(cells);
    for (let k = 0; k < 20; k++) {
      stepBoard(b, LIFE, k % 2 === 0);
      t.step(1);
      expect(liveIn(b)).toBe(t.population);
    }
  });
  it('grow the known counts when a cell needs exactly one neighbour on', () => {
    // Four neighbours: the Ulam–Warburton counts, 1, 5, 9, 21, 25, 37, 49, 85.
    const c = newCrystal('four', 20);
    const counts = [c.cells];
    for (let k = 0; k < 7; k++) {
      growCrystal(c, 0b10);
      counts.push(c.cells);
    }
    expect(counts).toEqual([1, 5, 9, 21, 25, 37, 49, 85]);
  });
});
