import { describe, expect, it } from 'vitest';
import { horseRace, latitudeFit, reversalFit } from '@/lib/economic-growth/geography';
import { extremeWindows } from '@/lib/economic-growth/miracles';
import { seriesPoints } from '@/lib/economic-growth/series';

describe('geography against institutions', () => {
  it('finds richer countries further from the equator', () => {
    const f = latitudeFit()!;
    expect(f.slope).toBeGreaterThan(2);
    expect(f.n).toBeGreaterThan(140);
  });

  it('shrinks latitude once institutions are in the regression', () => {
    const geo = horseRace(['lat'], false)!;
    const both = horseRace(['lat', 'risk'], false)!;
    expect(both.terms.find((t) => t.name === 'lat')!.coef).toBeLessThan(geo.terms[0].coef);
    const ivr = horseRace(['risk', 'lat'], true)!;
    expect(ivr.instrumented).toBe(true);
    // AJR (2001) Table 4 column 2: 0.96 with latitude as a control
    expect(ivr.terms[0].coef).toBeCloseTo(0.96, 1);
    expect(horseRace([], false)).toBeNull();
  });

  it('drops the two colonies without a malaria index', () => {
    expect(horseRace(['malaria'], false)!.n).toBe(62);
  });

  it('reproduces the reversal of fortune', () => {
    expect(reversalFit('urban')!.slope).toBeCloseTo(-0.078, 3);
    expect(reversalFit('density')!.slope).toBeCloseTo(-0.38, 2);
  });
});

describe('miracles', () => {
  it('finds Korea’s fastest decade and Venezuela’s collapse', () => {
    const k = extremeWindows(seriesPoints('KOR').filter((p) => p.year >= 1950), 10)!;
    expect(k.best.rate).toBeGreaterThan(0.07);
    const v = extremeWindows(seriesPoints('VEN').filter((p) => p.year >= 1950), 10)!;
    expect(v.worst.rate).toBeLessThan(-0.04);
    expect(extremeWindows([{ year: 1, value: 1 }], 10)).toBeNull();
  });
});

import { DEFAULT_TRANSITION, transitionMiss } from '@/lib/economic-growth/demography';

describe('the demographic transition against the data', () => {
  it('fits the world better with a mid-century death decline than a medieval one', () => {
    const good = transitionMiss({ ...DEFAULT_TRANSITION, deathMid: 1930, lag: 55 }, 'WLD')!;
    const bad = transitionMiss({ ...DEFAULT_TRANSITION, deathMid: 1700, lag: 10 }, 'WLD')!;
    expect(good).toBeLessThan(bad);
    expect(transitionMiss(DEFAULT_TRANSITION, 'XXX')).toBeNull();
  });
});

import { tfpByPeriod } from '@/lib/economic-growth/future';

describe('US TFP by period', () => {
  it('grew faster in the 1960s than in the 2010s', () => {
    const t = tfpByPeriod('USA');
    expect(t[0].from).toBe(1960);
    const sixties = t.find((r) => r.from === 1960)!.growth;
    const tens = t.find((r) => r.from === 2010)!.growth;
    expect(sixties).toBeGreaterThan(tens);
  });
});
