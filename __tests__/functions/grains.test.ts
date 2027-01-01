import { describe, expect, it } from 'vitest';
import {
  doublings, doublingWins, firstToPass, FOLDS, GRAIN_KG, grainsOn, grainsUpTo, heapHeight, heapRadius, heapShape, lengthText, likeness, LOOSE_RICE, massOf, SQUARES, volumeOf, yearsOfCrop, type RuleId,
} from '@/lib/functions/grains';
import { overtakes } from '@/lib/functions/growth';
import { logBase } from '@/lib/functions/logs';
import { GRAIN, PER_GRAIN, pour } from '@/lib/functions/pile';
import { evenHeight, groundAt, layOut, SQUARE, TERRACE } from '@/components/Functions/Room/layout';
import { ABOUT, EVEN, GOALS, goalText, OPENING, RULES, STILL, tellHeap, tellPass } from '@/components/Functions/Room/words';

const ids: RuleId[] = ['double', 'half-more', 'triple', 'add', 'square', 'fifth'];
const squares = Array.from({ length: SQUARES }, (_, i) => i + 1);

describe('counting the grains', () => {
  it('doubles exactly, and fills the board to one less than 2 to the 64', () => {
    let grains = BigInt(1);
    for (const n of squares) { expect(grainsOn('double', n)).toBe(grains); grains += grains; }
    expect(grainsUpTo('double', 64).toString()).toBe('18446744073709551615');
    expect(grainsOn('double', 64).toString()).toBe('9223372036854775808');
    for (const n of squares.slice(1)) expect(grainsUpTo('double', n - 1)).toBe(grainsOn('double', n) - BigInt(1));
  });
  it('follows the other rules', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => Number(grainsOn('half-more', n)))).toEqual([1, 1, 2, 3, 5, 7]);
    for (const n of [7, 20, 30]) {
      expect(Number(grainsOn('triple', n))).toBe(3 ** (n - 1));
      expect(Number(grainsOn('half-more', n))).toBe(Math.floor(1.5 ** (n - 1)));
      expect(Number(grainsOn('square', n))).toBe(n * n);
      expect(Number(grainsOn('fifth', n))).toBe(n ** 5);
      expect(Number(grainsOn('add', n) - grainsOn('add', n - 1))).toBe(1000);
    }
  });
  it('finds where doubling takes the lead by searching from the far end', () => {
    for (const id of ids) {
      let n = 64;
      while (n >= 1 && grainsOn('double', n) > grainsOn(id, n)) n--;
      expect(doublingWins(id), id).toBe(n === 64 ? null : n + 1);
    }
    expect([doublingWins('fifth'), doublingWins('square'), doublingWins('add')]).toEqual([24, 7, 15]);
  });
  it('agrees with the race in the lesson, where the doubling has one step more', () => {
    // The lesson races 2ˣ against x⁵; here square x holds 2ˣ⁻¹
    for (const [power, id] of [[2, 'square'], [5, 'fifth']] as const) {
      let x = 64;
      while (BigInt(2) ** BigInt(x) > grainsOn(id, x)) x--;
      expect(x + 1).toBe(overtakes(2, power));
      expect(doublingWins(id)).toBeGreaterThan(overtakes(2, power));
    }
  });
  it('finds the first square to pass a number', () => {
    for (const id of ids) for (const goal of GOALS) {
      const n = firstToPass(id, goal);
      const slow = squares.find((k) => grainsOn(id, k) > goal) ?? null;
      expect(n).toBe(slow);
      if (n && n > 1) expect(grainsOn(id, n - 1) <= goal).toBe(true);
    }
    expect(firstToPass('double', BigInt(1_000_000))).toBe(21);
    expect(firstToPass('double', BigInt(1_048_576))).toBe(22);
    expect(firstToPass('add', BigInt(1_000_000))).toBeNull();
  });
});

describe('the staircase', () => {
  it('has even steps for doubling, and for every rule that multiplies', () => {
    for (const n of squares) expect(doublings(grainsOn('double', n))).toBe(n - 1);
    for (const n of squares.slice(1)) {
      expect(evenHeight(grainsOn('double', n)) - evenHeight(grainsOn('double', n - 1))).toBeCloseTo(0.024, 12);
      expect(doublings(grainsOn('triple', n)) - doublings(grainsOn('triple', n - 1))).toBeCloseTo(Math.log2(3), 9);
    }
  });
  it('is the logarithm of the lesson', () => {
    for (const id of ids) for (const n of [5, 20, 33]) expect(doublings(grainsOn(id, n))).toBeCloseTo(logBase(2, Number(grainsOn(id, n))), 9);
  });
});

describe('the heaps', () => {
  it('are cones at the angle of rest that hold the right volume', () => {
    for (const n of [1, 9, 30, 64]) {
      const g = grainsOn('double', n);
      const [r, h] = [heapRadius(g), heapHeight(g)];
      expect(h / r).toBeCloseTo(Math.tan((30 * Math.PI) / 180), 12);
      expect((Math.PI * r * r * h) / 3 / ((Number(g) * GRAIN_KG) / LOOSE_RICE)).toBeCloseTo(1, 10);
    }
    expect(heapHeight(grainsOn('double', 64))).toBeGreaterThan(4500);
    expect(heapHeight(grainsOn('double', 64))).toBeLessThan(4520);
  });
  it('grow by the cube root of two, and double in height every three squares', () => {
    for (const n of squares.slice(3)) {
      expect(heapHeight(grainsOn('double', n)) / heapHeight(grainsOn('double', n - 1))).toBeCloseTo(2 ** (1 / 3), 10);
      expect(heapHeight(grainsOn('double', n)) / heapHeight(grainsOn('double', n - 3))).toBeCloseTo(2, 10);
    }
  });
  it('still hold it with their folds, measured slice by slice on the drawn shape', () => {
    for (const n of [12, 40, 64]) {
      const g = grainsOn('double', n);
      const [r, h] = [heapRadius(g), heapHeight(g)];
      let volume = 0;
      const [rings, turns] = [400, 180];
      for (let i = 0; i < rings; i++) for (let k = 0; k < turns; k++) {
        const o = (i + 0.5) / rings;
        volume += h * heapShape(o, (2 * Math.PI * k) / turns, n - 1) * (o * r) * (r / rings) * ((2 * Math.PI) / turns);
      }
      expect(volume / volumeOf(g)).toBeCloseTo(1, 4);
      expect(heapShape(0, 1)).toBe(1);
      expect(heapShape(1, 1)).toBe(0);
    }
    expect(FOLDS.every(([count]) => Number.isInteger(count) && count > 0)).toBe(true);
  });
  it('are poured with exactly as many grains as the rule says, lying on the square and not in it', () => {
    for (const n of squares.slice(0, 12)) {
      const g = grainsOn('double', n);
      const p = pour(Number(g), n);
      expect(BigInt(p.length / PER_GRAIN)).toBe(g);
      let [high, wide] = [0, 0];
      for (let i = 0; i < p.length; i += PER_GRAIN) {
        expect(p[i + 1]).toBeGreaterThanOrEqual(GRAIN.thick * 0.999);
        high = Math.max(high, p[i + 1] + GRAIN.thick);
        wide = Math.max(wide, Math.hypot(p[i], p[i + 2]));
      }
      if (n >= 7) {
        expect(high / heapHeight(g)).toBeGreaterThan(0.7);
        expect(high / heapHeight(g)).toBeLessThan(1.45);
        expect(wide / heapRadius(g)).toBeLessThan(1.35);
      }
    }
  });
  it('have grains of the weight we assume, for a density near that of rice', () => {
    const volume = (4 / 3) * Math.PI * GRAIN.long * GRAIN.wide * GRAIN.thick;
    expect(GRAIN_KG / volume).toBeGreaterThan(1350);
    expect(GRAIN_KG / volume).toBeLessThan(1550);
  });
});

describe('the land', () => {
  it('has a place for every heap, and no two overlap', () => {
    for (const id of ids) {
      const heaps = layOut(id).filter((h) => h.drawn);
      for (const [i, a] of heaps.entries()) {
        expect(a.r).toBe(heapRadius(grainsOn(id, i + 1)));
        expect(a.h).toBe(heapHeight(grainsOn(id, i + 1)));
        if (a.onBoard) expect(a.r).toBeLessThanOrEqual(SQUARE / 2);
        for (const b of heaps.slice(0, i)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${id} ${i}`).toBeGreaterThanOrEqual((a.r + b.r) * 0.999);
      }
    }
    expect(layOut('double').filter((h) => h.onBoard)).toHaveLength(9);
    expect(layOut('triple').filter((h) => h.drawn)).toHaveLength(40);
  });
  it('slopes down from the terrace without ever rising again', () => {
    for (let d = TERRACE; d < 80_000; d *= 1.2) expect(groundAt(0, d * 1.2)).toBeLessThanOrEqual(groundAt(0, d));
  });
});

describe('the words', () => {
  const told = [...OPENING.map(([, t]) => t), STILL, ...RULES.map((r) => r.about), ...Object.values(EVEN), ...ABOUT.flat()].join(' ');
  it('give figures that the arithmetic gives', () => {
    const of = (n: number) => grainsOn('double', n);
    expect(massOf(of(22))).toBeCloseTo(52.4, 1);
    expect(likeness(of(35))).toBe('about as high as a house');
    expect(likeness(of(49))).toBe('about as high as the Great Pyramid');
    expect(likeness(of(64))).toBe('about as high as the Matterhorn');
    expect(heapRadius(of(9))).toBeLessThan(SQUARE / 2);
    expect(heapRadius(of(10))).toBeGreaterThan(SQUARE / 2);
    expect(massOf(grainsUpTo('double', 8))).toBeLessThan(0.012);
    expect(Math.round(yearsOfCrop(grainsUpTo('double', 64)))).toBe(838);
    expect(lengthText(heapHeight(grainsOn('triple', 64)))).toBe('22,496 km');
    expect(heapHeight(grainsOn('half-more', 64)) / 5.5).toBeCloseTo(1.95, 1);
    expect(told).toContain('18,446,744,073,709,551,615');
    expect(tellHeap('double', 64)).toContain('9,223,372,036,854,775,808');
    expect(tellPass('double', BigInt(1_000_000), 21)).toContain('1,048,576');
    expect(goalText(BigInt(5) * BigInt(10) ** BigInt(18))).toBe('5 quintillion');
  });
  it('use plain punctuation', () => expect(told).not.toMatch(/[—']/));
});
