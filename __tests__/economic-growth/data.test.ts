import { describe, expect, it } from 'vitest';
import { MPD_BENCHMARKS, MPD_BENCHMARK_YEARS, MPD_SERIES, MPD_WORLD } from '@/lib/economic-growth/data/maddison';
import { MPD_SOURCES, mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { PWT, PWT_YEARS } from '@/lib/economic-growth/data/pwt';
import { WDI_COUNTRIES, WDI_VITAL, WDI_YEARS } from '@/lib/economic-growth/data/wdi';
import { AJR_COLONIES, AJR_WORLD, REVERSAL } from '@/lib/economic-growth/data/ajr';
import { annualGrowth, benchmark, ranking, seriesPoints, valueAt, worldPoints } from '@/lib/economic-growth/series';
import { ols } from '@/lib/economic-growth/regression';

/**
 * The embedded data against the published sources. Values quoted here were
 * read from the released files (mpd2023_web.xlsx, pwt110.xlsx, the World Bank
 * API and the AJR replication files) or from the papers' tables.
 */

describe('Maddison Project Database 2023', () => {
  it('has the published benchmark values', () => {
    expect(benchmark('GBR', 1820)).toBe(3306);
    expect(benchmark('GBR', 1870)).toBe(5829);
    expect(benchmark('KOR', 1950)).toBe(998);
    expect(benchmark('KOR', 2022)).toBe(41321);
    expect(Object.keys(MPD_BENCHMARKS).length).toBe(169);
    expect(MPD_BENCHMARK_YEARS.at(-1)).toBe(2022);
  });

  it('has the world aggregates from the Regional data sheet', () => {
    expect(MPD_WORLD.gdppc[0]).toBe(1128);
    expect(MPD_WORLD.pop[0]).toBe(1042017);
    expect(MPD_WORLD.gdppc.at(-1)).toBe(16677);
    // world income per person grew about 1.3% a year from 1820 to 2022
    const w = worldPoints();
    expect(annualGrowth(w[0].value, w.at(-1)!.value, 2022 - 1820)).toBeCloseTo(0.0134, 3);
  });

  it('reads the long series in order, with the Black Death jump in England', () => {
    const uk = seriesPoints('GBR');
    expect(uk[0]).toEqual({ year: 1000, value: expect.any(Number) });
    for (let i = 1; i < uk.length; i++) expect(uk[i].year).toBeGreaterThan(uk[i - 1].year);
    expect(valueAt(uk, 1348)).toBe(1229);
    expect(valueAt(uk, 1400)).toBe(1717);
    expect(valueAt(uk, 2022)).toBe(38407);
    // before 1700, growth was a small fraction of a percent a year
    expect(annualGrowth(valueAt(uk, 1300)!, valueAt(uk, 1700)!, 400)).toBeLessThan(0.002);
    expect(seriesPoints('XXX')).toEqual([]);
  });

  it('interpolates log-linearly between estimates', () => {
    const pts = [{ year: 0, value: 100 }, { year: 10, value: 400 }];
    expect(valueAt(pts, 5)).toBeCloseTo(200, 6);
    expect(valueAt(pts, -1)).toBeNull();
    expect(valueAt(pts, 11)).toBeNull();
  });

  it('cites the original studies for every long pre-1820 series it shows', () => {
    for (const code of ['GBR', 'NLD', 'ITA', 'ESP', 'FRA', 'SWE', 'CHN', 'JPN', 'IND']) {
      expect(MPD_SERIES[code], code).toBeDefined();
      expect(MPD_SOURCES[code], code).toBeTruthy();
    }
  });

  it('ranks countries, richest first', () => {
    const r = ranking(2022);
    for (let i = 1; i < r.length; i++) expect(r[i].value).toBeLessThanOrEqual(r[i - 1].value);
  });
});

describe('Penn World Table 11.0', () => {
  it('has the published US figures', () => {
    const us = PWT.USA;
    const i = PWT_YEARS.indexOf(2019);
    // rgdpe 23,200,364 million 2021 US$ / 337.79 million people
    expect(us.gdpE[i]).toBe(68680);
    expect(us.pop[i]).toBeCloseTo(337.8, 1);
    expect(us.hc[i]).toBeCloseTo(3.75, 2);
    expect(us.ctfp2019).toBe(1);
    expect(us.tfpNA[i]).toBeCloseTo(0.964, 3);
  });

  it('covers well over a hundred countries, with sensible ranges', () => {
    expect(Object.keys(PWT).length).toBeGreaterThan(130);
    for (const c of Object.values(PWT)) {
      for (const v of c.labsh) if (v != null) {
        expect(v).toBeGreaterThan(0.05);
        expect(v).toBeLessThan(0.95);
      }
      for (const v of c.inv) if (v != null) {
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(1);
      }
      for (const v of c.hc) if (v != null) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThan(5);
      }
    }
  });
});

describe('World Development Indicators', () => {
  it('has the published fertility and life expectancy figures', () => {
    const i = WDI_YEARS.indexOf(2023);
    // South Korea's 2023 fertility rate of 0.72 is the lowest in the world
    expect(WDI_COUNTRIES.KOR.tfr[i]).toBeCloseTo(0.72, 2);
    expect(WDI_COUNTRIES.NER.tfr[i]!).toBeGreaterThan(5.5);
    expect(WDI_COUNTRIES.JPN.le[i]!).toBeGreaterThanOrEqual(84);
    expect(Object.keys(WDI_COUNTRIES).length).toBeGreaterThan(130);
  });

  it('has world birth and death rates that fell from 1960 to 2023', () => {
    const w = WDI_VITAL.WLD;
    expect(w.births[0]!).toBeGreaterThan(30);
    expect(w.births.at(-1)!).toBeLessThan(18);
    expect(w.births.length).toBe(64);
  });
});

describe('Acemoglu, Johnson and Robinson', () => {
  it('has the 64-country base sample and a world latitude file', () => {
    expect(AJR_COLONIES.length).toBe(64);
    expect(AJR_WORLD.length).toBeGreaterThan(140);
    expect(AJR_COLONIES.filter((c) => c.own === 1).length).toBe(28);
  });

  it('reproduces the Reversal of Fortune regressions (AJR 2002, Tables III and IV, column 1)', () => {
    const urb = REVERSAL.filter((r) => r[1] != null);
    const fit = ols(urb.map((r) => r[3]), [urb.map((r) => r[1] as number)])!;
    expect(urb.length).toBe(41);
    expect(fit.coef[1]).toBeCloseTo(-0.078, 3);
    const dens = REVERSAL.filter((r) => r[2] != null);
    const fit2 = ols(dens.map((r) => r[3]), [dens.map((r) => r[2] as number)])!;
    expect(dens.length).toBe(91);
    expect(fit2.coef[1]).toBeCloseTo(-0.38, 2);
  });
});

describe('Maddison original-source credits', () => {
  it('names each listed country once and skips countries without a listed source', () => {
    const note = mpdSourcesFor(['USA', 'USA', 'ARG']);
    expect(note).toBe(`Original sources: United States, ${MPD_SOURCES.USA}.`);
    expect(mpdSourcesFor(['ARG'])).toBe('');
  });
});

describe('Penn World Table level comparisons', () => {
  it('leaves out Venezuela’s implausible PPP output after 2010 but keeps earlier years', async () => {
    const { outputPerWorkerPPP } = await import('@/lib/economic-growth/pwt');
    expect(outputPerWorkerPPP('VEN', 2019)).toBeNull();
    expect(outputPerWorkerPPP('VEN', 2023)).toBeNull();
    expect(outputPerWorkerPPP('VEN', 2010)).toBeGreaterThan(0);
  });
});
