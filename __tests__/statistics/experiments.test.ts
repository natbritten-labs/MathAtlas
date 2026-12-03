import { describe, expect, it } from 'vitest';
import {
  ARMITAGE_1969, FIELD_COLS, FIELD_NOISE, FIELD_PLOTS, FIELD_ROWS, FIELD_SLOPE, LOOK_OPTIONS, NAIVE_Z, OBRIEN_FLEMING_Z,
  POCOCK_Z, POLIO_1954, POLIO_DEFAULTS, POLIO_SIZES, STOPPING_RULES, SYSTEMATIC_LAYOUTS, addEstimate, addTrial,
  blockedLayout, blockedTheory, boundary, criticalValue, designCharacteristics, efficacyEstimate, fieldBlocks,
  fieldFertility, finalDrift, fixedLayoutTheory, harvest, newEstimateTally, newSequentialTally,
  operatingCharacteristics, pFromZ, polioExpected, polioSimulate, randomisedLayout, randomisedTheory, runTrial,
  seasonEstimate, solveBoundaryConstant, systematicLayout, tallyMean, tallySd, treatmentEstimate,
  type Layout, type SequentialDesign, type StoppingRule,
} from '@/lib/statistics/experiments';
import { SALK } from '@/lib/statistics/datasets';
import { mean, sd } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';

/** Standard error of a simulated proportion p over `reps` repetitions. */
const binomialSe = (p: number, reps: number) => Math.sqrt((p * (1 - p)) / reps);

const SEASONS = 4000;
const EFFECT = 2;

/** Estimates from many seasons; `layout` is called afresh each season. */
function seasons(seed: number, fertility: Float64Array, layout: (rng: () => number) => Layout): number[] {
  const rng = mulberry32(seed);
  const out: number[] = [];
  for (let i = 0; i < SEASONS; i++) out.push(seasonEstimate(rng, fertility, layout(rng), EFFECT));
  return out;
}

describe('the field and its layouts', () => {
  it('fertility is centred, and the gradient runs the way the angle says', () => {
    for (const angle of [0, 45, 90, 200]) {
      const f = fieldFertility(angle, 3);
      expect(f.length).toBe(FIELD_PLOTS);
      expect(mean(f)).toBeCloseTo(0, 10);
    }
    // with no patches, the east–west gradient is exactly the slope per column
    const east = fieldFertility(0, 1, FIELD_SLOPE, 0);
    expect(east[1] - east[0]).toBeCloseTo(FIELD_SLOPE, 12);
    expect(east[FIELD_COLS] - east[0]).toBeCloseTo(0, 12);
    const south = fieldFertility(90, 1, FIELD_SLOPE, 0);
    expect(south[FIELD_COLS] - south[0]).toBeCloseTo(FIELD_SLOPE, 12);
    expect(south[1] - south[0]).toBeCloseTo(0, 12);
    // the same seed gives the same patches
    expect(Array.from(fieldFertility(30, 7))).toEqual(Array.from(fieldFertility(30, 7)));
  });

  it('every design treats half the plots, and blocks are balanced', () => {
    const rng = mulberry32(1);
    const count = (layout: Layout, plots: number[]) => plots.reduce((s, p) => s + layout[p], 0);
    const all = Array.from({ length: FIELD_PLOTS }, (_, i) => i);
    for (const kind of SYSTEMATIC_LAYOUTS) expect(count(systematicLayout(kind), all)).toBe(FIELD_PLOTS / 2);
    for (let rep = 0; rep < 50; rep++) {
      expect(count(randomisedLayout(rng), all)).toBe(FIELD_PLOTS / 2);
      for (const direction of ['columns', 'rows'] as const) {
        const layout = blockedLayout(rng, direction);
        const blocks = fieldBlocks(direction);
        expect(blocks.length).toBe(direction === 'columns' ? FIELD_COLS : FIELD_ROWS);
        for (const block of blocks) expect(count(layout, block)).toBe(block.length / 2);
      }
    }
  });

  it('randomisation gives every plot the same chance of treatment', () => {
    const rng = mulberry32(2);
    const reps = 4000;
    const hits = new Float64Array(FIELD_PLOTS);
    for (let rep = 0; rep < reps; rep++) randomisedLayout(rng).forEach((t, i) => (hits[i] += t));
    // each frequency has standard error 0.0079; allow 4 of them across 48 plots
    for (const h of hits) expect(Math.abs(h / reps - 0.5)).toBeLessThan(4 * binomialSe(0.5, reps));
  });

  it('the estimate is the difference of group means', () => {
    const layout = systematicLayout('halves');
    const rng = mulberry32(3);
    const fertility = fieldFertility(0, 1);
    const yields = harvest(rng, fertility, layout, EFFECT);
    const treated = Array.from(yields).filter((_, i) => layout[i]);
    const control = Array.from(yields).filter((_, i) => !layout[i]);
    expect(treatmentEstimate(yields, layout)).toBeCloseTo(mean(treated) - mean(control), 12);
    expect(treatmentEstimate(yields, new Uint8Array(FIELD_PLOTS))).toBeNaN();
    // with no noise the estimate is the effect plus the layout's fertility imbalance
    const exact = harvest(rng, fertility, layout, EFFECT, 0);
    expect(treatmentEstimate(exact, layout)).toBeCloseTo(EFFECT + fixedLayoutTheory(fertility, layout).bias, 10);
  });
});

describe('4,000 seasons under each design', () => {
  const fertility = fieldFertility(0, 1);

  it('complete randomisation is unbiased, with the standard deviation theory gives', () => {
    const est = seasons(11, fertility, (rng) => randomisedLayout(rng));
    const theory = randomisedTheory(fertility);
    // the mean of 4,000 estimates has standard error sd/√4000; 3 of them, so that a true
    // statement fails 1 time in 370 instead of 1 in 20
    expect(Math.abs(mean(est) - EFFECT)).toBeLessThan((3 * sd(est)) / Math.sqrt(SEASONS));
    // a simulated sd has relative standard error about 1/√(2·4000) = 1.1%; allow 5%
    expect(sd(est) / theory.sd).toBeGreaterThan(0.95);
    expect(sd(est) / theory.sd).toBeLessThan(1.05);
  });

  it('randomised blocks are unbiased, and tighter when the blocks run across the gradient', () => {
    const blocked = seasons(12, fertility, (rng) => blockedLayout(rng, 'columns'));
    const complete = seasons(13, fertility, (rng) => randomisedLayout(rng));
    const theory = blockedTheory(fertility, 'columns');
    expect(Math.abs(mean(blocked) - EFFECT)).toBeLessThan((3 * sd(blocked)) / Math.sqrt(SEASONS));
    expect(sd(blocked) / theory.sd).toBeGreaterThan(0.95);
    expect(sd(blocked) / theory.sd).toBeLessThan(1.05);
    // the gradient rises to the east, so north–south strips are homogeneous blocks
    expect(sd(blocked)).toBeLessThan(0.6 * sd(complete));
    expect(theory.sd).toBeLessThan(0.6 * randomisedTheory(fertility).sd);
  });

  it('blocks that run along the gradient are still unbiased but gain almost nothing', () => {
    const along = seasons(14, fertility, (rng) => blockedLayout(rng, 'rows'));
    expect(Math.abs(mean(along) - EFFECT)).toBeLessThan((3 * sd(along)) / Math.sqrt(SEASONS));
    expect(blockedTheory(fertility, 'rows').sd).toBeGreaterThan(0.9 * randomisedTheory(fertility).sd);
    expect(sd(along) / blockedTheory(fertility, 'rows').sd).toBeGreaterThan(0.95);
    expect(sd(along) / blockedTheory(fertility, 'rows').sd).toBeLessThan(1.05);
  });

  it('a systematic layout aligned with the gradient is biased by what the gradient implies', () => {
    // without patches: the east half sits 4 columns further up the gradient than the west half,
    // and alternate strips sit one column further up
    const smooth = fieldFertility(0, 1, FIELD_SLOPE, 0);
    expect(fixedLayoutTheory(smooth, systematicLayout('halves')).bias).toBeCloseTo((FIELD_COLS / 2) * FIELD_SLOPE, 10);
    expect(fixedLayoutTheory(smooth, systematicLayout('strips')).bias).toBeCloseTo(FIELD_SLOPE, 10);
    expect(fixedLayoutTheory(smooth, systematicLayout('checkerboard')).bias).toBeCloseTo(0, 10);
    // turn the gradient through a right angle and the same layouts are balanced
    const turned = fieldFertility(90, 1, FIELD_SLOPE, 0);
    expect(fixedLayoutTheory(turned, systematicLayout('halves')).bias).toBeCloseTo(0, 10);
    expect(fixedLayoutTheory(turned, systematicLayout('strips')).bias).toBeCloseTo(0, 10);

    // simulated seasons on the patchy field: the bias stays, however many seasons are averaged
    const layout = systematicLayout('halves');
    const theory = fixedLayoutTheory(fertility, layout);
    const est = seasons(15, fertility, () => layout);
    expect(theory.sd).toBeCloseTo(FIELD_NOISE * Math.sqrt(4 / FIELD_PLOTS), 12);
    expect(Math.abs(mean(est) - (EFFECT + theory.bias))).toBeLessThan((3 * theory.sd) / Math.sqrt(SEASONS));
    expect(theory.bias).toBeGreaterThan(3);
    expect(sd(est) / theory.sd).toBeGreaterThan(0.95);
    expect(sd(est) / theory.sd).toBeLessThan(1.05);
  });

  it('the running tally reproduces the mean, the standard deviation and the counts', () => {
    const est = seasons(16, fertility, (rng) => randomisedLayout(rng)).slice(0, 500);
    const tally = newEstimateTally(-5, 9, 56);
    est.forEach((e) => addEstimate(tally, e));
    addEstimate(tally, NaN);
    expect(tally.n).toBe(500);
    expect(tallyMean(tally)).toBeCloseTo(mean(est), 10);
    expect(tallySd(tally)).toBeCloseTo(sd(est), 8);
    expect(tally.counts.reduce((s, c) => s + c, 0)).toBe(500);
    expect(tallySd(newEstimateTally(0, 1, 4))).toBeNaN();
  });
});

describe('the 1954 polio trial', () => {
  it('the textbook rates for the randomised arms are the exact counts, rounded', () => {
    const per100k = (cases: number, n: number) => (cases / n) * 100_000;
    expect(Math.round(per100k(SALK.vaccine.cases, SALK.vaccine.children))).toBe(POLIO_1954.randomised.vaccine.rate);
    expect(Math.round(per100k(SALK.placebo.cases, SALK.placebo.children))).toBe(POLIO_1954.randomised.control.rate);
    // the puzzle: refusers' children had less polio than the placebo group
    expect(POLIO_1954.randomised.noConsent.rate).toBeLessThan(POLIO_1954.randomised.control.rate);
    // and the observed-control comparison is the less favourable to the vaccine
    const ratio = (d: { vaccine: { rate: number }; control: { rate: number } }) => d.vaccine.rate / d.control.rate;
    expect(ratio(POLIO_1954.observed)).toBeGreaterThan(ratio(POLIO_1954.randomised));
  });

  it('the model reproduces the pattern when consenting families are at higher risk', () => {
    const t = polioExpected(POLIO_DEFAULTS);
    // no-consent rate lies between the vaccinated and the placebo rates
    expect(t.randomised.noConsent.rate).toBeGreaterThan(t.randomised.vaccine.rate);
    expect(t.randomised.noConsent.rate).toBeLessThan(t.randomised.control.rate);
    // the randomised comparison recovers the true efficacy exactly
    expect(efficacyEstimate(t.randomised)).toBeCloseTo(POLIO_DEFAULTS.efficacy, 12);
    // the observed-control ratio is closer to 1: the benefit is understated
    const ratio = (d: typeof t.randomised) => d.vaccine.rate / d.control.rate;
    expect(ratio(t.observed)).toBeGreaterThan(ratio(t.randomised));
    expect(ratio(t.observed)).toBeLessThan(1);
    expect(efficacyEstimate(t.observed)).toBeLessThan(POLIO_DEFAULTS.efficacy - 0.05);
    // closed form: 1 − r(1 − e)/(c·r + 1 − c)
    const { consentRate: c, riskRatio: r, efficacy: e } = POLIO_DEFAULTS;
    expect(efficacyEstimate(t.observed)).toBeCloseTo(1 - (r * (1 - e)) / (c * r + 1 - c), 12);
    // group sizes add up
    expect(t.randomised.vaccine.size + t.randomised.control.size + t.randomised.noConsent.size).toBeCloseTo(POLIO_SIZES.randomised, 6);
    expect(t.observed.vaccine.size + t.observed.noConsent.size).toBeCloseTo(POLIO_SIZES.gradeTwo, 6);
  });

  it('with consent unrelated to risk the two designs agree; with lower-risk consenters the bias reverses', () => {
    const neutral = polioExpected({ ...POLIO_DEFAULTS, riskRatio: 1 });
    expect(efficacyEstimate(neutral.observed)).toBeCloseTo(POLIO_DEFAULTS.efficacy, 12);
    expect(efficacyEstimate(neutral.randomised)).toBeCloseTo(POLIO_DEFAULTS.efficacy, 12);
    expect(neutral.randomised.noConsent.rate).toBeCloseTo(neutral.randomised.control.rate, 12);
    const reversed = polioExpected({ ...POLIO_DEFAULTS, riskRatio: 0.6 });
    expect(efficacyEstimate(reversed.observed)).toBeGreaterThan(POLIO_DEFAULTS.efficacy);
    expect(efficacyEstimate(reversed.randomised)).toBeCloseTo(POLIO_DEFAULTS.efficacy, 12);
    // if everyone consents there is nobody to dilute the controls
    const everyone = polioExpected({ ...POLIO_DEFAULTS, consentRate: 1 });
    expect(efficacyEstimate(everyone.observed)).toBeCloseTo(POLIO_DEFAULTS.efficacy, 12);
  });

  it('without blinding, shifted diagnoses flatter the vaccine in the randomised trial', () => {
    const open = polioExpected({ ...POLIO_DEFAULTS, blind: false, diagnosticShift: 0.15 });
    const { efficacy: e } = POLIO_DEFAULTS;
    expect(efficacyEstimate(open.randomised)).toBeCloseTo(1 - ((1 - e) * 0.85) / 1.15, 12);
    expect(efficacyEstimate(open.randomised)).toBeGreaterThan(e + 0.05);
    // a vaccine that does nothing appears to work
    const useless = polioExpected({ ...POLIO_DEFAULTS, efficacy: 0, blind: false, diagnosticShift: 0.15 });
    expect(efficacyEstimate(useless.randomised)).toBeCloseTo(1 - 0.85 / 1.15, 12);
    // while blind, the shift setting changes nothing
    expect(polioExpected({ ...POLIO_DEFAULTS, diagnosticShift: 0.3 })).toEqual(polioExpected(POLIO_DEFAULTS));
  });

  it('simulated trials scatter about the expected rates as Poisson counts should', () => {
    const expected = polioExpected(POLIO_DEFAULTS);
    const rng = mulberry32(21);
    const reps = 2000;
    const rates: number[] = [];
    const estimates: number[] = [];
    for (let i = 0; i < reps; i++) {
      const t = polioSimulate(rng, POLIO_DEFAULTS);
      rates.push(t.randomised.control.rate);
      estimates.push(efficacyEstimate(t.randomised));
      expect(Number.isInteger(t.observed.vaccine.cases)).toBe(true);
    }
    // a Poisson count with mean m has sd √m; as a rate that is rate/√m
    const m = expected.randomised.control.cases;
    const rateSd = expected.randomised.control.rate / Math.sqrt(m);
    expect(Math.abs(mean(rates) - expected.randomised.control.rate)).toBeLessThan((3 * rateSd) / Math.sqrt(reps));
    expect(sd(rates) / rateSd).toBeGreaterThan(0.92);
    expect(sd(rates) / rateSd).toBeLessThan(1.08);
    // the randomised estimate is centred on the truth: one trial's estimate has sd about 0.06,
    // so the mean of 2,000 has standard error 0.0013 (plus a ratio-estimate bias well under 0.005)
    expect(Math.abs(mean(estimates) - POLIO_DEFAULTS.efficacy)).toBeLessThan(0.01);
  });
});

describe('repeated looks at accumulating data', () => {
  const simulate = (seed: number, design: SequentialDesign, effect: number, reps: number) => {
    const rng = mulberry32(seed);
    const tally = newSequentialTally();
    for (let i = 0; i < reps; i++) addTrial(tally, runTrial(rng, design, effect));
    return { rate: tally.rejected / tally.trials, meanN: tally.totalN / tally.trials };
  };

  it('exact integration reproduces Armitage, McPherson and Rowe (1969)', () => {
    for (const looks of LOOK_OPTIONS) {
      const oc = operatingCharacteristics(boundary('naive', looks));
      expect(Math.abs(oc.reject - ARMITAGE_1969[looks])).toBeLessThan(0.0006);
      expect(oc.stopAt.reduce((s, p) => s + p, 0)).toBeCloseTo(oc.reject, 10);
    }
    expect(operatingCharacteristics([NAIVE_Z]).reject).toBeCloseTo(0.05, 6);
    expect(pFromZ(NAIVE_Z)).toBeCloseTo(0.05, 6);
    expect(pFromZ(-2.5758)).toBeCloseTo(0.01, 4);
  });

  it('simulated false-positive rates for 1, 2, 5, 10 and 20 looks match the classical figures', () => {
    // 20,000 experiments: the standard error is at most 0.31 points, so one point is over 3 se
    const reps = 20000;
    const classical: [number, number][] = [[1, 0.05], [2, 0.083], [5, 0.142], [10, 0.193], [20, 0.248]];
    classical.forEach(([looks, expected], i) => {
      const { rate } = simulate(100 + i, { looks, maxN: 1000, rule: 'naive' }, 0, reps);
      expect(Math.abs(rate - expected)).toBeLessThan(0.01);
      expect(binomialSe(expected, reps)).toBeLessThan(0.0032);
    });
  });

  it('looking after every visitor is far worse still', () => {
    const { rate } = simulate(7, { looks: 500, maxN: 500, rule: 'naive' }, 0, 3000);
    expect(rate).toBeGreaterThan(0.4);
  });

  it('the Pocock and O’Brien–Fleming values restore an overall 5%', () => {
    expect(criticalValue('pocock', 5, 1)).toBe(2.413);
    expect(criticalValue('pocock', 5, 5)).toBe(2.413);
    expect(criticalValue('obrienFleming', 5, 5)).toBeCloseTo(2.04, 12);
    expect(criticalValue('obrienFleming', 5, 1)).toBeCloseTo(4.562, 3);
    expect(() => criticalValue('pocock', 7, 1)).toThrow();
    // exactly, for every number of looks offered (three-decimal constants: within 0.05 points)
    for (const looks of LOOK_OPTIONS) {
      for (const rule of STOPPING_RULES) {
        if (rule === 'naive') continue;
        expect(Math.abs(operatingCharacteristics(boundary(rule, looks)).reject - 0.05)).toBeLessThan(0.0005);
      }
    }
    // by simulation for 5 looks: 20,000 experiments, standard error 0.15 points; 0.7 points is over 4 se
    const reps = 20000;
    (['pocock', 'obrienFleming'] as StoppingRule[]).forEach((rule, i) => {
      const { rate } = simulate(200 + i, { looks: 5, maxN: 1000, rule }, 0, reps);
      expect(Math.abs(rate - 0.05)).toBeLessThan(0.007);
    });
  });

  it('solving for the constants recovers the published tables', () => {
    expect(solveBoundaryConstant('pocock', 2)).toBeCloseTo(POCOCK_Z[2], 3);
    expect(solveBoundaryConstant('pocock', 5)).toBeCloseTo(POCOCK_Z[5], 3);
    expect(solveBoundaryConstant('pocock', 10)).toBeCloseTo(POCOCK_Z[10], 3);
    expect(solveBoundaryConstant('obrienFleming', 2)).toBeCloseTo(OBRIEN_FLEMING_Z[2], 3);
    expect(solveBoundaryConstant('obrienFleming', 5)).toBeCloseTo(OBRIEN_FLEMING_Z[5], 3);
    expect(solveBoundaryConstant('obrienFleming', 10)).toBeCloseTo(OBRIEN_FLEMING_Z[10], 3);
    expect(solveBoundaryConstant('pocock', 1)).toBeCloseTo(NAIVE_Z, 4);
  });

  it('a recorded path does not change the decision, and looks only where the design looks', () => {
    const design: SequentialDesign = { looks: 5, maxN: 500, rule: 'naive' };
    for (let seed = 1; seed <= 200; seed++) {
      const path = new Float32Array(101);
      const outcome = runTrial(mulberry32(seed), design, 0, path);
      // the first look (every 20th recorded step) at which the path is outside ±1.96
      let first = 0;
      for (let k = 1; k <= 5 && !first; k++) if (Math.abs(path[k * 20]) >= NAIVE_Z) first = k;
      expect(outcome.rejected).toBe(first > 0);
      expect(outcome.look).toBe(first || 5);
      expect(outcome.stoppedAt).toBe((first || 5) * 100);
      expect(outcome.z).toBeCloseTo(path[(first || 5) * 20], 5);
      expect(path[0]).toBe(0);
    }
    expect(() => runTrial(mulberry32(1), { looks: 3, maxN: 300, rule: 'naive' }, 0, new Float32Array(101))).toThrow();
    // a visitor-by-visitor path with a look after every visitor
    const path = new Float32Array(201);
    const every = runTrial(mulberry32(3), { looks: 200, maxN: 200, rule: 'naive' }, 0, path);
    const firstOutside = Array.from(path).findIndex((z, i) => i > 0 && Math.abs(z) >= NAIVE_Z);
    expect(every.stoppedAt).toBe(firstOutside === -1 ? 200 : firstOutside);
  });

  it('with a real effect, simulation agrees with the exact power and average sample size', () => {
    const reps = 8000;
    const effect = 0.2;
    (['naive', 'pocock', 'obrienFleming'] as StoppingRule[]).forEach((rule, i) => {
      const design: SequentialDesign = { looks: 5, maxN: 500, rule };
      const exact = designCharacteristics(design, effect)!;
      const sim = simulate(300 + i, design, effect, reps);
      // power: standard error at most 0.56 points over 8,000 experiments; allow 2 points
      expect(Math.abs(sim.rate - exact.reject)).toBeLessThan(0.02);
      // stopping times range over 100..500, so their sd is under 200 and the mean's se under 2.3; allow 8
      expect(Math.abs(sim.meanN - exact.expectedN)).toBeLessThan(8);
    });
    expect(designCharacteristics({ looks: 500, maxN: 500, rule: 'naive' }, 0)).toBeNull();
    expect(finalDrift(0.2, 200)).toBeCloseTo(2, 12);
  });

  it('sequential designs with honest boundaries need fewer visitors on average at comparable power', () => {
    // an effect a fixed design of 500 per arm detects 90% of the time: drift 1.96 + 1.2816
    const maxN = 500;
    const effect = (NAIVE_Z + 1.2816) / Math.sqrt(maxN / 2);
    const fixed = designCharacteristics({ looks: 1, maxN, rule: 'naive' }, effect)!;
    expect(fixed.reject).toBeCloseTo(0.9, 3);
    expect(fixed.expectedN).toBe(maxN);

    // O'Brien–Fleming with the same maximum: power within 1.5 points, far fewer visitors on average
    const obf = designCharacteristics({ looks: 5, maxN, rule: 'obrienFleming' }, effect)!;
    expect(fixed.reject - obf.reject).toBeGreaterThan(0);
    expect(fixed.reject - obf.reject).toBeLessThan(0.015);
    expect(obf.expectedN).toBeLessThan(0.8 * maxN);

    // Pocock pays more at the same maximum, so compare it with its maximum raised by 21%
    const pocockSame = designCharacteristics({ looks: 5, maxN, rule: 'pocock' }, effect)!;
    expect(pocockSame.reject).toBeLessThan(obf.reject);
    const pocock = designCharacteristics({ looks: 5, maxN: 605, rule: 'pocock' }, effect)!;
    expect(Math.abs(pocock.reject - 0.9)).toBeLessThan(0.01);
    expect(pocock.expectedN).toBeLessThan(0.75 * maxN);

    // with no effect, honest designs almost always run to the end
    const nullObf = designCharacteristics({ looks: 5, maxN, rule: 'obrienFleming' }, 0)!;
    expect(nullObf.expectedN).toBeGreaterThan(0.98 * maxN);
  });
});
