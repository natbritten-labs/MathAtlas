import { describe, expect, it } from 'vitest';
import { BIRTHS_BY_DAY, MONTH_LENGTHS } from '@/lib/set-theory/data/births';
import {
  dayName,
  distinctEqual,
  distinctReal,
  extremeDays,
  relativeFrequency,
  sharedCurves,
  sharedProbability,
  simulateRoom,
  threshold,
} from '@/lib/set-theory/birthdays';
import { injectiveProbabilityWeighted } from '@/lib/set-theory/functions';
import { analyse, countSolutions, DOMAINS, REAL_FUNCTIONS, type IntervalId, type RealFunctionId } from '@/components/SetTheory/Functions/realFunctions';

describe('births data (FiveThirtyEight US_births_2000-2014_SSA.csv)', () => {
  it('has 366 calendar days in leap-year order', () => {
    expect(BIRTHS_BY_DAY).toHaveLength(366);
    expect(MONTH_LENGTHS.reduce((a, b) => a + b, 0)).toBe(366);
    expect(BIRTHS_BY_DAY.every((b) => Number.isInteger(b) && b > 0)).toBe(true);
  });

  it('adds up to the grand total computed once from the file: 62 187 024 births', () => {
    expect(BIRTHS_BY_DAY.reduce((a, b) => a + b, 0)).toBe(62187024);
  });

  it('shows the facts the demo quotes', () => {
    const { most, least } = extremeDays(3);
    // February 29 only exists in 4 of the 15 years, so it is by far the least common birthday.
    expect(dayName(least[0].day)).toBe('February 29');
    expect(least[0].births).toBe(41869);
    // Then the holidays: Christmas Day and New Year's Day.
    expect(dayName(least[1].day)).toBe('December 25');
    expect(dayName(least[2].day)).toBe('January 1');
    // The most common birthday is in September (September 12), as are the next two.
    expect(dayName(most[0].day)).toBe('September 12');
    expect(most.every((d) => dayName(d.day).startsWith('September'))).toBe(true);
    const rel = relativeFrequency();
    expect(rel.reduce((a, b) => a + b, 0)).toBeCloseTo(366, 9);
  });

  it('names days and refuses indices outside the calendar', () => {
    expect(dayName(0)).toBe('January 1');
    expect(dayName(59)).toBe('February 29');
    expect(dayName(365)).toBe('December 31');
    expect(dayName(366)).toBe('—');
    expect(dayName(-1)).toBe('—');
    expect(dayName(2.5)).toBe('—');
  });
});

describe('the birthday problem', () => {
  it('has the classic threshold 23 for equal birthdays', () => {
    expect(distinctEqual(23)).toBeCloseTo(0.4927, 4);
    expect(distinctEqual(22)).toBeGreaterThan(0.5);
    expect(threshold('equal')).toBe(23);
  });

  it('has threshold 23 with real birthdays too, with a slightly higher chance at every size', () => {
    expect(threshold('real')).toBe(23);
    expect(distinctReal(23)).toBeLessThan(distinctEqual(23));
  });

  it('never gives real birthdays a lower collision chance than equal ones (Munford 1977)', () => {
    const uniform366 = new Array<number>(366).fill(1);
    for (let n = 0; n <= 370; n++) {
      const real = sharedProbability(n, 'real');
      expect(real).toBeGreaterThanOrEqual(sharedProbability(n, 'equal') - 1e-12);
      expect(real).toBeGreaterThanOrEqual(1 - injectiveProbabilityWeighted(n, uniform366) - 1e-12);
      expect(real).toBeGreaterThanOrEqual(-1e-12);
      expect(real).toBeLessThanOrEqual(1 + 1e-12);
    }
  });

  it('is certain past the number of days (pigeonhole) and impossible for one person', () => {
    expect(sharedProbability(366, 'equal')).toBe(1);
    expect(sharedProbability(367, 'real')).toBe(1);
    expect(sharedProbability(1, 'equal')).toBe(0);
    expect(sharedProbability(0, 'real')).toBeCloseTo(0, 12);
    expect(Number.isFinite(sharedProbability(-3, 'equal'))).toBe(true);
  });

  it('draws curves that agree with the pointwise formula', () => {
    const c = sharedCurves(80);
    expect(c.equal).toHaveLength(81);
    for (let n = 0; n <= 80; n++) {
      expect(c.equal[n]).toBeCloseTo(sharedProbability(n, 'equal'), 12);
      expect(c.real[n]).toBeCloseTo(sharedProbability(n, 'real'), 12);
      if (n > 0) expect(c.real[n]).toBeGreaterThanOrEqual(c.real[n - 1] - 1e-12);
    }
  });

  it('simulates rooms whose collision frequency matches the formula', () => {
    for (const model of ['equal', 'real'] as const) {
      for (const n of [10, 23, 40]) {
        const trials = 4000;
        let hits = 0;
        for (let t = 0; t < trials; t++) if (simulateRoom(n, 1000 * n + t + (model === 'real' ? 7e6 : 0), model).firstShared) hits++;
        // Standard error is at most 0.008 at 4000 trials; allow four of them.
        expect(Math.abs(hits / trials - sharedProbability(n, model))).toBeLessThan(0.032);
      }
    }
  });

  it('reports the first shared birthday correctly and repeats a run from its seed', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const room = simulateRoom(30, seed);
      expect(room.days).toHaveLength(30);
      expect(room.days.every((d) => d >= 0 && d < 366)).toBe(true);
      expect(simulateRoom(30, seed)).toEqual(room);
      const f = room.firstShared;
      if (!f) {
        expect(new Set(room.days).size).toBe(30);
        continue;
      }
      expect(f.earlier).toBeLessThan(f.later);
      expect(room.days[f.earlier]).toBe(f.day);
      expect(room.days[f.later]).toBe(f.day);
      // Nobody before `later` repeats a birthday.
      expect(new Set(room.days.slice(0, f.later)).size).toBe(f.later);
    }
    expect(simulateRoom(0, 1)).toEqual({ days: [], firstShared: null });
    expect(simulateRoom(1, 1).firstShared).toBeNull();
  });
});

describe('real functions and the line tests (demo 3)', () => {
  const v = (f: RealFunctionId, d: IntervalId, c: IntervalId) => analyse(f, d, c);

  it('gets the textbook verdicts', () => {
    expect(v('square', 'R', 'R')).toMatchObject({ defined: true, into: true, injective: false, surjective: false, missed: -1 });
    expect(v('square', 'R', 'unit')).toMatchObject({ into: false, outside: { x: 2, value: 4 } });
    expect(v('square', 'R', 'nonneg')).toMatchObject({ into: true, injective: false, surjective: true });
    expect(v('square', 'nonneg', 'nonneg')).toMatchObject({ into: true, injective: true, surjective: true, bijective: true });
    expect(v('sin', 'halfPi', 'unit')).toMatchObject({ bijective: true });
    expect(v('sin', 'R', 'unit')).toMatchObject({ injective: false, surjective: true });
    expect(v('sin', 'R', 'R')).toMatchObject({ into: true, injective: false, surjective: false, missed: -2 });
    expect(v('sin', 'pos', 'pos')).toMatchObject({ into: false, injective: false });
    expect(v('exp', 'R', 'pos')).toMatchObject({ bijective: true });
    expect(v('exp', 'R', 'R')).toMatchObject({ into: true, injective: true, surjective: false, missed: 0 });
    expect(v('exp', 'R', 'unit')).toMatchObject({ into: false, injective: true });
    expect(v('cube', 'R', 'R')).toMatchObject({ bijective: true });
    expect(v('linear', 'R', 'R')).toMatchObject({ bijective: true });
    expect(v('cubicMinus', 'R', 'R')).toMatchObject({ injective: false, surjective: true });
    expect(v('abs', 'R', 'nonneg')).toMatchObject({ injective: false, surjective: true });
    expect(v('abs', 'nonneg', 'nonneg')).toMatchObject({ bijective: true });
    expect(v('recip', 'pos', 'pos')).toMatchObject({ bijective: true });
    expect(v('recip', 'R', 'R')).toMatchObject({ defined: false });
    expect(v('recip', 'unit', 'R')).toMatchObject({ defined: false });
    expect(v('linear', 'unit', 'R')).toMatchObject({ injective: true, surjective: false, into: true });
  });

  it('gives a witness that really is one', () => {
    for (const f of Object.keys(REAL_FUNCTIONS) as RealFunctionId[]) {
      for (const d of Object.keys(DOMAINS) as IntervalId[]) {
        for (const c of Object.keys(DOMAINS) as IntervalId[]) {
          const r = analyse(f, d, c);
          if (!r.defined) continue;
          const fn = REAL_FUNCTIONS[f].f;
          if (r.collision) {
            const [x1, x2] = r.collision;
            expect(x1).not.toBeCloseTo(x2, 6);
            expect(fn(x1)).toBeCloseTo(fn(x2), 6);
            expect(countSolutions(f, d, fn(x1))).not.toBe(1);
          } else expect(r.injective).toBe(true);
          if (r.into && r.missed !== null) expect(countSolutions(f, d, r.missed)).toBe(0);
          if (!r.into) expect(r.outside).not.toBeNull();
          expect(r.bijective).toBe(r.into && r.injective && r.surjective);
        }
      }
    }
  });

  it('reports the image as disjoint intervals', () => {
    expect(v('square', 'R', 'R').image).toEqual([{ lo: 0, hi: Infinity, loClosed: true, hiClosed: false }]);
    expect(v('cubicMinus', 'R', 'R').image).toEqual([{ lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false }]);
    expect(v('recip', 'pos', 'R').image).toEqual([{ lo: 0, hi: Infinity, loClosed: false, hiClosed: false }]);
    const sinHalf = v('sin', 'halfPi', 'unit').image;
    expect(sinHalf).toEqual([{ lo: -1, hi: 1, loClosed: true, hiClosed: true }]);
  });

  it('counts solutions of f(x) = c', () => {
    expect(countSolutions('square', 'R', 1)).toBe(2);
    expect(countSolutions('square', 'R', 0)).toBe(1);
    expect(countSolutions('square', 'R', -1)).toBe(0);
    expect(countSolutions('square', 'nonneg', 4)).toBe(1);
    expect(countSolutions('sin', 'R', 0.5)).toBe(Infinity);
    expect(countSolutions('sin', 'R', 2)).toBe(0);
    expect(countSolutions('sin', 'halfPi', 1)).toBe(1);
    expect(countSolutions('cubicMinus', 'R', 0)).toBe(3);
    expect(countSolutions('recip', 'pos', 0)).toBe(0);
    expect(countSolutions('exp', 'R', 0)).toBe(0);
  });
});
