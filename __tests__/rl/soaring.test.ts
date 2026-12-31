import { beforeAll, describe, expect, it } from 'vitest';
import { argmax, mulberry32 } from '@/lib/rl/random';
import {
  Air, BANK_STEP, bestCircle, blankTable, choose, columnLift, countGains, DISCOUNT, Flight, flyWith, GRAVITY, LEVEL_SINK, middleAt, MOST, nudge, Pupil,
  randomStart, sinkAt, situation, SPEED, START_HEIGHT, STILL, type Column, type Moment, type Table,
} from '@/lib/rl/soaring';

/** Mean climb rate over many flights, each in air the learner has never met */
function climbRate(q: Table, flights: number, seed: number) {
  const rng = mulberry32(seed);
  let [height, time, gained] = [0, 0, 0];
  for (let i = 0; i < flights; i++) {
    const f = flyWith(q, new Air(50_000 + i), randomStart(rng), rng);
    height += f.z - START_HEIGHT;
    time += f.time;
    if (f.z > START_HEIGHT) gained++;
  }
  return { rate: height / time, gained: gained / flights };
}

describe('the glider in still air', () => {
  it('sinks at exactly the stated speed with its wings level', () => {
    const f = new Flight(STILL, 0, 0, 0.3);
    for (let i = 0; i < 100; i++) f.fly(1);
    expect(f.z).toBeCloseTo(START_HEIGHT - 100 * LEVEL_SINK, 8);
    expect(Math.hypot(f.x, f.y)).toBeCloseTo(100 * SPEED, 6);
  });

  it('only ever descends, whatever it chooses, and faster the steeper it banks', () => {
    const rng = mulberry32(3);
    const f = new Flight(STILL, 0, 0, 0);
    while (!f.over) expect(f.fly(Math.floor(3 * rng()))).toBeLessThanOrEqual(-LEVEL_SINK + 1e-9);
    expect(f.over).toBe('landed');
    // A wing banked at 30° carries 1/cos 30° times the weight
    expect(sinkAt(MOST * BANK_STEP) / LEVEL_SINK).toBeCloseTo((2 / Math.sqrt(3)) ** 1.5, 10);
  });

  it('flies circles of radius v²/(g tan bank)', () => {
    for (const steps of [1, 2, 3]) {
      const f = new Flight(STILL, 0, 0, 0);
      for (let i = 0; i < steps; i++) f.fly(2);
      f.fly(1);
      const points: Moment[] = [];
      for (let i = 0; i < 40; i++) f.fly(1, (m) => points.push(m));
      // Circle through three points of the track
      const [a, b, c] = [points[0], points[30], points[60]];
      const [ab, bc, ca] = [Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(b.x - c.x, b.y - c.y), Math.hypot(c.x - a.x, c.y - a.y)];
      const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
      expect((ab * bc * ca) / (4 * area)).toBeCloseTo(SPEED ** 2 / (GRAVITY * Math.tan(steps * BANK_STEP)), 4);
      // A positive bank turns anticlockwise
      expect((b.x - a.x) * (c.y - b.y) - (c.x - b.x) * (b.y - a.y)).toBeGreaterThan(0);
    }
  });
});

describe('rising air', () => {
  const c: Column = { x: 10, y: -20, strength: 4.5, radius: 150, phase: 1 };
  /** Lift this far from the middle, at some height */
  const off = (r: number, z = 640) => { const [x, y] = middleAt(c, z); return columnLift(c, x + r, y, z); };
  it('is strongest in the middle, still at its radius, and sinks around it', () => {
    expect(off(0)).toBe(4.5);
    expect(off(150)).toBeCloseTo(0, 12);
    expect(off(150 * Math.SQRT2)).toBeCloseTo(-4.5 * Math.exp(-2), 12);
  });

  it('carries no air away on the whole', () => {
    let [flow, up] = [0, 0];
    for (let r = 0.5; r < 480; r++) {
      const ring = off(r) * 2 * Math.PI * r;
      flow += ring;
      if (ring > 0) up += ring;
    }
    expect(Math.abs(flow) / up).toBeLessThan(2e-3);
  });

  it('is the sum of its columns, and the same for the same seed', () => {
    const [a, b] = [new Air(5), new Air(5)];
    const rng = mulberry32(8);
    for (let k = 0; k < 200; k++) {
      const [x, y, z] = [4000 * rng() - 2000, 4000 * rng() - 2000, 1200 * rng()];
      let sum = 0;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) sum += columnLift(b.column(i, j), x, y, z);
      expect(a.lift(x, y, z)).toBeCloseTo(sum, 1);
    }
    expect(new Air(6).column(0, 0)).not.toEqual(a.column(0, 0));
  });

  it('has a best steady circle, as a direct flight round it confirms', () => {
    const best = bestCircle(c);
    // Fly every bank the glider can hold round the middle, and measure the climb
    const measured = [1, 2, 3].map((steps) => {
      const r = SPEED ** 2 / (GRAVITY * Math.tan(steps * BANK_STEP));
      // The slice of the column at one height, all the way up
      const [mx, my] = middleAt(c, 500);
      const alone = { lift: (x: number, y: number) => columnLift(c, x, y, 500) };
      const f = new Flight(alone, mx + r, my, Math.PI / 2);
      f.bank = steps;
      for (let i = 0; i < 60; i++) f.fly(1);
      return (f.z - START_HEIGHT) / 60;
    });
    expect(Math.max(...measured)).toBeLessThanOrEqual(best.climb + 1e-3);
    expect(Math.max(...measured)).toBeCloseTo(best.climb, 2);
    expect(best.climb).toBeGreaterThan(1);
  });
});

describe('learning', () => {
  it('moves one value by the rule, worked by hand', () => {
    const q = blankTable();
    q[4][2] = 1;
    q[9][0] = 5;
    q[9][1] = 50; // a better choice that was not made: SARSA does not look at it
    nudge(q, 4, 2, 2, 9, 0, 0.1);
    expect(q[4][2]).toBeCloseTo(1 + 0.1 * (2 + DISCOUNT * 5 - 1), 12);
    expect(q[4][2]).toBeCloseTo(1.59, 12);
    expect(q.flat().filter((row) => row.some((v) => v !== 0))).toHaveLength(2);
  });

  it('chooses the best, or anything when curious', () => {
    const rng = mulberry32(1);
    const picks = Array.from({ length: 6000 }, () => choose([0, 2, 1], 0.3, rng));
    expect(picks.filter((a) => a === 1).length / 6000).toBeCloseTo(0.8, 1);
    expect(Array.from({ length: 50 }, () => choose([0, 2, 1], 0, rng)).every((a) => a === 1)).toBe(true);
  });

  it('makes the same flights again from the same seed', () => {
    const run = () => {
      const p = new Pupil(new Air(4), 7);
      const starts = mulberry32(2);
      const track: Moment[] = [];
      for (let i = 0; i < 30; i++) p.practise(randomStart(starts), (m) => track.push(m));
      return { q: p.q, track };
    };
    expect(run()).toEqual(run());
  });
});

describe('a trained glider', () => {
  const tables: Table[] = [];
  beforeAll(() => {
    for (const seed of [20, 4, 12]) {
      const p = new Pupil(new Air(2198), seed);
      const starts = mulberry32(seed + 1000);
      while (p.flights < 3000) p.practise(randomStart(starts));
      tables.push(p.q);
    }
  });

  it('beats chance and level flight in air it has never met', () => {
    const level = blankTable();
    level.forEach((row) => { row[1] = 1; });
    const [guess, straight] = [climbRate(blankTable(), 300, 21), climbRate(level, 300, 21)];
    expect(guess.gained).toBeLessThan(0.02);
    expect(straight.gained).toBeLessThan(0.02);
    for (const q of tables) {
      const learned = climbRate(q, 300, 21);
      expect(learned.gained).toBeGreaterThan(0.85);
      expect(learned.rate).toBeGreaterThan(Math.max(guess.rate, straight.rate) + 1.8);
    }
  });

  it('climbs at a good part of the best possible rate once it is in a column, and never beats it for long', () => {
    for (const q of tables) {
      let [got, could] = [0, 0];
      const rng = mulberry32(12);
      for (let i = 0; i < 60; i++) {
        const c: Column = { x: 0, y: 0, strength: 3.8 + 1.7 * rng(), radius: 135 + 45 * rng(), phase: 6 * rng() };
        const alone = { lift: (x: number, y: number, z: number) => columnLift(c, x, y, z) };
        const f = new Flight(alone, 100 * rng(), 100 * rng(), 6.28 * rng());
        for (let s = 0; s < 60; s++) f.fly(choose(q[f.now], 0, rng));
        const low = f.z;
        for (let s = 0; s < 120; s++) f.fly(choose(q[f.now], 0, rng));
        got += (f.z - low) / 120;
        could += bestCircle(c).climb;
      }
      expect(got / could).toBeGreaterThan(0.6);
      expect(got / could).toBeLessThanOrEqual(1.02);
    }
  });

  it('turns towards the wing that is lifted more', () => {
    for (const q of tables) {
      let towards = 0;
      for (const bank of [-1, 0, 1]) for (const change of [-1, 0, 1]) {
        if (argmax(q[situation(change, 1, bank)]) === 2) towards++;
        if (argmax(q[situation(change, -1, bank)]) === 0) towards++;
      }
      expect(towards).toBeGreaterThanOrEqual(14);
    }
  });

  it('does better the more it has practised', () => {
    const p = new Pupil(new Air(2198), 20);
    const starts = mulberry32(1020);
    const gains = [0, 20, 30, 3000].map((n) => {
      while (p.flights < n) p.practise(randomStart(starts));
      return countGains(p.q, p.air, 100, 77);
    });
    expect(gains[0]).toBe(0);
    expect(gains[1]).toBeLessThan(gains[2]);
    expect(gains[3]).toBeGreaterThan(90);
  });
});
