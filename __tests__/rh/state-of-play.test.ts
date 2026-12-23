import { describe, expect, it, vi } from 'vitest';
import { RIEMANN_PAGES } from '@/lib/riemann-hypothesis-config';
import { zetaZeros } from '@/lib/rh/zeta';
import {
  APPROACHES,
  AS_OF,
  BOARD_ANSWERS,
  CHAIN_LINK_IDS,
  CLAIMS,
  DENSITY_HYPOTHESIS,
  DENSITY_RESULTS,
  FAMILIES,
  FLAVOURS,
  LINDELOF_EXPONENTS,
  NEWMAN_BOUNDS,
  NOT_PROVIDED,
  PROOF_BOARD,
  PROPORTION_TIMELINE,
  QUASI_RIEMANN_EDGE,
  SHORT_INTERVAL_LANDMARKS,
  STANDING,
  STATUSES,
  STATUS_LABEL,
  STRIP_LANDMARKS,
  TRUST_CHAIN,
  VERIFIED_HEIGHT,
  ZERO_FREE_REGIONS,
  advanceLineExperiment,
  bestRegion,
  bestZeroFreeWidth,
  chainVerdict,
  classicalWidth,
  densityCrossover,
  densityEnvelope,
  densityResultsBy,
  firstYear,
  lnZeroCount,
  log10ShareAllowed,
  makeLineExperiment,
  readLineExperiment,
  recordProportion,
  regionCrossoverLnT,
  regionWidth,
  scoreboard,
  shortIntervalExponent,
  vinogradovKorobovWidth,
  worstCaseDensity,
  type Entry,
} from '@/lib/rh/state-of-play';

vi.setConfig({ testTimeout: 30_000 });

const ALL_ENTRIES: Entry[] = [
  VERIFIED_HEIGHT,
  ...ZERO_FREE_REGIONS,
  ...STRIP_LANDMARKS,
  ...DENSITY_RESULTS,
  DENSITY_HYPOTHESIS,
  ...SHORT_INTERVAL_LANDMARKS,
  ...LINDELOF_EXPONENTS,
  ...PROPORTION_TIMELINE,
  ...NEWMAN_BOUNDS,
  ...APPROACHES,
  ...CLAIMS,
  ...STANDING,
];

const LISTS: Record<string, Entry[]> = {
  ZERO_FREE_REGIONS,
  STRIP_LANDMARKS,
  DENSITY_RESULTS,
  SHORT_INTERVAL_LANDMARKS,
  LINDELOF_EXPONENTS,
  PROPORTION_TIMELINE,
  NEWMAN_BOUNDS,
  APPROACHES,
  CLAIMS,
  STANDING,
};

describe('data integrity', () => {
  it('every entry has a year, people, an allowed status, text and an https source', () => {
    expect(ALL_ENTRIES.length).toBeGreaterThan(50);
    for (const entry of ALL_ENTRIES) {
      const years = typeof entry.year === 'number' ? [entry.year] : entry.year;
      for (const year of years) {
        expect(Number.isInteger(year), entry.id).toBe(true);
        expect(year, entry.id).toBeGreaterThanOrEqual(1859);
        expect(year, entry.id).toBeLessThanOrEqual(2026);
      }
      if (years.length === 2) expect(years[0], entry.id).toBeLessThan(years[1]);
      expect(entry.people.trim().length, entry.id).toBeGreaterThan(3);
      expect(STATUSES, entry.id).toContain(entry.status);
      expect(entry.text.trim().length, entry.id).toBeGreaterThan(20);
      expect(entry.sources.length, entry.id).toBeGreaterThan(0);
      for (const source of entry.sources) expect(source, entry.id).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]+\//);
    }
  });

  it('ids are unique within each list and every status has a label', () => {
    for (const [name, list] of Object.entries(LISTS)) {
      expect(new Set(list.map((e) => e.id)).size, name).toBe(list.length);
    }
    for (const status of STATUSES) expect(STATUS_LABEL[status].length).toBeGreaterThan(3);
  });

  it('timelines are in order of year', () => {
    for (const name of ['ZERO_FREE_REGIONS', 'STRIP_LANDMARKS', 'DENSITY_RESULTS', 'PROPORTION_TIMELINE', 'NEWMAN_BOUNDS', 'CLAIMS', 'STANDING']) {
      const years = LISTS[name].map(firstYear);
      for (let i = 1; i < years.length; i++) expect(years[i], `${name}[${i}]`).toBeGreaterThanOrEqual(years[i - 1]);
    }
  });

  it('every lesson link is a lesson of this module or a route', () => {
    const slugs = RIEMANN_PAGES.map((p) => p.slug);
    for (const approach of APPROACHES) {
      expect(FLAVOURS).toContain(approach.flavour);
      if (approach.lesson.startsWith('/')) continue;
      expect(slugs, approach.id).toContain(approach.lesson);
      const page = RIEMANN_PAGES.find((p) => p.slug === approach.lesson);
      expect(page?.title, approach.id).toBe(approach.lessonTitle);
    }
    for (const flavour of FLAVOURS) expect(APPROACHES.some((a) => a.flavour === flavour), flavour).toBe(true);
  });
});

/** An ISO date from the release week up to the day the facts were last checked. */
function expectDatedByAsOf(iso: string, id: string) {
  expect(iso, id).toMatch(/^2026-1[12]-\d\d$/);
  const asOf = new Date(`${AS_OF} UTC`).toISOString().slice(0, 10);
  expect(iso >= '2026-11-16' && iso <= asOf, `${id}: ${iso}`).toBe(true);
}

describe('the 2026 proof: status board', () => {
  it('every row has a question, a dated answer from the fixed set and an https source', () => {
    expect(PROOF_BOARD.length).toBeGreaterThanOrEqual(8);
    expect(new Set(PROOF_BOARD.map((r) => r.id)).size).toBe(PROOF_BOARD.length);
    for (const row of PROOF_BOARD) {
      expect(row.question.endsWith('?'), row.id).toBe(true);
      expect(BOARD_ANSWERS, row.id).toContain(row.answer);
      expectDatedByAsOf(row.date, row.id);
      expect(['primary', 'secondary']).toContain(row.basis);
      expect(row.text.length, row.id).toBeGreaterThan(40);
      expect(row.verdict.length, row.id).toBeGreaterThan(5);
      expect(row.sources.length, row.id).toBeGreaterThan(0);
      for (const source of row.sources) expect(source, row.id).toMatch(/^https:\/\//);
    }
  });

  it('records what has and has not happened as of the stated date', () => {
    const answer = (id: string) => PROOF_BOARD.find((r) => r.id === id)?.answer;
    expect(AS_OF).toBe('23 December 2026');
    expect(answer('formal-proof')).toBe('yes');
    expect(answer('machine-checked')).toBe('yes');
    expect(answer('statement')).toBe('yes');
    // What happens next: dated, and no doubt about the theorem.
    expect(answer('human-readable')).toBe('partly');
    expect(answer('refereed')).toBe('not-yet');
    expect(answer('clay')).toBe('not-yet');
    expect(PROOF_BOARD.filter((r) => r.group === 'settled').map((r) => r.id)).toEqual(['formal-proof', 'machine-checked', 'statement']);
    expect(PROOF_BOARD.filter((r) => r.group === 'settled').every((r) => r.answer === 'yes')).toBe(true);
    expect(PROOF_BOARD[0].question).toBe('Is the Riemann hypothesis proved?');
    expect(answer('generalised')).toBe('partly');
    expect(answer('idea')).toBe('partly');
  });

  it('lists each family of L-functions with a dated, sourced status', () => {
    expect(new Set(FAMILIES.map((f) => f.id)).size).toBe(FAMILIES.length);
    for (const family of FAMILIES) {
      expect(family.text.length, family.id).toBeGreaterThan(30);
      expect(family.sources.length, family.id).toBeGreaterThan(0);
      for (const source of family.sources) expect(source, family.id).toMatch(/^https:\/\//);
      // A proof or a claim has a release date; an open statement has none.
      if (family.status === 'conjectured') expect(family.released, family.id).toBeNull();
      else expectDatedByAsOf(family.released ?? '', family.id);
    }
    const status = Object.fromEntries(FAMILIES.map((f) => [f.id, f.status]));
    expect(status).toEqual({
      zeta: 'formally-verified',
      dirichlet: 'formally-verified',
      dedekind: 'formally-verified',
      'hecke-artin': 'formally-verified',
      elliptic: 'formally-verified',
      'symmetric-powers': 'claimed',
      automorphic: 'conjectured',
    });
  });

  it('says that the generalised proofs are not refereed and that the general case is open', () => {
    const row = PROOF_BOARD.find((r) => r.id === 'generalised');
    expect(row?.text).toContain('None of this has been refereed');
    expect(row?.text).toContain('names only ζ');
    expect(row?.verdict).toContain('open in general');
  });

  it('the claims record ends with the 2026 proofs and keeps the earlier claims', () => {
    const ids = CLAIMS.map((c) => c.id);
    for (const id of ['stieltjes-1885', 'rademacher-1945', 'de-branges', 'atiyah-2018']) expect(ids).toContain(id);
    expect(CLAIMS.slice(-2).map((c) => c.id)).toEqual(['alpoge-2026', 'openai-extended-2026']);
    for (const claim of CLAIMS.slice(-2)) expect(STATUS_LABEL[claim.status]).toBe('proved (machine-checked)');
    // The two other 2026 entries keep the status their sources support.
    expect(CLAIMS.filter((c) => c.status === 'claimed').map((c) => c.id)).toEqual(['openai-quasi-2026', 'masullo-2026']);
  });
});

describe('what a kernel check establishes', () => {
  it('has one link per id, each with a failure and a guard', () => {
    expect(TRUST_CHAIN.map((l) => l.id)).toEqual([...CHAIN_LINK_IDS]);
    for (const link of TRUST_CHAIN) {
      expect(link.role.length).toBeGreaterThan(30);
      expect(link.ifItFails.length).toBeGreaterThan(30);
      expect(link.guard.length).toBeGreaterThan(30);
    }
    expect(TRUST_CHAIN.filter((l) => l.checkedBy === 'people').map((l) => l.id)).toEqual(['meaning']);
    expect(NOT_PROVIDED.length).toBeGreaterThanOrEqual(3);
  });

  it('holds when every link holds, and when only the untrusted front end fails', () => {
    expect(chainVerdict([])).toEqual({ verdict: 'holds', reasons: [] });
    const frontend = chainVerdict(['frontend']);
    expect(frontend.verdict).toBe('holds');
    expect(frontend.reasons).toHaveLength(1);
  });

  it('a kernel bug is survivable only while independent checkers stand', () => {
    expect(chainVerdict(['kernel']).verdict).toBe('holds-with-less-margin');
    expect(chainVerdict(['rechecks']).verdict).toBe('holds-with-less-margin');
    expect(chainVerdict(['kernel', 'rechecks']).verdict).toBe('not-established');
  });

  it('a wrong statement, a look-alike theorem or a bad axiom is fatal whatever else holds', () => {
    for (const id of ['meaning', 'comparison', 'axioms'] as const) {
      expect(chainVerdict([id]).verdict, id).toBe('not-established');
      expect(chainVerdict([id, 'frontend']).verdict, id).toBe('not-established');
    }
    expect(chainVerdict([...CHAIN_LINK_IDS]).reasons).toHaveLength(4);
  });
});

describe('zero-free regions', () => {
  it('uses the constants of the named papers', () => {
    const constant = (id: string) => ZERO_FREE_REGIONS.find((r) => r.id === id)?.constant;
    expect(constant('kadiri-2005')).toBe(5.69693);
    expect(constant('mty-2024-classical')).toBe(5.558691);
    expect(constant('bty-2026')).toBe(4.896);
    expect(constant('ford-2002')).toBe(57.54);
    expect(constant('mty-2024-vk')).toBe(55.241);
    expect(constant('bellotti-2023')).toBe(54.004);
    expect(bestRegion('classical').id).toBe('bty-2026');
    expect(bestRegion('vinogradov-korobov').id).toBe('bellotti-2023');
  });

  it('widths are positive where proved, zero below, and decrease with height', () => {
    for (const region of ZERO_FREE_REGIONS) {
      expect(regionWidth(region, Math.log(region.validFrom) - 0.01)).toBe(0);
      let previous = Infinity;
      for (let lnT = Math.log(region.validFrom); lnT < 1e6; lnT *= 1.07) {
        const width = regionWidth(region, lnT);
        expect(width).toBeGreaterThan(0);
        expect(width).toBeLessThan(previous);
        previous = width;
      }
    }
  });

  it('every region is far thinner than the half strip at the verified height', () => {
    const lnT = Math.log(1e12);
    // 1/(R ln t) by hand at t = 10¹².
    expect(classicalWidth(5.558691, lnT)).toBeCloseTo(1 / (5.558691 * 12 * Math.LN10), 14);
    expect(classicalWidth(5.558691, lnT)).toBeCloseTo(0.00651, 5);
    expect(classicalWidth(4.896, lnT)).toBeCloseTo(0.00739, 5);
    expect(vinogradovKorobovWidth(54.004, lnT)).toBeCloseTo(0.00136, 5);
    const best = bestZeroFreeWidth(lnT);
    expect(best.region.id).toBe('bty-2026');
    expect(best.width / 0.5).toBeLessThan(0.015);
  });

  it('the Vinogradov–Korobov region is narrower below the crossover and wider above it', () => {
    const crossover = regionCrossoverLnT();
    const classical = bestRegion('classical');
    const vk = bestRegion('vinogradov-korobov');
    // L = (c/R)³ ln L.
    expect(crossover).toBeCloseTo((vk.constant / classical.constant) ** 3 * Math.log(crossover), 3);
    // t ≈ 10⁵⁵⁰⁶: far beyond any height a zero has been computed at.
    expect(crossover).toBeGreaterThan(12_600);
    expect(crossover).toBeLessThan(12_800);
    expect(Math.round(crossover / Math.LN10)).toBe(5506);
    for (let lnT = Math.log(3); lnT < crossover * 0.999; lnT *= 1.05) {
      expect(regionWidth(vk, lnT)).toBeLessThan(regionWidth(classical, lnT));
      expect(bestZeroFreeWidth(lnT).region.family).toBe('classical');
    }
    for (let lnT = crossover * 1.001; lnT < 1e9; lnT *= 1.5) {
      expect(regionWidth(vk, lnT)).toBeGreaterThan(regionWidth(classical, lnT));
      expect(bestZeroFreeWidth(lnT).region.family).toBe('vinogradov-korobov');
    }
  });

  it('the half-plane claimed in October 2026 dwarfs every older region', () => {
    expect(QUASI_RIEMANN_EDGE).toBe(0.875);
    expect((1 - QUASI_RIEMANN_EDGE) / bestZeroFreeWidth(Math.log(VERIFIED_HEIGHT.height)).width).toBeGreaterThan(15);
  });
});

describe('zero-density estimates', () => {
  const [ingham, huxley, guthMaynard] = DENSITY_RESULTS;

  it('Ingham and Huxley meet at σ = 3/4 with A = 12/5', () => {
    const sigma = densityCrossover(ingham, huxley);
    expect(sigma).toBeCloseTo(3 / 4, 11);
    expect(ingham.exponent(sigma)).toBeCloseTo(12 / 5, 11);
    expect(huxley.exponent(sigma)).toBeCloseTo(12 / 5, 11);
  });

  it('Guth–Maynard meets Ingham at σ = 7/10 with A = 30/13, and Huxley at σ = 4/5 with A = 15/7', () => {
    const left = densityCrossover(ingham, guthMaynard);
    expect(left).toBeCloseTo(7 / 10, 11);
    expect(guthMaynard.exponent(left)).toBeCloseTo(30 / 13, 11);
    const right = densityCrossover(guthMaynard, huxley);
    expect(right).toBeCloseTo(4 / 5, 11);
    expect(guthMaynard.exponent(right)).toBeCloseTo(15 / 7, 11);
  });

  it('the envelope is the pointwise minimum and its worst case is the crossover value', () => {
    for (let sigma = 0.5; sigma <= 1; sigma += 0.01) {
      const values = DENSITY_RESULTS.map((r) => r.exponent(sigma));
      expect(densityEnvelope(sigma)).toBe(Math.min(...values));
      expect(densityEnvelope(sigma, densityResultsBy(2023))).toBe(Math.min(values[0], values[1]));
      expect(densityEnvelope(sigma)).toBeLessThanOrEqual(densityEnvelope(sigma, densityResultsBy(2023)));
    }
    expect(densityResultsBy(1950).map((r) => r.id)).toEqual(['ingham-1940']);
    const before = worstCaseDensity(densityResultsBy(2023));
    expect(before.sigma).toBeCloseTo(3 / 4, 8);
    expect(before.exponent).toBeCloseTo(12 / 5, 8);
    const after = worstCaseDensity();
    expect(after.sigma).toBeCloseTo(7 / 10, 8);
    expect(after.exponent).toBeCloseTo(30 / 13, 8);
    // Guth and Maynard improve the envelope exactly between their two crossovers.
    expect(guthMaynard.exponent(0.75)).toBeLessThan(ingham.exponent(0.75));
    expect(guthMaynard.exponent(0.65)).toBeGreaterThan(ingham.exponent(0.65));
    expect(guthMaynard.exponent(0.85)).toBeGreaterThan(huxley.exponent(0.85));
  });

  it('the worst-case exponent A gives primes in intervals of length x^θ for θ > 1 − 1/A', () => {
    expect(shortIntervalExponent(12 / 5)).toBeCloseTo(7 / 12, 14);
    expect(shortIntervalExponent(30 / 13)).toBeCloseTo(17 / 30, 14);
    expect(shortIntervalExponent(DENSITY_HYPOTHESIS.exponent)).toBe(0.5);
    const theta = (id: string) => SHORT_INTERVAL_LANDMARKS.find((e) => e.id === id)?.theta;
    expect(theta('huxley-intervals')).toBeCloseTo(shortIntervalExponent(worstCaseDensity(densityResultsBy(2023)).exponent), 8);
    expect(theta('guth-maynard-intervals')).toBeCloseTo(shortIntervalExponent(worstCaseDensity().exponent), 8);
    expect(theta('rh-intervals')).toBe(0.5);
  });

  it('counts zeros and the share a density bound allows', () => {
    // N(T) ≈ (T/2π) ln(T/2πe): 649 zeros up to 1000 by the main term, against 649 computed.
    expect(Math.exp(lnZeroCount(Math.log(1000)))).toBeCloseTo((1000 / (2 * Math.PI)) * Math.log(1000 / (2 * Math.PI * Math.E)), 8);
    const zeros = zetaZeros(660);
    const counted = zeros.filter((g) => g <= 1000).length;
    expect(counted).toBe(649);
    expect(Math.abs(Math.exp(lnZeroCount(Math.log(1000))) - counted)).toBeLessThan(3);
    const lnT = 20 * Math.LN10;
    // At σ = ½ Ingham's bound is T¹ exactly: no information.
    expect(log10ShareAllowed(2, 0.5, lnT)).toBeCloseTo(-lnZeroCount(lnT) / Math.LN10 + 20, 10);
    expect(log10ShareAllowed(2.4, 0.5, lnT)).toBe(0);
    // At σ = 0.9 with A = 2.4 at most T^0.24 of about T ln T zeros.
    expect(log10ShareAllowed(2.4, 0.9, lnT)).toBeCloseTo(0.24 * 20 - lnZeroCount(lnT) / Math.LN10, 10);
    expect(log10ShareAllowed(30 / 13, 0.9, lnT)).toBeLessThan(log10ShareAllowed(2.4, 0.9, lnT));
    expect(log10ShareAllowed(2.4, 0.9, lnT)).toBeLessThan(-15);
  });
});

describe('the Lindelöf exponent and the heat-flow constant', () => {
  it('proved exponents fall with time towards 0, which follows from the 2026 proof', () => {
    const proved = LINDELOF_EXPONENTS.filter((e) => e.status === 'proved');
    expect(proved.map((e) => e.fraction)).toEqual(['1/4', '1/6', '13/84']);
    for (const e of LINDELOF_EXPONENTS) {
      const [p, q = '1'] = e.fraction.split('/');
      expect(e.exponent).toBeCloseTo(Number(p) / Number(q), 14);
    }
    for (let i = 1; i < proved.length; i++) expect(proved[i].exponent).toBeLessThan(proved[i - 1].exponent);
    expect(LINDELOF_EXPONENTS.find((e) => e.status === 'consequence')?.exponent).toBe(0);
  });

  it('the bounds on Λ bracket zero', () => {
    const lower = NEWMAN_BOUNDS.filter((b) => b.bound === 'lower');
    const upper = NEWMAN_BOUNDS.filter((b) => b.bound === 'upper');
    expect(lower.map((b) => b.value)).toEqual([0]);
    expect(upper.map((b) => b.value)).toEqual([0.22, 0.2]);
  });
});

describe('the proportion of zeros on the line', () => {
  it('is non-decreasing, with every stated share strictly between 0 and 1', () => {
    const shares = PROPORTION_TIMELINE.map((r) => r.proportion).filter((p): p is number => p !== null);
    expect(shares).toEqual([1 / 3, 2 / 5, 0.41, 0.4128, 5 / 12, 0.6725]);
    for (let i = 0; i < shares.length; i++) {
      expect(shares[i]).toBeGreaterThan(0);
      expect(shares[i]).toBeLessThan(1);
      if (i > 0) expect(shares[i]).toBeGreaterThanOrEqual(shares[i - 1]);
    }
    // The three results before Levinson give no share, and come first.
    expect(PROPORTION_TIMELINE.slice(0, 3).every((r) => r.proportion === null)).toBe(true);
    for (const r of PROPORTION_TIMELINE) {
      expect(r.headline.length).toBeGreaterThan(5);
      expect(r.method.length).toBeGreaterThan(10);
    }
    expect(recordProportion().id).toBe('alpoge-furman-2026');
    expect(recordProportion().proportion).toBeGreaterThan(2 / 3);
  });
});

describe('forcing zeros onto the line', () => {
  const run = (from: number, length: number, pieceLength: number) => {
    const experiment = makeLineExperiment(from, length, pieceLength);
    while (!advanceLineExperiment(experiment, 50)) {
      /* keep going */
    }
    return { experiment, result: readLineExperiment(experiment) };
  };

  it('advances in slices and reports partial results', () => {
    const experiment = makeLineExperiment(100, 20, 2);
    expect(experiment.pieces).toBe(10);
    expect(experiment.perPiece % 2).toBe(0);
    expect(experiment.step * experiment.perPiece * experiment.pieces).toBeCloseTo(20, 12);
    expect(readLineExperiment(experiment).piecesDone).toBe(0);
    expect(advanceLineExperiment(experiment, 0)).toBe(false);
    const partial = readLineExperiment(experiment);
    expect(partial.piecesDone).toBeLessThan(10);
    while (!advanceLineExperiment(experiment, 20)) {
      /* keep going */
    }
    expect(experiment.done).toBe(true);
    expect(readLineExperiment(experiment).piecesDone).toBe(10);
  });

  it('the fine grid sees exactly the zeros in the window', () => {
    const zeros = zetaZeros(120);
    for (const [from, length] of [
      [10, 40],
      [100, 40],
      [180, 30],
    ]) {
      const { result } = run(from, length, 2);
      const inWindow = zeros.filter((g) => g > from && g < from + length).length;
      expect(result.signChanges).toBe(inWindow);
      // The smooth count N(T) agrees to within the fluctuation S(T).
      expect(Math.abs(result.expected - inWindow)).toBeLessThan(2);
    }
  });

  it('∫Z is much smaller than ∫|Z|, and a piece is forced exactly when Z changes sign in it', () => {
    const { experiment, result } = run(100, 40, 2);
    expect(Math.abs(result.signedTotal)).toBeLessThan(0.2 * result.absoluteTotal);
    expect(result.absoluteTotal).toBeGreaterThan(20);
    const { samples, perPiece } = experiment;
    for (let piece = 0; piece < result.piecesDone; piece++) {
      let changes = 0;
      for (let k = piece * perPiece; k < (piece + 1) * perPiece; k++) if (samples[k] * samples[k + 1] < 0) changes++;
      expect(result.forced[piece]).toBe(changes > 0);
      expect(Math.abs(result.signed[piece])).toBeLessThanOrEqual(result.absolute[piece]);
    }
    expect(result.forcedCount).toBe(result.forced.filter(Boolean).length);
  });

  it('certifies a lower bound: never more than the true count, and all of it when pieces are short', () => {
    const coarse = run(100, 40, 4).result;
    const medium = run(100, 40, 1).result;
    const fine = run(100, 40, 0.1).result;
    expect(coarse.forcedCount).toBeLessThanOrEqual(10);
    expect(coarse.forcedCount).toBeLessThan(medium.forcedCount);
    expect(medium.forcedCount).toBeLessThanOrEqual(fine.forcedCount);
    expect(fine.forcedCount).toBe(fine.signChanges);
    expect(fine.signChanges).toBe(coarse.signChanges);
  });

  it('with pieces of fixed length the certified share falls as the height grows', () => {
    const low = run(100, 40, 2).result;
    const high = run(2000, 40, 2).result;
    expect(low.forcedCount).toBeLessThanOrEqual(20);
    expect(high.forcedCount).toBeLessThanOrEqual(20);
    expect(high.signChanges).toBeGreaterThan(low.signChanges);
    expect(high.forcedCount / high.expected).toBeLessThan(low.forcedCount / low.expected);
    expect(high.forcedCount / high.expected).toBeLessThan(0.6);
  });
});

describe('the scoreboard', () => {
  it('is recomputed from the stored data', () => {
    const rows = scoreboard();
    const row = (id: string) => rows.find((r) => r.id === id)!;
    expect(rows.map((r) => r.id)).toEqual(['height', 'zero-free', 'proportion', 'density', 'growth', 'newman', 'full-statement']);
    expect(row('height').value).toBe(VERIFIED_HEIGHT.height);
    expect(row('height').value).toBe(3e12);
    expect(row('zero-free').value).toBe(bestZeroFreeWidth(Math.log(3e12)).width);
    expect(row('zero-free').value).toBeCloseTo(1 / (4.896 * Math.log(3e12)), 14);
    expect(row('zero-free').known.startsWith('0.00711')).toBe(true);
    expect(row('zero-free').known).toContain('1.4%');
    expect(row('proportion').value).toBe(0.6725);
    expect(row('proportion').known).toBe('more than 67.25%');
    expect(row('density').value).toBeCloseTo(30 / 13, 8);
    expect(row('density').known).toContain('2.308');
    expect(row('density').known).toContain('σ = 0.7');
    expect(row('growth').value).toBeCloseTo(13 / 84, 14);
    expect(row('newman').known).toBe('0 ≤ Λ ≤ 0.2');
    expect(row('full-statement').status).toBe('formally-verified');
    expect(row('full-statement').known).toBe('proved 20 November 2026, certified 21 November');
    for (const r of rows) {
      expect(STATUSES).toContain(r.status);
      expect(r.hypothesis.length).toBeGreaterThan(2);
      expect(r.who).toMatch(/\d{4}/);
    }
  });
});
