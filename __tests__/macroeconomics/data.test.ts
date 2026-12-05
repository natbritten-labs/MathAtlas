import { describe, expect, it } from 'vitest';
import {
  CONSUMPTION_A,
  GDP_A,
  GOVERNMENT_A,
  INVESTMENT_A,
  NET_EXPORTS_A,
  NIPA_YEARS,
  REAL_GDP_A,
  REAL_GDP_Q,
  POTENTIAL_GDP_Q,
} from '@/lib/macroeconomics/data/national-accounts';
import { CPI_ITEMS, CPI_NSA_M } from '@/lib/macroeconomics/data/prices';
import { UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import { FED_FUNDS_M, M2_M } from '@/lib/macroeconomics/data/money';
import { DEPRESSION_UNEMPLOYMENT, HYPERINFLATIONS, NBER_RECESSIONS } from '@/lib/macroeconomics/data/history';
import { INDUSTRIAL_PRODUCTION_M } from '@/lib/macroeconomics/data/industrial-production';
import { annualAverage, annualizedGrowth, endYear, percentChange, startYear, valueAt } from '@/lib/macroeconomics/series';
import { dailyRate, doublingDays } from '@/lib/macroeconomics/inflation';

describe('bundled series reproduce published figures', () => {
  it('real GDP fell at a 28.0% annual rate in 2020 Q2 (BEA)', () => {
    expect(valueAt(annualizedGrowth(REAL_GDP_Q), 2020.25)).toBeCloseTo(-28.0, 0);
  });

  it('real GDP fell about 26% from 1929 to 1933 (BEA, chained dollars)', () => {
    const fall = 1 - (valueAt(REAL_GDP_A, 1933) as number) / (valueAt(REAL_GDP_A, 1929) as number);
    expect(fall).toBeGreaterThan(0.25);
    expect(fall).toBeLessThan(0.28);
  });

  it('GDP equals C + I + G + NX in every year (to rounding)', () => {
    for (let y = NIPA_YEARS.first; y <= NIPA_YEARS.last; y++) {
      const sum = [CONSUMPTION_A, INVESTMENT_A, GOVERNMENT_A, NET_EXPORTS_A].reduce((s, x) => s + (valueAt(x, y) as number), 0);
      expect(Math.abs(sum - (valueAt(GDP_A, y) as number)), String(y)).toBeLessThan(1);
    }
  });

  it('the CPI averages 100 over 1982–84 and 292.655 in 2022 (BLS)', () => {
    const cpi = annualAverage(CPI_NSA_M);
    const base = ((valueAt(cpi, 1982) as number) + (valueAt(cpi, 1983) as number) + (valueAt(cpi, 1984) as number)) / 3;
    expect(base).toBeCloseTo(100, 1);
    expect(valueAt(cpi, 2022)).toBeCloseTo(292.655, 2);
    expect(valueAt(CPI_NSA_M, 1913)).toBe(9.8);
  });

  it('12-month CPI inflation peaked at 9.1% in June 2022 (BLS)', () => {
    expect(valueAt(percentChange(CPI_NSA_M, 12), 2022 + 5 / 12)).toBeCloseTo(9.1, 1);
  });

  it('unemployment hit 14.8% in April 2020, 10.0% in October 2009 and 10.8% in late 1982 (BLS)', () => {
    expect(valueAt(UNEMPLOYMENT_M, 2020 + 3 / 12)).toBe(14.8);
    expect(valueAt(UNEMPLOYMENT_M, 2009 + 9 / 12)).toBe(10);
    expect(valueAt(UNEMPLOYMENT_M, 1982 + 11 / 12)).toBe(10.8);
  });

  it('the October 2025 CPI and unemployment rate were never published', () => {
    expect(valueAt(CPI_NSA_M, 2025 + 9 / 12)).toBeNull();
    expect(valueAt(UNEMPLOYMENT_M, 2025 + 9 / 12)).toBeNull();
  });

  it('the federal funds rate averaged 19.10% in June 1981 (Federal Reserve Board)', () => {
    expect(valueAt(FED_FUNDS_M, 1981 + 5 / 12)).toBeCloseTo(19.1, 2);
  });

  it('M2 grew about 27% in the year to February 2021, its fastest on record', () => {
    const g = percentChange(M2_M, 12);
    expect(valueAt(g, 2021 + 1 / 12)).toBeGreaterThan(25);
    expect(valueAt(g, 2021 + 1 / 12)).toBeLessThan(28);
  });

  it('industrial production fell by about half from August 1929 to mid-1932 (Federal Reserve Board)', () => {
    const peak = valueAt(INDUSTRIAL_PRODUCTION_M, 1929 + 7 / 12) as number;
    let low = Infinity;
    for (let t = 1929.5; t < 1934; t += 1 / 12) low = Math.min(low, valueAt(INDUSTRIAL_PRODUCTION_M, t) ?? Infinity);
    expect(1 - low / peak).toBeGreaterThan(0.45);
    expect(1 - low / peak).toBeLessThan(0.56);
  });

  it('potential GDP stops where actual GDP does', () => {
    expect(endYear(POTENTIAL_GDP_Q)).toBe(endYear(REAL_GDP_Q));
    expect(startYear(POTENTIAL_GDP_Q)).toBe(1949);
  });

  it('every CPI item has one value per year', () => {
    for (const item of CPI_ITEMS) expect(item.values.every((v) => Number.isFinite(v) && v > 0), item.key).toBe(true);
  });
});

describe('hand-entered tables', () => {
  it('lists the NBER cycles in order, peak before trough', () => {
    expect(NBER_RECESSIONS).toHaveLength(18);
    for (let k = 0; k < NBER_RECESSIONS.length; k++) {
      expect(NBER_RECESSIONS[k].peak < NBER_RECESSIONS[k].trough).toBe(true);
      if (k) expect(NBER_RECESSIONS[k - 1].trough < NBER_RECESSIONS[k].peak).toBe(true);
    }
    expect(NBER_RECESSIONS.at(-1)).toMatchObject({ peak: '2020-02', trough: '2020-04', peakQ: '2019-Q4' });
  });

  it('has Lebergott’s Depression peak of 24.9% in 1933 and Darby’s lower series', () => {
    const k = 1933 - DEPRESSION_UNEMPLOYMENT.firstYear;
    expect(DEPRESSION_UNEMPLOYMENT.lebergott[k]).toBe(24.9);
    DEPRESSION_UNEMPLOYMENT.darby.forEach((d, i) => expect(d).toBeLessThanOrEqual(DEPRESSION_UNEMPLOYMENT.lebergott[i]));
  });

  it('Hanke and Krus’s daily rates and doubling times follow from their monthly peaks', () => {
    for (const h of HYPERINFLATIONS) {
      expect(dailyRate(h.peakMonthlyPercent) / h.dailyPercent, h.country).toBeCloseTo(1, 1);
      const [num, unit] = h.doubling.split(' ');
      const days = parseFloat(num) / (unit === 'hours' ? 24 : 1);
      expect(doublingDays(h.peakMonthlyPercent) / days, h.country).toBeCloseTo(1, 1);
    }
  });
});
