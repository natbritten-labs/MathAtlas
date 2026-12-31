import { describe, expect, it } from 'vitest';
import { gateNumbered, nameOf, numberOf, ordinalOf, pathLeft, RATIO, rowAt, type Gate } from '@/lib/set-theory/gates';
import { add, compare, equals, isLimit, mul, nat, OMEGA, omegaPow, ONE_ORD, successor } from '@/lib/set-theory/ordinals';
import { NAT_ORDERS, predecessor } from '@/lib/set-theory/well-orders';
import { groundAt, INNER, onPath, OUTER, ROW, rowsAfter, WINDING } from '@/components/SetTheory/Room/path';
import { mulberry32 } from '@/lib/statistics/random';

/** What is left of the path at a gate, as an exact whole number of parts in 10^digits: 9^a·(9·10^b + 9^b) / 10^(a + b + 1) */
const NINE = BigInt(9);
const TEN = BigInt(10);
const parts = ({ row, step }: Gate, digits: number) => NINE ** BigInt(row) * (NINE * TEN ** BigInt(step) + NINE ** BigInt(step)) * TEN ** BigInt(digits - row - step - 1);
const rng = mulberry32(1883);
const some = (n: number) => Math.floor(rng() * n);
const someGate = (rows: number, steps: number): Gate => ({ row: some(rows), step: some(steps) });

describe('the gates of the mountain path', () => {
  it('stand in the order of the ordinals, checked with exact fractions', () => {
    for (let i = 0; i < 5000; i++) {
      const [a, b] = [someGate(60, 200), rng() < 0.3 ? someGate(60, 200) : someGate(3, 200)];
      const [x, y] = [parts(a, 300), parts(b, 300)];
      // Less of the path left means a larger ordinal
      expect(x < y ? 1 : x > y ? -1 : 0).toBe(Math.sign(compare(ordinalOf(a), ordinalOf(b))));
    }
  });

  it('are placed by floating point where the exact fractions say', () => {
    const scale = TEN ** BigInt(300);
    for (let i = 0; i < 500; i++) {
      const gate = someGate(60, 100);
      const exact = Number((parts(gate, 300) * TEN ** BigInt(17)) / scale) / 1e17;
      expect(Math.abs(pathLeft(gate) - exact)).toBeLessThan(1e-15);
    }
  });

  it('crowd towards each great gate, which is the first place after its row', () => {
    for (let row = 0; row < 40; row++) {
      const limit = pathLeft({ row: row + 1, step: 0 });
      // However short a stretch before the great gate, some gate of the row stands in it, and never beyond it
      for (const short of [1e-1, 1e-3, 1e-6, 1e-9]) {
        const step = Math.ceil(Math.log(short) / Math.log(RATIO)) + 1;
        const gap = RATIO ** row * (1 - RATIO) * RATIO ** step;
        expect(gap).toBeLessThan(short);
        expect(pathLeft({ row, step }) - limit).toBeCloseTo(gap, 14);
        expect(parts({ row, step }, 400) > parts({ row: row + 1, step: 0 }, 400)).toBe(true);
      }
    }
  });

  it('leave no gate just before a limit, and one just before every other', () => {
    for (let i = 0; i < 2000; i++) {
      const gate = someGate(50, 50);
      const own = ordinalOf(gate);
      if (gate.step === 0) {
        expect(predecessor(own)).toBeNull();
        if (gate.row === 0) continue;
        expect(isLimit(own)).toBe(true);
        // Whichever smaller gate is chosen, the next one is still smaller
        const below = { row: some(gate.row), step: some(1e6) };
        expect(compare(successor(ordinalOf(below)), own)).toBeLessThan(0);
      } else {
        expect(equals(predecessor(own)!, ordinalOf({ ...gate, step: gate.step - 1 }))).toBe(true);
      }
      expect(compare(own, omegaPow(nat(2)))).toBeLessThan(0);
    }
  });

  it('are each nine tenths of a gap nearer, row by row', () => {
    for (let row = 0; row < 5; row++) for (let step = 0; step < 20; step++) {
      const gap = (k: number) => pathLeft({ row, step: k }) - pathLeft({ row, step: k + 1 });
      expect(gap(step + 1) / gap(step)).toBeCloseTo(RATIO, 9);
    }
  });

  it('can be found again from a place on the path', () => {
    for (let i = 0; i < 1000; i++) {
      const gate = someGate(30, 40);
      const { row, ahead } = rowAt(pathLeft(gate));
      expect(row).toBe(gate.row);
      expect(ahead).toBeCloseTo(RATIO ** gate.step, 8);
    }
  });

  it('pair off with the whole numbers, one to one and with none left over', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 50_000; n++) {
      const gate = gateNumbered(n);
      expect(numberOf(gate)).toBe(n);
      seen.add(`${gate.row},${gate.step}`);
    }
    expect(seen.size).toBe(50_000);
    // The first 300 diagonals hold 45,150 gates, and those get exactly the numbers 0 to 45,149
    const used = new Set<number>();
    for (let row = 0; row < 300; row++) for (let step = 0; row + step < 300; step++) used.add(numberOf({ row, step }));
    expect(used.size).toBe(45_150);
    expect(Math.max(...used)).toBe(45_149);
    // The lesson's own order of the whole numbers in type ω² puts each number at the same place
    const lesson = NAT_ORDERS.find((o) => o.id === 'pairs')!;
    for (let n = 0; n < 500; n++) expect(equals(lesson.position(n), ordinalOf(gateNumbered(n)))).toBe(true);
  });

  it('are named as in the lessons', () => {
    expect([[0, 0], [0, 7], [1, 0], [1, 1], [2, 0], [3, 4]].map(([row, step]) => nameOf({ row, step }))).toEqual(['0', '7', 'ω', 'ω + 1', 'ω·2', 'ω·3 + 4']);
    // What the captions say about adding on either side
    expect(equals(add(ONE_ORD, OMEGA), OMEGA)).toBe(true);
    expect(compare(add(OMEGA, ONE_ORD), OMEGA)).toBeGreaterThan(0);
    expect(equals(mul(nat(2), OMEGA), OMEGA)).toBe(true);
  });
});

describe('the path up the mountain', () => {
  /** Length measured along the curve itself, in and out round the spurs */
  const measure = (from: number, to: number, pieces: number) => {
    let sum = 0;
    for (let i = 0; i < pieces; i++) sum += onPath(from + ((to - from) * i) / pieces).distanceTo(onPath(from + ((to - from) * (i + 1)) / pieces));
    return sum;
  };

  it('has gaps that are truly nine tenths of the one before, and rows too', () => {
    const at = (step: number) => rowsAfter(ROW * (1 - RATIO ** step));
    const gaps = Array.from({ length: 25 }, (_, k) => measure(at(k), at(k + 1), 200));
    for (let k = 1; k < gaps.length; k++) expect(gaps[k] / gaps[k - 1]).toBeCloseTo(RATIO, 3);
    expect(measure(0, 1, 3000) / ROW).toBeCloseTo(1, 3);
    expect(measure(1, 2, 3000) / measure(0, 1, 3000)).toBeCloseTo(RATIO, 5);
  });

  it('winds over ground that meets itself between one winding and the next', () => {
    for (let w = 0; w < 1; w += 0.01) expect(groundAt(w, INNER).distanceTo(groundAt(w + WINDING, OUTER))).toBeLessThan(1e-3);
  });
});
