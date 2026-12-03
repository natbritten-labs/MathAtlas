import { describe, expect, it } from 'vitest';
import { integrate } from '@/lib/qft/numerics';
import { QFT_PAGES } from '@/lib/quantum-field-theory-config';
import { G2_MEASURED } from '@/lib/qft/gauge';
import {
  ATMOSPHERIC_SPLITTING,
  AXIOMS,
  AXIOM_SOURCES,
  COSMOLOGY,
  DIMENSIONS,
  DONOGHUE_SOURCE,
  HIGGS_BETA,
  HIGGS_MASS,
  HIGGS_VEV,
  LADDER,
  LADDER_RANGE,
  OPEN_QUESTIONS,
  PHI4_BETA,
  PLANCK_MASS,
  RIGOUR_GRID,
  RIGOUR_STATUSES,
  SCOREBOARD,
  SECTORS,
  TEST_STATUSES,
  THEORY_KINDS,
  TOP_MASS,
  TRIVIALITY_SOURCES,
  UNITARITY_SOURCES,
  WEAK,
  WEINBERG_SOURCE,
  contactAmplitude,
  contactError,
  contactPartialWave,
  darkEnergyScale,
  exchangeAmplitude,
  exchangePartialWave,
  exchangePartialWaveIntegrand,
  fermiConstantFrom,
  formatNumber,
  formatQuoted,
  higgsFineTuning,
  higgsMassBound,
  higgsMassCorrection,
  landauPoleLog10,
  minimumNeutrinoMass,
  naiveVacuumScale,
  neutrinoMass,
  precisionOf,
  pullOf,
  rayleighRatio,
  renormalisedCoupling,
  rigourCell,
  rungAt,
  seesawScale,
  statusCounts,
  trivialityBound,
  unitarityScale,
  vacuumEnergyMismatch,
  yearOf,
  type Source,
} from '@/lib/qft/state-of-play';

const SLUGS = new Set(QFT_PAGES.map((p) => p.slug));
const MODULE_ROUTES = new Set(['/particle-physics', '/string-theory', '/loop-quantum-gravity', '/lie-groups', '/relativity']);

function expectSources(sources: Source[]) {
  expect(sources.length).toBeGreaterThan(0);
  for (const s of sources) {
    expect(s.url.startsWith('https://')).toBe(true);
    expect(s.citation.trim().length).toBeGreaterThan(10);
  }
}

describe('Fermi’s contact interaction against W exchange', () => {
  it('gets the Fermi constant from g and the W mass within 2%', () => {
    expect(Math.abs(fermiConstantFrom() / 1.166e-5 - 1)).toBeLessThan(0.02);
    expect(Math.abs(fermiConstantFrom() / WEAK.fermiConstant - 1)).toBeLessThan(0.02);
    expect(HIGGS_VEV).toBeCloseTo(246.22, 1);
  });

  it('agrees with the full amplitude at 1 MeV and differs by order one at the W mass', () => {
    expect(Math.abs(contactAmplitude() / exchangeAmplitude(1e-3) - 1)).toBeLessThan(1e-6);
    expect(contactAmplitude() / exchangeAmplitude(WEAK.mW)).toBeCloseTo(2, 12);
    for (const q of [1e-3, 0.1, 5, 80, 400]) {
      expect(contactAmplitude() / exchangeAmplitude(q) - 1).toBeCloseTo(contactError(q), 9);
    }
  });

  it('has a partial wave that matches the angular average of the W propagator', () => {
    for (const e of [1, 30, 80, 300, 1000]) {
      const numeric = integrate((c) => exchangePartialWaveIntegrand(e, c), -1, 1, 20000);
      expect(numeric / exchangePartialWave(e)).toBeCloseTo(1, 8);
    }
    // Far below the W mass the two descriptions coincide.
    expect(exchangePartialWave(0.1) / contactPartialWave(0.1)).toBeCloseTo(1, 5);
  });

  it('violates unitarity at 617 GeV in the contact theory and not with the W', () => {
    expect(unitarityScale()).toBeGreaterThan(615);
    expect(unitarityScale()).toBeLessThan(619);
    expect(contactPartialWave(unitarityScale())).toBeCloseTo(0.5, 12);
    expect(unitarityScale(1)).toBeGreaterThan(868);
    expect(unitarityScale(1)).toBeLessThan(876);
    // With the W restored the partial wave is still far below the bound at 1 TeV and beyond.
    expect(exchangePartialWave(1000)).toBeLessThan(0.1);
    expect(exchangePartialWave(1e6)).toBeLessThan(0.5);
    expectSources(UNITARITY_SOURCES);
    expectSources(WEAK.sources);
  });
});

describe('the ladder of effective theories', () => {
  it('covers the whole energy axis without gaps or overlaps', () => {
    expect(LADDER[0].from).toBe(LADDER_RANGE[0]);
    expect(LADDER[LADDER.length - 1].to).toBe(LADDER_RANGE[1]);
    for (let i = 1; i < LADDER.length; i++) expect(LADDER[i].from).toBe(LADDER[i - 1].to);
    expect(new Set(LADDER.map((r) => r.id)).size).toBe(LADDER.length);
    for (const r of LADDER) {
      expect(r.to).toBeGreaterThan(r.from);
      expect(r.degreesOfFreedom.length).toBeGreaterThan(0);
      expect(r.inputs.length).toBeGreaterThan(0);
      expect(r.hidden.length).toBeGreaterThan(0);
    }
  });

  it('puts familiar energies on the right rung', () => {
    expect(rungAt(Math.log10(2.5)).id).toBe('atoms'); // visible light
    expect(rungAt(Math.log10(13.6e3)).id).toBe('nrqed'); // keV X-rays
    expect(rungAt(Math.log10(140e6)).id).toBe('chiral'); // the pion mass
    expect(rungAt(Math.log10(10e9)).id).toBe('qcd');
    expect(rungAt(Math.log10(1e12)).id).toBe('electroweak');
    expect(rungAt(Math.log10(PLANCK_MASS * 1e9)).id).toBe('unknown');
    expect(rungAt(-10).id).toBe('atoms');
    expect(rungAt(99).id).toBe('unknown');
    expect(LADDER.filter((r) => !r.known).map((r) => r.id)).toEqual(['unknown']);
  });

  it('gives Rayleigh’s ratio of 4.35 for blue against red', () => {
    expect(rayleighRatio(450, 650)).toBeCloseTo(4.35, 2);
    expect(rayleighRatio(650, 650)).toBe(1);
    expect(rayleighRatio(325, 650)).toBeCloseTo(16, 12);
  });
});

describe('the Standard Model as an effective theory', () => {
  it('puts the neutrino-mass scale near 6 × 10^14 GeV', () => {
    expect(minimumNeutrinoMass()).toBeCloseTo(0.0494, 3);
    const scale = seesawScale(0.05);
    expect(scale).toBeGreaterThan(3e14);
    expect(scale).toBeLessThan(1.2e15);
    expect(neutrinoMass(scale)).toBeCloseTo(0.05, 12);
    expect(neutrinoMass(2 * scale)).toBeCloseTo(0.025, 12);
    expect(ATMOSPHERIC_SPLITTING.url.startsWith('https://')).toBe(true);
    expectSources([WEINBERG_SOURCE, DONOGHUE_SOURCE]);
  });

  it('finds the dark-energy scale near 2.2 meV and the mismatch near 120 orders of magnitude', () => {
    const meV = darkEnergyScale() * 1e12;
    expect(meV).toBeGreaterThan(2.1);
    expect(meV).toBeLessThan(2.4);
    expect(COSMOLOGY.url.startsWith('https://')).toBe(true);
    const orders = vacuumEnergyMismatch(PLANCK_MASS);
    expect(orders).toBeGreaterThan(118);
    expect(orders).toBeLessThan(124);
    // The integral ∫ d³k/(2π)³ k/2 up to Λ is Λ⁴/(16π²).
    const cutoff = 3;
    const numeric = integrate((k) => (4 * Math.PI * k * k * (k / 2)) / (2 * Math.PI) ** 3, 0, cutoff, 200);
    expect(naiveVacuumScale(cutoff) ** 4).toBeCloseTo(numeric, 9);
    // A cutoff at the measured scale itself would give no mismatch at all.
    expect(vacuumEnergyMismatch(darkEnergyScale() * (16 * Math.PI ** 2) ** 0.25)).toBeCloseTo(0, 9);
  });

  it('needs a cancellation of about one part in 200 for a 10 TeV cutoff', () => {
    expect(TOP_MASS / HIGGS_MASS).toBeGreaterThan(1.3);
    const tuning = higgsFineTuning(1e4);
    expect(tuning).toBeGreaterThan(100);
    expect(tuning).toBeLessThan(400);
    expect(higgsMassCorrection(2e4) / higgsMassCorrection(1e4)).toBeCloseTo(4, 12);
    expect(higgsFineTuning(HIGGS_MASS * 5)).toBeLessThan(1.5);
  });
});

describe('the scoreboard', () => {
  it('has well-formed entries with sources, years and known links', () => {
    expect(new Set(SCOREBOARD.map((t) => t.id)).size).toBe(SCOREBOARD.length);
    for (const t of SCOREBOARD) {
      expect(TEST_STATUSES).toContain(t.status);
      expect(SECTORS).toContain(t.sector);
      expect(t.name.trim().length).toBeGreaterThan(3);
      expect(t.context.trim().length).toBeGreaterThan(40);
      expect(t.measured.how.trim().length).toBeGreaterThan(5);
      expectSources(t.sources);
      for (const q of [t.measured, t.theory]) {
        if (!q) continue;
        expect(q.year).toBeGreaterThanOrEqual(1989);
        expect(q.year).toBeLessThanOrEqual(2026);
        expect(Number.isFinite(q.value)).toBe(true);
        expect(q.uncertainty).toBeGreaterThanOrEqual(0);
        expect(q.how.trim().length).toBeGreaterThan(5);
      }
      expect(yearOf(t)).toBeGreaterThanOrEqual(t.measured.year);
      if (t.lesson) expect(SLUGS.has(t.lesson)).toBe(true);
      const precision = precisionOf(t);
      expect(precision).toBeGreaterThan(1e-13);
      expect(precision).toBeLessThan(1);
    }
    for (const sector of SECTORS) expect(SCOREBOARD.some((t) => t.sector === sector)).toBe(true);
  });

  it('labels each entry consistently with its pull', () => {
    for (const t of SCOREBOARD) {
      const pull = pullOf(t);
      if (t.status === 'input') {
        expect(t.theory).toBeNull();
        expect(pull).toBeNull();
        continue;
      }
      expect(pull).not.toBeNull();
      const size = Math.abs(pull as number);
      expect(Number.isFinite(size)).toBe(true);
      if (t.status === 'agreement') expect(size).toBeLessThan(2);
      if (t.status === 'tension') expect(size >= 2 || Boolean(t.note)).toBe(true);
      if (size < 2) expect(t.status !== 'tension' || Boolean(t.note)).toBe(true);
      // Anything two or more standard deviations out is flagged, and explained unless it is a plain tension.
      if (size >= 2) {
        expect(t.status).not.toBe('agreement');
        if (t.status !== 'tension') expect((t.note ?? '').length).toBeGreaterThan(20);
      }
    }
  });

  it('reproduces the pulls quoted in the sources', () => {
    const pull = (id: string) => pullOf(SCOREBOARD.find((t) => t.id === id)!) as number;
    // White Paper 2025: a difference of 38(63) × 10⁻¹¹.
    expect(pull('muon-g2')).toBeCloseTo(38.5 / Math.hypot(62, 14.5), 9);
    expect(pull('muon-g2')).toBeLessThan(1);
    // Published as 5.1 standard deviations in 2023.
    expect(pull('muon-g2-2020')).toBeGreaterThan(5);
    expect(pull('muon-g2-2020')).toBeLessThan(5.3);
    // "7σ smaller than the CODATA 2010 value."
    expect(pull('proton-radius-2010')).toBeGreaterThan(6.9);
    expect(pull('proton-radius-2010')).toBeLessThan(7.4);
    // The 2026 hydrogen 2S–6P radius, 0.8406(15) fm, against the muonic 0.84087(39) fm.
    expect(Math.abs(pull('proton-radius'))).toBeLessThan(0.5);
    expect(Math.abs(pull('w-mass'))).toBeLessThan(1);
    expect(pull('w-mass-cdf')).toBeGreaterThan(6.5);
    // HFLAV: R(D) and R(D*) exceed the predictions by 2.6σ and 2.2σ.
    expect(pull('rd')).toBeCloseTo(2.6, 1);
    expect(pull('rdstar')).toBeCloseTo(2.2, 1);
    // The gauge lesson: about 2.5σ with rubidium, 3.6σ the other way with caesium.
    expect(pull('electron-g2-rubidium')).toBeGreaterThan(2);
    expect(pull('electron-g2-rubidium')).toBeLessThan(3);
    expect(pull('electron-g2-caesium')).toBeLessThan(-3);
    expect(pull('electron-g2-caesium')).toBeGreaterThan(-4.2);
    const electron = SCOREBOARD.find((t) => t.id === 'electron-g2-rubidium')!;
    expect(electron.measured.value).toBeCloseTo(G2_MEASURED.value * 1e12, 6);
    expect(precisionOf(electron)).toBeLessThan(2e-10);
  });

  it('counts statuses and finds no established disagreement', () => {
    const counts = statusCounts();
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(SCOREBOARD.length);
    expect(counts.input).toBe(1);
    expect(counts.agreement).toBeGreaterThan(counts.tension + counts.open);
    // Nothing marked as a tension reaches five standard deviations.
    for (const t of SCOREBOARD) if (t.status === 'tension') expect(Math.abs(pullOf(t) as number)).toBeLessThan(5);
  });

  it('formats numbers with grouping, true minus signs and matching decimals', () => {
    expect(formatNumber(116592071.5, 1)).toBe('116 592 071.5');
    expect(formatNumber(80357, 0)).toBe('80 357');
    expect(formatNumber(1.03, 2)).toBe('1.03');
    expect(formatNumber(-0.004, 2)).toBe('0.00');
    expect(formatNumber(-2.5, 1)).toBe('−2.5');
    expect(formatQuoted({ value: 80362.5, uncertainty: 7.7, decimals: 1 })).toBe('80 362.5 ± 7.7');
    expect(formatQuoted({ value: 3, uncertainty: 0, decimals: 4 })).toBe('3.0000');
  });
});

describe('triviality at one loop', () => {
  it('is monotone in the bare coupling and bounded', () => {
    for (const log of [0.5, 2, 10, 40]) {
      const bound = trivialityBound(log);
      expect(bound).toBeCloseTo((16 * Math.PI ** 2) / (3 * log), 12);
      let previous = 0;
      for (let k = -2; k <= 12; k += 0.5) {
        const renormalised = renormalisedCoupling(10 ** k, log);
        expect(renormalised).toBeGreaterThan(previous);
        expect(renormalised).toBeLessThan(bound);
        previous = renormalised;
      }
      expect(renormalisedCoupling(1e15, log) / bound).toBeCloseTo(1, 9);
    }
  });

  it('tends to zero as the cutoff is removed, and to the bare coupling as it comes down', () => {
    expect(renormalisedCoupling(5, 0)).toBe(5);
    expect(renormalisedCoupling(1e6, 1e3)).toBeLessThan(0.06);
    expect(renormalisedCoupling(1e6, 1e6)).toBeLessThan(6e-5);
    // Small couplings barely run.
    expect(renormalisedCoupling(0.01, 5) / 0.01).toBeCloseTo(1, 2);
    // It solves the one-loop flow dλ/d ln μ = 3λ²/(16π²).
    const h = 1e-5;
    const lambda = renormalisedCoupling(8, 3);
    const slope = (renormalisedCoupling(8, 3 - h) - renormalisedCoupling(8, 3 + h)) / (2 * h);
    expect(slope).toBeCloseTo((PHI4_BETA * lambda * lambda) / (16 * Math.PI ** 2), 7);
  });

  it('bounds the Higgs mass near 750 GeV for a cutoff of a few TeV', () => {
    expect(HIGGS_BETA).toBe(4);
    const bound = higgsMassBound(1.4);
    expect(bound).toBeGreaterThan(600);
    expect(bound).toBeLessThan(800);
    expect(bound * Math.exp(1.4)).toBeGreaterThan(2000);
    expect(bound * Math.exp(1.4)).toBeLessThan(4000);
    expect(higgsMassBound(38)).toBeLessThan(200);
    expect(higgsMassBound(38)).toBeGreaterThan(HIGGS_MASS);
    expect(higgsMassBound(2)).toBeLessThan(higgsMassBound(1));
    expectSources(TRIVIALITY_SOURCES);
  });

  it('puts the one-loop Landau pole of QED near 10^277 GeV', () => {
    expect(landauPoleLog10()).toBeGreaterThan(276);
    expect(landauPoleLog10()).toBeLessThan(278);
    expect(landauPoleLog10()).toBeGreaterThan(Math.log10(PLANCK_MASS) + 250);
  });
});

describe('the map of rigour', () => {
  it('has one sourced cell for every kind of theory in every dimension', () => {
    expect(RIGOUR_GRID.length).toBe(THEORY_KINDS.length * DIMENSIONS.length);
    expect(new Set(RIGOUR_GRID.map((c) => c.id)).size).toBe(RIGOUR_GRID.length);
    for (const kind of THEORY_KINDS) {
      for (const d of DIMENSIONS) {
        const cell = rigourCell(kind.id, d);
        expect(cell).toBeDefined();
        if (!cell) continue;
        expect(cell.id).toBe(`${kind.id}-${d}`);
        expect(RIGOUR_STATUSES).toContain(cell.status);
        expect(cell.year).toBeGreaterThanOrEqual(1950);
        expect(cell.year).toBeLessThanOrEqual(2026);
        expect(cell.headline.trim().length).toBeGreaterThan(3);
        expect(cell.text.trim().length).toBeGreaterThan(80);
        expectSources(cell.sources);
        if (cell.lesson) expect(SLUGS.has(cell.lesson)).toBe(true);
      }
    }
  });

  it('records the statuses the lesson depends on', () => {
    expect(rigourCell('phi4', 2)?.status).toBe('constructed');
    expect(rigourCell('phi4', 3)?.status).toBe('constructed');
    expect(rigourCell('phi4', 4)?.status).toBe('proved-trivial');
    expect(rigourCell('yang-mills', 2)?.status).toBe('constructed');
    expect(rigourCell('yang-mills', 4)?.status).toBe('open');
    expect(rigourCell('qed', 4)?.status).toBe('believed-trivial');
    expect(rigourCell('gravity', 4)?.status).toBe('effective-only');
    // No interacting theory in four dimensions is marked as constructed.
    for (const c of RIGOUR_GRID) {
      if (c.dimension === 4 && c.kind !== 'free') expect(c.status).not.toBe('constructed');
    }
  });

  it('links every axiom and open question to a real page', () => {
    expect(new Set(AXIOMS.map((a) => a.id)).size).toBe(AXIOMS.length);
    for (const a of AXIOMS) {
      expect(SLUGS.has(a.lesson)).toBe(true);
      expect(a.statement.length).toBeGreaterThan(30);
      expect(a.seen.length).toBeGreaterThan(30);
    }
    expectSources(AXIOM_SOURCES);
    expect(new Set(OPEN_QUESTIONS.map((q) => q.id)).size).toBe(OPEN_QUESTIONS.length);
    for (const q of OPEN_QUESTIONS) {
      expect(q.link.startsWith('/') ? MODULE_ROUTES.has(q.link) : SLUGS.has(q.link)).toBe(true);
      expect(q.status.length).toBeGreaterThan(40);
    }
  });
});
