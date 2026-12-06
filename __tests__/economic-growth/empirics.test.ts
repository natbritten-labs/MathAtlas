import { describe, expect, it } from 'vitest';
import { BAUMOL_16, DE_LONG, convergenceFit, convergenceSample, historicSample, impliedLambda } from '@/lib/economic-growth/convergence';
import { factorShareOfVariance, growthAccount, levelAccount, pwtTfpGrowth } from '@/lib/economic-growth/accounting';
import { NO_OPTIONS, blockingRange, blocks, DEFAULT_REPLACEMENT, runIv } from '@/lib/economic-growth/institutions';
import { DECADES, growthPairs, investmentPairs, pairCorrelation } from '@/lib/economic-growth/miracles';
import { correlation, ols } from '@/lib/economic-growth/regression';
import { pwtCodes } from '@/lib/economic-growth/pwt';

describe('convergence', () => {
  it('inverts β = −(1 − e^(−λT)) / T', () => {
    const lambda = 0.02;
    const T = 40;
    expect(impliedLambda(-(1 - Math.exp(-lambda * T)) / T, T)).toBeCloseTo(lambda, 12);
  });

  it('finds no unconditional convergence 1960–2019, but convergence conditional on the Solow variables', () => {
    const s = convergenceSample(1960, 2019);
    expect(s.length).toBeGreaterThanOrEqual(95);
    const un = convergenceFit(s, [], 59)!;
    expect(Math.abs(un.beta)).toBeLessThan(0.004);
    const cond = convergenceFit(s, ['inv', 'popGrowth', 'hc0'], 59)!;
    expect(cond.beta).toBeLessThan(-0.008);
    // Barro, Sala-i-Martin and Mankiw-Romer-Weil found speeds of about 2% a year
    expect(cond.lambda).toBeGreaterThan(0.01);
    expect(cond.lambda).toBeLessThan(0.05);
  });

  it('finds unconditional convergence since 2000, as Patel, Sandefur and Subramanian (2021) reported', () => {
    const fit = convergenceFit(convergenceSample(2000, 2019), [], 19)!;
    expect(fit.beta).toBeLessThan(-0.003);
  });

  it('shows Baumol’s sample converging more tightly than De Long’s', () => {
    const fit = (codes: string[]) => {
      const h = historicSample(codes);
      return ols(h.map((c) => c.growth), [h.map((c) => c.logY0)])!;
    };
    expect(historicSample(BAUMOL_16).length).toBe(16);
    expect(historicSample(DE_LONG).length).toBe(21);
    const b = fit(BAUMOL_16);
    const d = fit(DE_LONG);
    expect(b.coef[1]).toBeLessThan(0);
    expect(b.r2).toBeGreaterThan(d.r2);
  });
});

describe('growth accounting', () => {
  it('splits growth into parts that add up', () => {
    const g = growthAccount('KOR', 1970, 2019)!;
    expect(g.fromCapital + g.fromHuman + g.tfp).toBeCloseTo(g.output, 12);
    expect(g.alpha).toBeGreaterThan(0.2);
    expect(g.alpha).toBeLessThan(0.8);
    expect(growthAccount('KOR', 2019, 1970)).toBeNull();
  });

  it('tracks PWT’s own TFP series, which uses capital services rather than the capital stock', () => {
    const ours: number[] = [];
    const theirs: number[] = [];
    for (const c of pwtCodes()) {
      const g = growthAccount(c, 1990, 2019);
      const t = pwtTfpGrowth(c, 1990, 2019);
      if (g && t != null) {
        ours.push(g.tfp);
        theirs.push(t);
      }
    }
    expect(ours.length).toBeGreaterThan(80);
    expect(correlation(ours, theirs)).toBeGreaterThan(0.85);
    const meanAbs = ours.reduce((s, v, i) => s + Math.abs(v - theirs[i]), 0) / ours.length;
    expect(meanAbs).toBeLessThan(0.006);
  });

  it('finds Singapore’s growth mostly capital, as Young (1995) did', () => {
    const g = growthAccount('SGP', 1970, 1990)!;
    expect(g.fromCapital / g.output).toBeGreaterThan(0.6);
  });

  it('splits income levels exactly into capital, schooling and productivity', () => {
    const r = levelAccount('IND', 'USA', 2019)!;
    expect(r.capitalTerm * r.humanTerm * r.tfpTerm).toBeCloseTo(r.output, 12);
    expect(levelAccount('USA', 'USA', 2019)!.output).toBe(1);
    const { success, n } = factorShareOfVariance(2019);
    expect(n).toBeGreaterThan(100);
    // factors explain well under half of the variance (Caselli 2005)
    expect(success).toBeGreaterThan(0.05);
    expect(success).toBeLessThan(0.5);
  });
});

describe('Acemoglu, Johnson and Robinson (2001)', () => {
  it('reproduces Table 2 (OLS) and Table 4 column 1 (IV)', () => {
    const r = runIv(NO_OPTIONS)!;
    expect(r.sample.length).toBe(64);
    expect(r.ols.coef[1]).toBeCloseTo(0.52, 2);
    expect(r.ols.se[1]).toBeCloseTo(0.06, 2);
    expect(r.iv.coef[1]).toBeCloseTo(0.94, 2);
    expect(r.iv.se[1]).toBeCloseTo(0.16, 2);
    expect(r.iv.firstStage.coef[1]).toBeCloseTo(-0.61, 2);
    expect(r.iv.firstStage.se[1]).toBeCloseTo(0.13, 2);
  });

  it('weakens the first stage under Albouy’s corrections', () => {
    const base = runIv(NO_OPTIONS)!.iv.firstStageF;
    expect(runIv({ ...NO_OPTIONS, ownDataOnly: true })!.iv.firstStageF).toBeLessThan(base);
    expect(runIv({ ...NO_OPTIONS, campaignControls: true })!.iv.firstStageF).toBeLessThan(base);
    expect(runIv({ ...NO_OPTIONS, ownDataOnly: true })!.sample.length).toBe(28);
  });

  it('survives every combination of options', () => {
    const keys = Object.keys(NO_OPTIONS) as (keyof typeof NO_OPTIONS)[];
    for (let mask = 0; mask < 1 << keys.length; mask++) {
      const opts = { ...NO_OPTIONS };
      keys.forEach((k, i) => (opts[k] = Boolean(mask & (1 << i))));
      const r = runIv(opts);
      if (r) expect(Number.isFinite(r.iv.coef[1])).toBe(true);
    }
  });

  it('blocks innovation only at intermediate political competition', () => {
    const range = blockingRange(DEFAULT_REPLACEMENT)!;
    expect(range[0]).toBeGreaterThan(0.02);
    expect(range[1]).toBeLessThan(0.95);
    expect(blocks(DEFAULT_REPLACEMENT, 0)).toBe(false);
    expect(blocks(DEFAULT_REPLACEMENT, 1)).toBe(false);
    expect(blocks(DEFAULT_REPLACEMENT, (range[0] + range[1]) / 2)).toBe(true);
  });
});

describe('miracles and disasters', () => {
  it('finds growth less persistent than investment from decade to decade', () => {
    for (let i = 0; i < DECADES.length - 1; i++) {
      const g = pairCorrelation(growthPairs(i, i + 1));
      const inv = pairCorrelation(investmentPairs(i, i + 1));
      expect(g).toBeLessThan(inv);
      expect(g).toBeLessThan(0.6);
    }
  });
});
