/**
 * The state of play: what quantum field theory predicts, how well, and what
 * has and has not been proved about it.
 *
 *  1. Effective theories: Fermi's contact interaction against W exchange, the
 *     ladder of descriptions by energy, Rayleigh scattering, the
 *     dimension-five estimate of the neutrino-mass scale, and two naturalness
 *     estimates that fail.
 *  2. The scoreboard of precision tests, as sourced data, with the pull and
 *     the relative precision computed from the stored numbers.
 *  3. Triviality of φ⁴ theory at one loop, and the map of which field
 *     theories have been constructed rigorously, as sourced data.
 *
 * Natural units ħ = c = 1; energies in GeV unless a name says otherwise.
 * Every measured value and citation was checked against its source on
 * 22 November 2026.
 */
import {
  ALPHA_INVERSE,
  G2_MEASURED,
  G2_TENTH_ORDER,
  g2Prediction,
  g2PredictionUncertainty,
  type AlphaKey,
} from './gauge';

export interface Source {
  citation: string;
  url: string;
}

const PDG_GAUGE_HIGGS: Source = {
  citation: 'Particle Data Group, Review of Particle Physics 2026, gauge and Higgs boson summary table',
  url: 'https://pdg.lbl.gov/2026/tables/rpp2026-sum-gauge-higgs-bosons.pdf',
};
const PDG_W_MASS: Source = {
  citation: 'Particle Data Group 2026, “Mass and Width of the W Boson” (revised May 2026)',
  url: 'https://pdg.lbl.gov/2026/reviews/rpp2026-rev-w-mass.pdf',
};
const PDG_QCD: Source = {
  citation: 'Particle Data Group 2026, “Quantum Chromodynamics” review, section 9.4',
  url: 'https://pdg.lbl.gov/2026/reviews/rpp2026-rev-qcd.pdf',
};
const SUMMERS: Source = {
  citation: 'S. J. Summers, “A Perspective on Constructive Quantum Field Theory”, arXiv:1203.3991',
  url: 'https://arxiv.org/abs/1203.3991',
};
const JAFFE_WITTEN: Source = {
  citation: 'A. Jaffe and E. Witten, “Quantum Yang–Mills Theory”, official problem description, Clay Mathematics Institute',
  url: 'https://www.claymath.org/wp-content/uploads/2022/06/yangmills.pdf',
};

// ---------------------------------------------------------------------------
// 1a. Fermi's contact interaction against W exchange
// ---------------------------------------------------------------------------

/**
 * Inputs for the weak interaction. The W mass is the 2026 world average; the
 * SU(2) coupling g ≈ 0.652 is e/sin θ_W at the Z mass. G_F is the measured
 * Fermi constant, from the muon lifetime.
 */
export const WEAK = {
  /** SU(2) gauge coupling at the electroweak scale. */
  g: 0.652,
  /** W boson mass, GeV. */
  mW: 80.3625,
  /** Measured Fermi constant, GeV⁻². */
  fermiConstant: 1.1663788e-5,
  sources: [
    PDG_GAUGE_HIGGS,
    {
      citation: 'Particle Data Group 2026, physical constants: the Fermi constant 1.166 378 8(6) × 10⁻⁵ GeV⁻²',
      url: 'https://pdg.lbl.gov/2026/reviews/rpp2026-rev-phys-constants.pdf',
    },
  ] as Source[],
};

/** The Higgs field's vacuum value v = (√2 G_F)^(−1/2), about 246 GeV. */
export const HIGGS_VEV = 1 / Math.sqrt(Math.SQRT2 * WEAK.fermiConstant);

/** Tree level: G_F/√2 = g²/(8 M_W²). */
export function fermiConstantFrom(g: number = WEAK.g, mW: number = WEAK.mW): number {
  return (Math.SQRT2 * g * g) / (8 * mW * mW);
}

/**
 * The strength of the charged-current interaction at spacelike momentum
 * transfer Q (GeV), with the W propagator: g²/(8(Q² + M_W²)), in GeV⁻².
 */
export function exchangeAmplitude(q: number, g: number = WEAK.g, mW: number = WEAK.mW): number {
  return (g * g) / (8 * (q * q + mW * mW));
}

/** Fermi's replacement: the same thing at Q = 0, a constant G_F/√2. */
export function contactAmplitude(g: number = WEAK.g, mW: number = WEAK.mW): number {
  return (g * g) / (8 * mW * mW);
}

/** How far the contact theory overestimates the amplitude: contact/full − 1 = Q²/M_W². */
export function contactError(q: number, mW: number = WEAK.mW): number {
  return (q * q) / (mW * mW);
}

/**
 * The J = 0 partial wave of ν_μ e → μ ν_e in the contact theory, with lepton
 * masses neglected, in the normalisation M = 16π Σ (2J + 1) a_J P_J, where
 * unitarity requires |a_J| ≤ 1 and |Re a_J| ≤ ½. The single helicity
 * amplitude is M = 4√2 G_F s, with no dependence on angle, so
 * a₀ = G_F s/(2√2 π). `sqrtS` is the centre-of-mass energy in GeV.
 */
export function contactPartialWave(sqrtS: number, gF: number = WEAK.fermiConstant): number {
  return (gF * sqrtS * sqrtS) / (2 * Math.SQRT2 * Math.PI);
}

/**
 * The same partial wave with the W propagator M_W²/(M_W² − t) restored, where
 * t = −s(1 − cos θ)/2. Averaging over the angle gives
 * a₀ = G_F M_W² ln(1 + s/M_W²)/(2√2 π): it grows only as a logarithm.
 */
export function exchangePartialWave(sqrtS: number, gF: number = WEAK.fermiConstant, mW: number = WEAK.mW): number {
  const s = sqrtS * sqrtS;
  return (gF * mW * mW * Math.log1p(s / (mW * mW))) / (2 * Math.SQRT2 * Math.PI);
}

/** The integrand of that angular average at cos θ = c, for checking the closed form. */
export function exchangePartialWaveIntegrand(
  sqrtS: number,
  c: number,
  gF: number = WEAK.fermiConstant,
  mW: number = WEAK.mW,
): number {
  const s = sqrtS * sqrtS;
  const t = (-s * (1 - c)) / 2;
  return ((gF * s) / (2 * Math.SQRT2 * Math.PI)) * ((mW * mW) / (mW * mW - t)) * 0.5;
}

/**
 * The centre-of-mass energy at which the contact theory's a₀ reaches `bound`:
 * √s = (2√2 π · bound / G_F)^(1/2). With bound = ½ this is 617 GeV, the
 * figure quoted by Quigg; with the looser |a₀| ≤ 1 it is 873 GeV.
 */
export function unitarityScale(bound = 0.5, gF: number = WEAK.fermiConstant): number {
  return Math.sqrt((2 * Math.SQRT2 * Math.PI * bound) / gF);
}

export const UNITARITY_SOURCES: Source[] = [
  {
    citation:
      'C. Quigg and R. Shrock, Phys. Rev. D 79, 096002 (2009), section II: partial-wave unitarity in the four-fermion theory fails near 620 GeV',
    url: 'https://arxiv.org/abs/0901.3958',
  },
  {
    citation: 'J. Hořejší, “Fundamentals of electroweak theory”, arXiv:2210.04526: the same bound with |a₀| ≤ 1, about 870 GeV',
    url: 'https://arxiv.org/abs/2210.04526',
  },
];

// ---------------------------------------------------------------------------
// 1b. The ladder of effective theories
// ---------------------------------------------------------------------------

/** The Planck mass (ħc/G)^(1/2) in GeV. */
export const PLANCK_MASS = 1.22089e19;

/** The energy axis of the ladder, as log₁₀ of the energy in eV. */
export const LADDER_RANGE: [number, number] = [-3, 28];

export interface Rung {
  id: string;
  name: string;
  /** The effective theory used here. */
  theory: string;
  /** log₁₀(E/eV) where this description takes over and where it gives out. */
  from: number;
  to: number;
  degreesOfFreedom: string[];
  inputs: string[];
  /** Heavier physics that has been integrated out and survives only in the inputs. */
  hidden: string[];
  /** Whether anything is known here at all. */
  known: boolean;
}

export const LADDER: Rung[] = [
  {
    id: 'atoms',
    name: 'Neutral atoms and light',
    theory: 'Photons scattering from structureless neutral atoms and molecules',
    from: -3,
    to: 1,
    degreesOfFreedom: ['photons', 'whole atoms and molecules, treated as points'],
    inputs: ['each molecule’s mass', 'its polarisability, a volume of about its size cubed'],
    hidden: [
      'electrons and nuclei: light of a few eV cannot excite the atom, so its structure shows only through the polarisability',
    ],
    known: true,
  },
  {
    id: 'nrqed',
    name: 'Electrons, nuclei and photons',
    theory: 'Non-relativistic quantum electrodynamics: atomic physics and chemistry',
    from: 1,
    to: 6,
    degreesOfFreedom: ['electrons', 'nuclei as point charges', 'photons'],
    inputs: ['the fine-structure constant', 'the electron mass', 'each nucleus’s mass, charge and magnetic moment'],
    hidden: [
      'positrons and pair creation, which need about 1 MeV',
      'the size and structure of the nucleus: a shift of a few parts in ten billion in hydrogen',
      'the weak force',
    ],
    known: true,
  },
  {
    id: 'chiral',
    name: 'Nucleons and pions',
    theory: 'Chiral effective theory with QED: nuclear physics',
    from: 6,
    to: 9,
    degreesOfFreedom: ['protons and neutrons', 'pions', 'electrons, muons and neutrinos', 'photons'],
    inputs: [
      'the pion mass and decay constant',
      'the nucleon mass and axial coupling',
      'a list of low-energy constants, fixed by experiment, that grows at each order',
      'the Fermi constant for the weak force',
    ],
    hidden: ['quarks and gluons', 'heavier hadrons', 'the W and Z bosons, felt only through the Fermi constant'],
    known: true,
  },
  {
    id: 'qcd',
    name: 'Quarks, gluons and leptons',
    theory: 'QCD and QED, with the weak force as Fermi’s contact interaction',
    from: 9,
    to: 11,
    degreesOfFreedom: ['up, down, strange, charm and bottom quarks', 'gluons', 'leptons', 'photons'],
    inputs: [
      'the strong coupling and the fine-structure constant',
      'quark and lepton masses',
      'the Fermi constant and the quark mixing angles',
    ],
    hidden: ['the W, Z and Higgs bosons and the top quark'],
    known: true,
  },
  {
    id: 'electroweak',
    name: 'The full Standard Model',
    theory: 'The SU(3) × SU(2) × U(1) gauge theory with the Higgs field',
    from: 11,
    to: 13,
    degreesOfFreedom: ['six quarks and six leptons', 'gluons, W, Z and the photon', 'the Higgs boson'],
    inputs: ['about 19 measured parameters: three gauge couplings, the Higgs mass and vacuum value, nine fermion masses, four mixing parameters and one angle'],
    hidden: [
      'whatever lies above: it would appear as small extra terms suppressed by powers of the energy over its scale',
      'neutrino masses are the one such term already seen',
    ],
    known: true,
  },
  {
    id: 'unknown',
    name: 'Unknown',
    theory: 'No experiment reaches here directly',
    from: 13,
    to: 28,
    degreesOfFreedom: ['not known'],
    inputs: ['not known'],
    hidden: [
      'the origin of neutrino masses, dark matter, and the matter–antimatter asymmetry may all live here',
      'gravity, as an effective theory, is expected to work until the Planck scale near 10¹⁹ GeV',
    ],
    known: false,
  },
];

/** The rung that applies at log₁₀(E/eV) = x. */
export function rungAt(x: number): Rung {
  const clamped = Math.max(LADDER_RANGE[0], Math.min(LADDER_RANGE[1], x));
  return LADDER.find((r) => clamped < r.to) ?? LADDER[LADDER.length - 1];
}

/**
 * Rayleigh's law. Light of frequency ω far below a molecule's excitation
 * energies sees only a polarisable point of size a; gauge invariance makes
 * the amplitude proportional to the field strength squared, two powers of ω,
 * and dimensions then force amplitude ∝ a³ω², cross-section ∝ a⁶ω⁴. The ratio
 * of scattering strengths at two wavelengths is therefore (λ₂/λ₁)⁴.
 */
export function rayleighRatio(wavelength: number, reference: number): number {
  return (reference / wavelength) ** 4;
}

// ---------------------------------------------------------------------------
// 1c. The Standard Model as an effective theory
// ---------------------------------------------------------------------------

/**
 * The atmospheric neutrino mass splitting Δm²₃₂ in eV² (normal ordering).
 * At least one neutrino is therefore at least √Δm² ≈ 0.049 eV.
 */
export const ATMOSPHERIC_SPLITTING = {
  value: 2.445e-3,
  uncertainty: 0.023e-3,
  citation: 'Particle Data Group 2026, lepton summary table: Δm²₃₂ = (2.445 ± 0.023) × 10⁻³ eV² (normal ordering)',
  url: 'https://pdg.lbl.gov/2026/tables/rpp2026-sum-leptons.pdf',
};

/** The smallest mass the heaviest neutrino can have, in eV. */
export function minimumNeutrinoMass(): number {
  return Math.sqrt(ATMOSPHERIC_SPLITTING.value);
}

/**
 * Weinberg's dimension-five term (LH)(LH)/Λ gives, with ⟨H⟩ = v/√2, a
 * neutrino mass m = c v²/(2Λ). `scale` is Λ in GeV; the result is in eV.
 */
export function neutrinoMass(scale: number, coefficient = 1): number {
  return ((coefficient * HIGGS_VEV * HIGGS_VEV) / (2 * scale)) * 1e9;
}

/** The Λ (GeV) that gives a neutrino mass of `mass` eV. */
export function seesawScale(mass: number, coefficient = 1): number {
  return (coefficient * HIGGS_VEV * HIGGS_VEV) / (2 * mass * 1e-9);
}

export const WEINBERG_SOURCE: Source = {
  citation: 'S. Weinberg, “Baryon- and Lepton-Nonconserving Processes”, Phys. Rev. Lett. 43, 1566 (1979)',
  url: 'https://doi.org/10.1103/PhysRevLett.43.1566',
};

/** Cosmological inputs: the Hubble constant in km/s/Mpc and the matter fraction, flat universe. */
export const COSMOLOGY = {
  hubble: 67.4,
  matterFraction: 0.315,
  citation: 'Planck Collaboration, “Planck 2018 results. VI. Cosmological parameters”, Astron. Astrophys. 641, A6 (2020)',
  url: 'https://arxiv.org/abs/1807.06209',
};

const HBAR_GEV_S = 6.582119569e-25;
const KM_PER_MPC = 3.0856775814913673e19;

/**
 * The measured dark-energy density to the power ¼, in GeV: the critical
 * density 3H₀²M_P²/(8π) times the dark-energy fraction. About 2.2 meV.
 */
export function darkEnergyScale(): number {
  const h0 = (COSMOLOGY.hubble / KM_PER_MPC) * HBAR_GEV_S;
  const critical = (3 * h0 * h0 * PLANCK_MASS * PLANCK_MASS) / (8 * Math.PI);
  return (critical * (1 - COSMOLOGY.matterFraction)) ** 0.25;
}

/**
 * The zero-point energy density of one massless bosonic field with its modes
 * cut off at momentum Λ: ∫ d³k/(2π)³ · k/2 = Λ⁴/(16π²). Returned as ρ^(1/4) in GeV.
 */
export function naiveVacuumScale(cutoff: number): number {
  return cutoff / (16 * Math.PI * Math.PI) ** 0.25;
}

/** By how many powers of ten that naive density exceeds the measured one. */
export function vacuumEnergyMismatch(cutoff: number): number {
  return 4 * Math.log10(naiveVacuumScale(cutoff) / darkEnergyScale());
}

/** Measured Higgs and top masses in GeV (Particle Data Group 2026). */
export const HIGGS_MASS = 125.13;
export const TOP_MASS = 172.6;

/**
 * The size of the top-quark loop's contribution to the Higgs mass squared
 * with a cutoff Λ: 3 y_t² Λ²/(8π²), y_t = √2 m_t/v. GeV².
 */
export function higgsMassCorrection(cutoff: number): number {
  const yt = (Math.SQRT2 * TOP_MASS) / HIGGS_VEV;
  return (3 * yt * yt * cutoff * cutoff) / (8 * Math.PI * Math.PI);
}

/** How finely the bare term must cancel that correction: correction / m_H². */
export function higgsFineTuning(cutoff: number): number {
  return higgsMassCorrection(cutoff) / (HIGGS_MASS * HIGGS_MASS);
}

// ---------------------------------------------------------------------------
// 2. The scoreboard
// ---------------------------------------------------------------------------

export type Sector = 'qed' | 'electroweak' | 'qcd' | 'flavour';
export const SECTORS: Sector[] = ['qed', 'electroweak', 'qcd', 'flavour'];

/**
 * agreement: theory and measurement within two standard deviations.
 * tension:   two or more standard deviations apart, unexplained, not established.
 * open:      the inputs or the experiments disagree among themselves.
 * resolved:  a discrepancy once reported that has since gone away.
 * input:     measured and not predicted; a parameter of the theory.
 */
export type TestStatus = 'agreement' | 'tension' | 'open' | 'resolved' | 'input';
export const TEST_STATUSES: TestStatus[] = ['agreement', 'tension', 'open', 'resolved', 'input'];

/** One side of a comparison, in the entry's display unit. */
export interface Quoted {
  value: number;
  /** One standard deviation; 0 when exact or negligible here. */
  uncertainty: number;
  /** Decimal places to show. */
  decimals: number;
  /** How it was obtained: the order of perturbation theory, the lattice, the experiment. */
  how: string;
  year: number;
}

export interface PrecisionTest {
  id: string;
  name: string;
  sector: Sector;
  /** The unit both values are quoted in, e.g. "MeV" or "× 10⁻¹¹". */
  unit: string;
  /** null for an input, which the theory does not predict. */
  theory: Quoted | null;
  measured: Quoted;
  status: TestStatus;
  /** Two sentences of context. */
  context: string;
  /** Needed when the status is not what the pull alone would suggest. */
  note?: string;
  /** A lesson slug of this module, where the quantity is computed or explained. */
  lesson?: string;
  sources: Source[];
}

/** (measured − theory) / combined uncertainty, or null for an input. */
export function pullOf(test: PrecisionTest): number | null {
  if (!test.theory) return null;
  const sigma = Math.hypot(test.theory.uncertainty, test.measured.uncertainty);
  return sigma > 0 ? (test.measured.value - test.theory.value) / sigma : 0;
}

/** The combined uncertainty over the size of the quantity: how sharp the test is. */
export function precisionOf(test: PrecisionTest): number {
  const sigma = Math.hypot(test.theory?.uncertainty ?? 0, test.measured.uncertainty);
  return sigma / Math.abs(test.measured.value);
}

/** The year of the most recent number in the comparison. */
export function yearOf(test: PrecisionTest): number {
  return Math.max(test.measured.year, test.theory?.year ?? 0);
}

/** A number with a true minus sign and thin spaces grouping a long integer part. */
export function formatNumber(value: number, decimals: number): string {
  const [whole, fraction] = Math.abs(value).toFixed(decimals).split('.');
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : whole;
  const negative = value < 0 && Number(Math.abs(value).toFixed(decimals)) !== 0;
  return `${negative ? '−' : ''}${grouped}${fraction ? `.${fraction}` : ''}`;
}

/** "80 362.5 ± 7.7", or just the value when the uncertainty is zero. */
export function formatQuoted(q: Pick<Quoted, 'value' | 'uncertainty' | 'decimals'>): string {
  const value = formatNumber(q.value, q.decimals);
  return q.uncertainty > 0 ? `${value} ± ${formatNumber(q.uncertainty, q.decimals)}` : value;
}

/** The electron's anomaly in units of 10⁻¹², predicted with one of the two values of α. */
function electronTest(key: AlphaKey): PrecisionTest {
  const alpha = ALPHA_INVERSE[key];
  const tenth = G2_TENTH_ORDER['volkov-2024'];
  const other = key === 'rubidium' ? 'caesium' : 'rubidium';
  return {
    id: `electron-g2-${key}`,
    name: `Electron magnetic moment, α from ${key}`,
    sector: 'qed',
    unit: '× 10⁻¹²',
    theory: {
      value: g2Prediction(alpha.value, tenth.value) * 1e12,
      uncertainty: g2PredictionUncertainty(alpha, tenth).total * 1e12,
      decimals: 2,
      how: `QED to five loops (12 672 diagrams at the last order) plus hadronic and weak terms, with α from the recoil of ${key} atoms`,
      year: 2024,
    },
    measured: {
      value: G2_MEASURED.value * 1e12,
      uncertainty: G2_MEASURED.uncertainty * 1e12,
      decimals: 2,
      how: 'one electron in a Penning trap (Fan, Myers, Sukra and Gabrielse, Northwestern)',
      year: 2023,
    },
    status: 'open',
    context: `The anomaly a = (g − 2)/2, the most precisely tested prediction in science: theory and experiment agree to about one part in 10¹² of g. The prediction needs α as an input, and the two best measurements of α, from rubidium and from caesium, disagree with each other by more than five standard deviations; with ${other} the pull has the opposite sign.`,
    note: 'Marked open, not as a tension with the theory: the two predictions straddle the measurement, and what is unresolved is the disagreement between the two measurements of α.',
    lesson: 'gauge-symmetry',
    sources: [
      { citation: G2_MEASURED.citation, url: G2_MEASURED.url },
      { citation: alpha.citation, url: alpha.url },
      { citation: tenth.citation, url: tenth.url },
    ],
  };
}

const MUON_FINAL: Source = {
  citation: 'Muon g − 2 Collaboration, “Measurement of the Positive Muon Anomalous Magnetic Moment to 127 ppb”, arXiv:2506.03069 (June 2025)',
  url: 'https://arxiv.org/abs/2506.03069',
};
const MUON_WP25: Source = {
  citation: 'R. Aliberti et al. (Muon g − 2 Theory Initiative), “The anomalous magnetic moment of the muon in the Standard Model: an update”, Phys. Rept. 1143, 1 (2025)',
  url: 'https://arxiv.org/abs/2505.21476',
};
const ANTOGNINI: Source = {
  citation: 'A. Antognini et al., Science 339, 417 (2013): muonic hydrogen, 0.84087(39) fm',
  url: 'https://doi.org/10.1126/science.1230016',
};
const HFLAV: Source = {
  citation: 'Heavy Flavor Averaging Group, average of R(D) and R(D*) for ICHEP 2026 (preliminary; page updated 1 August 2026)',
  url: 'https://hflav-eos.web.cern.ch/hflav-eos/semi/ichep26/html/RDsDsstar/RDRDs.html',
};

export const SCOREBOARD: PrecisionTest[] = [
  electronTest('rubidium'),
  electronTest('caesium'),
  {
    id: 'muon-g2',
    name: 'Muon magnetic moment',
    sector: 'qed',
    unit: '× 10⁻¹¹',
    theory: {
      value: 116592033,
      uncertainty: 62,
      decimals: 0,
      how: 'Theory Initiative White Paper 2025: QED to five loops, electroweak to two, and the hadronic vacuum polarisation from an average of lattice QCD calculations',
      year: 2025,
    },
    measured: {
      value: 116592071.5,
      uncertainty: 14.5,
      decimals: 1,
      how: 'world average after the final Fermilab Muon g − 2 result (127 parts per billion from Fermilab alone)',
      year: 2025,
    },
    status: 'agreement',
    context:
      'The 2025 White Paper finds a difference of 38(63) × 10⁻¹¹ and states that there is no tension between the Standard Model and experiment at the current precision. The prediction is now four times less precise than the measurement, and it rests on lattice QCD because the data-driven evaluations disagree among themselves too much to be combined.',
    sources: [MUON_FINAL, MUON_WP25],
  },
  {
    id: 'muon-g2-2020',
    name: 'Muon magnetic moment, as it stood in 2023',
    sector: 'qed',
    unit: '× 10⁻¹¹',
    theory: {
      value: 116591810,
      uncertainty: 43,
      decimals: 0,
      how: 'Theory Initiative White Paper 2020, with the hadronic vacuum polarisation from a dispersion relation fed with measured e⁺e⁻ → hadrons cross-sections',
      year: 2020,
    },
    measured: {
      value: 116592059,
      uncertainty: 22,
      decimals: 0,
      how: 'world average of Brookhaven and the first three Fermilab runs',
      year: 2023,
    },
    status: 'resolved',
    context:
      'In 2021 the gap stood at 4.2 standard deviations and in 2023 at 5.1, the conventional threshold for a discovery. It rested on the data-driven hadronic input: the BMW collaboration’s lattice calculation (2020–21), others since, and the CMD-3 measurement of e⁺e⁻ → π⁺π⁻ (2023) all pointed to a larger hadronic contribution, and the 2025 prediction moved up to meet the experiment.',
    note: 'The experiment did not move; the prediction did. Why the older e⁺e⁻ data sets and CMD-3 disagree is still not understood.',
    sources: [
      {
        citation: 'T. Aoyama et al. (Muon g − 2 Theory Initiative), Phys. Rept. 887, 1 (2020)',
        url: 'https://arxiv.org/abs/2006.04822',
      },
      {
        citation: 'Muon g − 2 Collaboration, Phys. Rev. Lett. 131, 161802 (2023)',
        url: 'https://arxiv.org/abs/2308.06230',
      },
      {
        citation: 'Sz. Borsanyi et al. (BMW), Nature 593, 51 (2021)',
        url: 'https://arxiv.org/abs/2002.12347',
      },
      {
        citation: 'F. V. Ignatov et al. (CMD-3), Phys. Rev. D 109, 112002 (2024)',
        url: 'https://arxiv.org/abs/2302.08834',
      },
      MUON_WP25,
    ],
  },
  {
    id: 'proton-radius-2010',
    name: 'Proton charge radius, the 2010 puzzle',
    sector: 'qed',
    unit: 'fm',
    theory: {
      value: 0.84087,
      uncertainty: 0.00039,
      decimals: 5,
      how: 'bound-state QED applied to the Lamb shift of muonic hydrogen, where the muon orbits 200 times closer (Paul Scherrer Institute)',
      year: 2013,
    },
    measured: {
      value: 0.8775,
      uncertainty: 0.0051,
      decimals: 4,
      how: 'CODATA 2010 value from ordinary hydrogen spectroscopy and electron–proton scattering',
      year: 2010,
    },
    status: 'resolved',
    context:
      'QED turns a measured Lamb shift into a proton radius, and the answer should not depend on whether an electron or a muon is doing the orbiting. In 2010 it did, by 4%, which is seven standard deviations.',
    note: 'The newer electron measurements came down to the muonic value (next row); the committee value has been near 0.841 fm since 2018.',
    sources: [
      { citation: 'R. Pohl et al., Nature 466, 213 (2010): the first muonic hydrogen result, 0.84184(67) fm', url: 'https://www.nature.com/articles/nature09250' },
      ANTOGNINI,
      { citation: 'P. J. Mohr, B. N. Taylor and D. B. Newell, CODATA 2010, Rev. Mod. Phys. 84, 1527 (2012)', url: 'https://arxiv.org/abs/1203.5425' },
    ],
  },
  {
    id: 'proton-radius',
    name: 'Proton charge radius, electrons against muons',
    sector: 'qed',
    unit: 'fm',
    theory: {
      value: 0.84087,
      uncertainty: 0.00039,
      decimals: 5,
      how: 'bound-state QED applied to the Lamb shift of muonic hydrogen',
      year: 2013,
    },
    measured: {
      value: 0.8406,
      uncertainty: 0.0015,
      decimals: 4,
      how: 'the 2S–6P transition of ordinary hydrogen, measured to 0.7 parts per trillion (Maisenbacher et al., Max Planck Institute of Quantum Optics, Garching)',
      year: 2026,
    },
    status: 'agreement',
    context:
      'In 2019 a direct measurement of the ordinary hydrogen Lamb shift (0.833 ± 0.010 fm) and the PRad electron-scattering experiment (0.831 ± 0.014 fm) both came out at the muonic value. The 2026 Garching measurement is the most precise from ordinary hydrogen and agrees with it too; the CODATA 2022 value is 0.84075(64) fm, though its authors note that not every older hydrogen measurement fits.',
    sources: [
      { citation: 'L. Maisenbacher et al., “Sub-part-per-trillion test of the Standard Model with atomic hydrogen”, Nature 650, 845 (2026)', url: 'https://arxiv.org/abs/2602.14980' },
      { citation: 'N. Bezginov et al., Science 365, 1007 (2019)', url: 'https://doi.org/10.1126/science.aau7807' },
      { citation: 'W. Xiong et al. (PRad), Nature 575, 147 (2019)', url: 'https://doi.org/10.1038/s41586-019-1721-2' },
      ANTOGNINI,
      { citation: 'P. J. Mohr, D. B. Newell, B. N. Taylor and E. Tiesinga, CODATA 2022, arXiv:2409.03787', url: 'https://arxiv.org/abs/2409.03787' },
    ],
  },
  {
    id: 'w-mass',
    name: 'W boson mass, world average',
    sector: 'electroweak',
    unit: 'MeV',
    theory: {
      value: 80357,
      uncertainty: 6,
      decimals: 0,
      how: 'electroweak fit to Z-pole data and the top and Higgs masses, leaving out direct W measurements, with loop corrections included',
      year: 2026,
    },
    measured: {
      value: 80362.5,
      uncertainty: 7.7,
      decimals: 1,
      how: 'combination of LEP, D0, ATLAS, CMS and LHCb by the LHC–Tevatron working group, May 2026, without the 2022 CDF result',
      year: 2026,
    },
    status: 'agreement',
    context:
      'The W mass is not a free parameter: the theory fixes it from the Z mass, the Fermi constant and α, with loops that feel the top quark and the Higgs boson. Measurement and prediction agree to one part in ten thousand.',
    sources: [PDG_W_MASS, PDG_GAUGE_HIGGS],
  },
  {
    id: 'w-mass-cdf',
    name: 'W boson mass, CDF 2022',
    sector: 'electroweak',
    unit: 'MeV',
    theory: {
      value: 80357,
      uncertainty: 6,
      decimals: 0,
      how: 'the same electroweak fit',
      year: 2026,
    },
    measured: {
      value: 80433.5,
      uncertainty: 9.4,
      decimals: 1,
      how: 'CDF at the Tevatron, full Run II data set',
      year: 2022,
    },
    status: 'open',
    context:
      'In 2022 CDF reported the most precise single measurement of the time, seven standard deviations above the prediction. ATLAS (2024) and CMS (2024) have since measured values on the prediction, and the working group finds all the measurements together compatible with a probability of only 0.06%, against 96.9% once CDF is left out.',
    note: 'A disagreement between experiments more than between experiment and theory. It has not been explained, so it is marked open, not resolved; the world average leaves this result out.',
    sources: [
      { citation: 'CDF Collaboration, Science 376, 170 (2022)', url: 'https://doi.org/10.1126/science.abk1781' },
      PDG_W_MASS,
    ],
  },
  {
    id: 'w-mass-cms',
    name: 'W boson mass, CMS 2024',
    sector: 'electroweak',
    unit: 'MeV',
    theory: {
      value: 80357,
      uncertainty: 6,
      decimals: 0,
      how: 'the same electroweak fit',
      year: 2026,
    },
    measured: {
      value: 80360.2,
      uncertainty: 9.9,
      decimals: 1,
      how: 'CMS at the Large Hadron Collider, from 13 TeV collisions',
      year: 2024,
    },
    status: 'agreement',
    context:
      'The first CMS measurement, with a precision close to CDF’s and a central value 73 MeV lower. ATLAS, reanalysing its 7 TeV data in 2024, found 80 366.5 ± 15.9 MeV.',
    sources: [
      { citation: 'CMS Collaboration, “High-precision measurement of the W boson mass with the CMS experiment at the LHC”, arXiv:2412.13872', url: 'https://arxiv.org/abs/2412.13872' },
      { citation: 'ATLAS Collaboration, Eur. Phys. J. C 84, 1309 (2024)', url: 'https://arxiv.org/abs/2403.15085' },
      PDG_W_MASS,
    ],
  },
  {
    id: 'higgs-mass',
    name: 'Higgs boson mass',
    sector: 'electroweak',
    unit: 'GeV',
    theory: null,
    measured: {
      value: 125.13,
      uncertainty: 0.11,
      decimals: 2,
      how: 'ATLAS and CMS, from decays to two photons and to four leptons (Particle Data Group 2026 average, error scaled by 1.5)',
      year: 2026,
    },
    status: 'input',
    context:
      'The Standard Model does not predict the Higgs mass: it is one of the theory’s measured parameters. Before 2012 it was only bounded, from above by the triviality argument in the last demo and by the electroweak fit.',
    sources: [PDG_GAUGE_HIGGS],
  },
  {
    id: 'higgs-couplings',
    name: 'Higgs production and decay rates',
    sector: 'electroweak',
    unit: '× the Standard Model rate',
    theory: {
      value: 1,
      uncertainty: 0,
      decimals: 2,
      how: 'the Standard Model rate by definition; the uncertainty of the calculated cross-sections is folded into the measured ratio',
      year: 2026,
    },
    measured: {
      value: 1.03,
      uncertainty: 0.04,
      decimals: 2,
      how: 'ATLAS and CMS, all channels combined (Particle Data Group 2026)',
      year: 2026,
    },
    status: 'agreement',
    context:
      'Once the mass is known, every Higgs coupling is fixed: it is proportional to the mass of the particle coupled to. The combined rate is right to 4%, and the separate channels (photons, W, Z, bottom quarks, tau leptons) each agree within two standard deviations, with errors of 6 to 11%.',
    lesson: 'symmetry-breaking',
    sources: [PDG_GAUGE_HIGGS],
  },
  {
    id: 'neutrino-families',
    name: 'Number of light neutrino types',
    sector: 'electroweak',
    unit: '',
    theory: {
      value: 3,
      uncertainty: 0,
      decimals: 4,
      how: 'three families, a whole number',
      year: 2020,
    },
    measured: {
      value: 2.9963,
      uncertainty: 0.0074,
      decimals: 4,
      how: 'the invisible width of the Z boson at LEP (data to 1995), with the luminosity corrections of Janot and Jadach (2020)',
      year: 2020,
    },
    status: 'agreement',
    context:
      'The Z boson decays invisibly to every neutrino lighter than half its mass, so its width counts them. The original LEP combination gave 2.984 ± 0.008, two standard deviations low; an improved calculation of the reference scattering process removed the gap.',
    sources: [
      { citation: 'P. Janot and S. Jadach, Phys. Lett. B 803, 135319 (2020)', url: 'https://arxiv.org/abs/1912.02067' },
      {
        citation: 'Particle Data Group 2026, “The number of light neutrino types from collider experiments”',
        url: 'https://pdg.lbl.gov/2026/listings/rpp2026-list-number-neutrino-types.pdf',
      },
    ],
  },
  {
    id: 'alpha-s',
    name: 'Strong coupling at the Z mass',
    sector: 'qcd',
    unit: '',
    theory: {
      value: 0.1183,
      uncertainty: 0.0007,
      decimals: 4,
      how: 'lattice QCD: the FLAG 2024 average, fixed from hadron masses and decay constants and run up to the Z mass',
      year: 2024,
    },
    measured: {
      value: 0.1178,
      uncertainty: 0.001,
      decimals: 4,
      how: 'Particle Data Group average of the determinations that do not use the lattice: tau decays, quarkonia, parton distributions, jets, electroweak fits',
      year: 2025,
    },
    status: 'agreement',
    context:
      'The one coupling of QCD, extracted with perturbation theory from processes at energies from the tau mass up to the TeV scale, and separately from simulations of hadrons with no perturbation theory at all. The two agree, and the combined world average is 0.1180 ± 0.0009.',
    lesson: 'the-renormalisation-group',
    sources: [PDG_QCD, { citation: 'Flavour Lattice Averaging Group, “FLAG Review 2024”, arXiv:2411.04268', url: 'https://arxiv.org/abs/2411.04268' }],
  },
  {
    id: 'nucleon-mass',
    name: 'Mass of the nucleon',
    sector: 'qcd',
    unit: 'MeV',
    theory: {
      value: 936,
      uncertainty: 33,
      decimals: 0,
      how: 'lattice QCD (BMW collaboration, 2008), with the scale set by the Ξ baryon; statistical 25 and systematic 22 combined',
      year: 2008,
    },
    measured: {
      value: 938.92,
      uncertainty: 0,
      decimals: 2,
      how: 'the average of the proton and neutron masses, each known to better than a part in a billion',
      year: 2022,
    },
    status: 'agreement',
    context:
      'Nearly all the mass of ordinary matter is the energy of quarks and gluons confined in protons and neutrons, and no perturbative calculation can reach it. The 2008 calculation took three light-hadron masses as inputs and got the rest of the spectrum right within a few per cent.',
    lesson: 'confinement',
    sources: [
      { citation: 'S. Dürr et al. (BMW), “Ab initio determination of light hadron masses”, Science 322, 1224 (2008)', url: 'https://arxiv.org/abs/0906.3599' },
      { citation: 'CODATA 2022 recommended values', url: 'https://arxiv.org/abs/2409.03787' },
    ],
  },
  {
    id: 'neutron-proton',
    name: 'Neutron–proton mass difference',
    sector: 'qcd',
    unit: 'MeV',
    theory: {
      value: 1.51,
      uncertainty: 0.28,
      decimals: 2,
      how: 'lattice QCD with QED and unequal up and down quark masses (BMW collaboration, 2015); statistical 0.16 and systematic 0.23 combined',
      year: 2015,
    },
    measured: {
      value: 1.2933,
      uncertainty: 0,
      decimals: 4,
      how: 'direct mass measurements, known to seven digits',
      year: 2022,
    },
    status: 'agreement',
    context:
      'The neutron is heavier than the proton by 0.14%, which is why hydrogen is stable. The lattice calculation shows it as a near-cancellation: the down quark’s extra mass adds 2.52 MeV and electromagnetism takes away 1.00 MeV.',
    sources: [
      { citation: 'Sz. Borsanyi et al. (BMW), “Ab initio calculation of the neutron–proton mass difference”, Science 347, 1452 (2015)', url: 'https://arxiv.org/abs/1406.4088' },
      { citation: 'CODATA 2022 recommended values', url: 'https://arxiv.org/abs/2409.03787' },
    ],
  },
  {
    id: 'rk',
    name: 'Muons against electrons in B → K ℓ⁺ℓ⁻',
    sector: 'flavour',
    unit: '',
    theory: {
      value: 1.0,
      uncertainty: 0.01,
      decimals: 3,
      how: 'lepton universality: the gauge couplings do not tell a muon from an electron, so the ratio is 1 up to percent-level QED corrections',
      year: 2016,
    },
    measured: {
      value: 0.949,
      uncertainty: 0.047,
      decimals: 3,
      how: 'LHCb, the ratio R(K) at central momentum transfer, full Run 1 and 2 data; statistical and systematic errors combined',
      year: 2022,
    },
    status: 'resolved',
    context:
      'In 2021 LHCb measured this ratio as 0.846, 3.1 standard deviations below one, and for a while it was the leading hint of new physics. The December 2022 reanalysis found that hadrons misidentified as electrons had been underestimated; all four ratios it reports now agree with the Standard Model.',
    sources: [
      { citation: 'LHCb Collaboration, “Test of lepton universality in b → s ℓ⁺ℓ⁻ decays”, Phys. Rev. Lett. 131, 051803 (2023)', url: 'https://arxiv.org/abs/2212.09152' },
      { citation: 'LHCb Collaboration, “Test of lepton universality in beauty-quark decays”, Nature Phys. 18, 277 (2022)', url: 'https://arxiv.org/abs/2103.11769' },
      { citation: 'M. Bordone, G. Isidori and A. Pattori, Eur. Phys. J. C 76, 440 (2016)', url: 'https://arxiv.org/abs/1605.07633' },
    ],
  },
  {
    id: 'rd',
    name: 'Tau leptons in B → D τ ν',
    sector: 'flavour',
    unit: '',
    theory: {
      value: 0.296,
      uncertainty: 0.004,
      decimals: 3,
      how: 'the ratio R(D) of the decay rate to taus over the rate to lighter leptons, with form factors from lattice QCD',
      year: 2026,
    },
    measured: {
      value: 0.359,
      uncertainty: 0.024,
      decimals: 3,
      how: 'average of BaBar, Belle, Belle II and LHCb by the Heavy Flavor Averaging Group, summer 2026 (preliminary)',
      year: 2026,
    },
    status: 'tension',
    context:
      'Decays to the heavy tau lepton have come out more often than predicted since BaBar’s measurement of 2012. Taken with R(D*) in the next row, the averaging group puts the combined difference at about 3.7 standard deviations; with a preliminary new BaBar result included it falls to about 2.',
    sources: [HFLAV],
  },
  {
    id: 'rdstar',
    name: 'Tau leptons in B → D* τ ν',
    sector: 'flavour',
    unit: '',
    theory: {
      value: 0.254,
      uncertainty: 0.005,
      decimals: 3,
      how: 'the ratio R(D*), with form factors from lattice QCD and measured decay spectra',
      year: 2026,
    },
    measured: {
      value: 0.28,
      uncertainty: 0.011,
      decimals: 3,
      how: 'average of BaBar, Belle, Belle II and LHCb by the Heavy Flavor Averaging Group, summer 2026 (preliminary)',
      year: 2026,
    },
    status: 'tension',
    context:
      'The companion of R(D), with a vector meson in the final state. A tension, not a discovery: it has stayed between two and four standard deviations for more than a decade as the data improved, and the average depends on which preliminary results are included.',
    sources: [HFLAV],
  },
];

/** How many entries carry each status. */
export function statusCounts(tests: PrecisionTest[] = SCOREBOARD): Record<TestStatus, number> {
  const counts = { agreement: 0, tension: 0, open: 0, resolved: 0, input: 0 } as Record<TestStatus, number>;
  for (const t of tests) counts[t.status]++;
  return counts;
}

// ---------------------------------------------------------------------------
// 3a. Triviality at one loop
// ---------------------------------------------------------------------------

/** The coefficient of λ²/(16π²) in dλ/d ln μ for the interaction (λ/4!)φ⁴ with one real field. */
export const PHI4_BETA = 3;
/** The same for four real fields with O(4) symmetry, the Higgs doublet: (N + 8)/3 at N = 4. */
export const HIGGS_BETA = 4;

/**
 * One loop, for the interaction (λ/4!)φ⁴: the coupling λ_R measured at the
 * mass scale m, given the bare coupling λ₀ at the cutoff Λ, with
 * `log` = ln(Λ/m): λ_R = λ₀ / (1 + b λ₀ ln(Λ/m)/(16π²)), b = 3.
 */
export function renormalisedCoupling(bare: number, log: number, beta: number = PHI4_BETA): number {
  return bare / (1 + (beta * bare * log) / (16 * Math.PI * Math.PI));
}

/** The largest λ_R any bare coupling can give: 16π²/(b ln(Λ/m)). */
export function trivialityBound(log: number, beta: number = PHI4_BETA): number {
  return (16 * Math.PI * Math.PI) / (beta * log);
}

/**
 * The same bound for the Higgs boson. With V = (λ/4!)(φ·φ)², four real
 * fields, and vacuum value v, the mass is m_H² = λ v²/3, so
 * m_H ≤ v (16π²/(12 ln(Λ/m_H)))^(1/2). `log` = ln(Λ/m_H); GeV.
 */
export function higgsMassBound(log: number): number {
  return HIGGS_VEV * Math.sqrt(trivialityBound(log, HIGGS_BETA) / 3);
}

/**
 * Where the one-loop coupling of QED with only the electron blows up:
 * m_e exp(3π/(2α)), in GeV. About 10²⁷⁷ GeV; returned as log₁₀.
 */
export function landauPoleLog10(alphaInverse: number = ALPHA_INVERSE.rubidium.value): number {
  const electronMass = 0.51099895e-3;
  return Math.log10(electronMass) + ((3 * Math.PI * alphaInverse) / 2) * Math.LOG10E;
}

export const TRIVIALITY_SOURCES: Source[] = [
  {
    citation: 'R. Dashen and H. Neuberger, “How to Get an Upper Bound on the Higgs Mass”, Phys. Rev. Lett. 50, 1897 (1983)',
    url: 'https://doi.org/10.1103/PhysRevLett.50.1897',
  },
  {
    citation: 'U. M. Heller, M. Klomfass, H. Neuberger and P. Vranas, Nucl. Phys. B 405, 555 (1993): lattice bound 710 ± 60 GeV',
    url: 'https://arxiv.org/abs/hep-ph/9303215',
  },
];

// ---------------------------------------------------------------------------
// 3b. The map of rigour
// ---------------------------------------------------------------------------

/**
 * constructed:       exists as a mathematical object satisfying the axioms.
 * partial:           constructed in special cases, or with some axioms unverified.
 * proved-trivial:    the continuum limit is proved to be a free field.
 * believed-trivial:  expected to have no interacting continuum limit; not proved.
 * open:              existence is an open problem.
 * effective-only:    not expected to exist as a fundamental theory in this form.
 */
export type RigourStatus = 'constructed' | 'partial' | 'proved-trivial' | 'believed-trivial' | 'open' | 'effective-only';
export const RIGOUR_STATUSES: RigourStatus[] = [
  'constructed',
  'partial',
  'proved-trivial',
  'believed-trivial',
  'open',
  'effective-only',
];

export type TheoryKind = 'free' | 'phi4' | 'yukawa' | 'qed' | 'yang-mills' | 'cft' | 'gravity';
export const DIMENSIONS = [2, 3, 4] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const THEORY_KINDS: { id: TheoryKind; name: string; blurb: string }[] = [
  { id: 'free', name: 'Free fields', blurb: 'no interaction' },
  { id: 'phi4', name: 'Scalar φ⁴', blurb: 'one self-interacting scalar' },
  { id: 'yukawa', name: 'Yukawa', blurb: 'a scalar coupled to fermions' },
  { id: 'qed', name: 'U(1) gauge theory', blurb: 'QED and its relatives' },
  { id: 'yang-mills', name: 'Yang–Mills', blurb: 'gluons alone' },
  { id: 'cft', name: 'Conformal field theories', blurb: 'no scale at all' },
  { id: 'gravity', name: 'Gravity', blurb: 'the metric as the field' },
];

export interface RigourCell {
  id: string;
  kind: TheoryKind;
  dimension: Dimension;
  status: RigourStatus;
  /** A few words for the grid square. */
  headline: string;
  /** The year of the result the status rests on. */
  year: number;
  /** A short, precise statement. */
  text: string;
  lesson?: string;
  sources: Source[];
}

const WIGHTMAN_1956: Source = {
  citation: 'A. S. Wightman, “Quantum Field Theory in Terms of Vacuum Expectation Values”, Phys. Rev. 101, 860 (1956)',
  url: 'https://doi.org/10.1103/PhysRev.101.860',
};
const AIZENMAN_DC: Source = {
  citation: 'M. Aizenman and H. Duminil-Copin, “Marginal triviality of the scaling limits of critical 4D Ising and φ⁴₄ models”, Ann. of Math. 194, 163 (2021)',
  url: 'https://arxiv.org/abs/1912.07973',
};
const CCHS_3D: Source = {
  citation: 'A. Chandra, I. Chevyrev, M. Hairer and H. Shen, “Stochastic quantisation of Yang–Mills–Higgs in 3D”, Invent. Math. 237, 541 (2024)',
  url: 'https://arxiv.org/abs/2201.03487',
};
const DONOGHUE: Source = {
  citation: 'J. F. Donoghue, “General relativity as an effective field theory: the leading quantum corrections”, Phys. Rev. D 50, 3874 (1994)',
  url: 'https://arxiv.org/abs/gr-qc/9405057',
};
const LIOUVILLE: Source[] = [
  { citation: 'F. David, A. Kupiainen, R. Rhodes and V. Vargas, “Liouville Quantum Gravity on the Riemann sphere”, Commun. Math. Phys. 342, 869 (2016)', url: 'https://arxiv.org/abs/1410.7318' },
  { citation: 'A. Kupiainen, R. Rhodes and V. Vargas, “Integrability of Liouville theory: proof of the DOZZ formula”, Ann. of Math. 191, 81 (2020)', url: 'https://arxiv.org/abs/1707.08785' },
];

export const DONOGHUE_SOURCE = DONOGHUE;

export const RIGOUR_GRID: RigourCell[] = [
  {
    id: 'free-2',
    kind: 'free',
    dimension: 2,
    status: 'constructed',
    headline: 'Explicit',
    year: 1956,
    text: 'A free massive field is a set of independent oscillators, one per momentum, and every axiom can be checked by hand. One exception shows how delicate even this is: a free massless scalar in two dimensions does not exist as a field satisfying the axioms, because its correlations grow with distance (the fact behind Coleman’s 1973 theorem that two dimensions has no Goldstone bosons).',
    lesson: 'fields-from-oscillators',
    sources: [WIGHTMAN_1956, { citation: 'S. Coleman, “There are no Goldstone bosons in two dimensions”, Commun. Math. Phys. 31, 259 (1973)', url: 'https://doi.org/10.1007/BF01646487' }],
  },
  {
    id: 'free-3',
    kind: 'free',
    dimension: 3,
    status: 'constructed',
    headline: 'Explicit',
    year: 1956,
    text: 'Free fields of any spin and mass exist in every dimension and satisfy all the axioms; Wightman’s 1956 paper framed the axioms with them as the model case. They describe particles that never scatter.',
    lesson: 'fields-from-oscillators',
    sources: [WIGHTMAN_1956, JAFFE_WITTEN],
  },
  {
    id: 'free-4',
    kind: 'free',
    dimension: 4,
    status: 'constructed',
    headline: 'Explicit',
    year: 1956,
    text: 'The free scalar, Dirac and Maxwell fields in four dimensions are rigorous and fully understood. They are the only quantum field theories in four dimensions of which that can be said.',
    lesson: 'fields-from-oscillators',
    sources: [WIGHTMAN_1956, JAFFE_WITTEN],
  },
  {
    id: 'phi4-2',
    kind: 'phi4',
    dimension: 2,
    status: 'constructed',
    headline: 'Constructed, with particles',
    year: 1974,
    text: 'The first interacting quantum field theory shown to exist. Glimm and Jaffe built it from the late 1960s, with Nelson, Segal, Simon, Guerra, Rosen and others; Glimm, Jaffe and Spencer (1974) proved the Wightman axioms, a mass gap and the existence of particles at weak coupling.',
    sources: [SUMMERS, JAFFE_WITTEN],
  },
  {
    id: 'phi4-3',
    kind: 'phi4',
    dimension: 3,
    status: 'constructed',
    headline: 'Constructed',
    year: 1976,
    text: 'Glimm and Jaffe (1973) proved that the Hamiltonian is bounded below once an infinite mass counterterm is subtracted. Feldman and Osterwalder, and independently Magnen and Sénéor (1976), then proved the axioms and a mass gap at weak coupling. Here renormalisation is unavoidable and was carried out rigorously.',
    lesson: 'infinities',
    sources: [
      { citation: 'J. Glimm and A. Jaffe, “Positivity of the φ⁴₃ Hamiltonian”, Fortschr. Phys. 21, 327 (1973)', url: 'https://doi.org/10.1002/prop.19730210702' },
      { citation: 'J. Feldman and K. Osterwalder, “The Wightman axioms and the mass gap for weakly coupled (φ⁴)₃ quantum field theories”, Ann. Phys. 97, 80 (1976)', url: 'https://doi.org/10.1016/0003-4916(76)90223-2' },
      SUMMERS,
    ],
  },
  {
    id: 'phi4-4',
    kind: 'phi4',
    dimension: 4,
    status: 'proved-trivial',
    headline: 'Proved trivial',
    year: 2021,
    text: 'Aizenman and Duminil-Copin (2021) proved that every continuum limit of the four-dimensional Ising model and of one-component φ⁴ theory with a lattice cutoff is Gaussian: a free field, with no scattering. Aizenman (1981) and Fröhlich (1982) had proved this above four dimensions; four is the marginal case, where the coupling dies only as a logarithm. The theorem covers lattice regularisations of the one-component model, which is the natural class, not every conceivable definition.',
    lesson: 'the-renormalisation-group',
    sources: [
      AIZENMAN_DC,
      { citation: 'M. Aizenman, “Proof of the triviality of φ⁴ field theory and some mean-field features of Ising models for d > 4”, Phys. Rev. Lett. 47, 1 (1981)', url: 'https://doi.org/10.1103/PhysRevLett.47.1' },
      { citation: 'J. Fröhlich, “On the triviality of λφ⁴ theories and the approach to the critical point in d ≥ 4 dimensions”, Nucl. Phys. B 200, 281 (1982)', url: 'https://doi.org/10.1016/0550-3213(82)90088-8' },
    ],
  },
  {
    id: 'yukawa-2',
    kind: 'yukawa',
    dimension: 2,
    status: 'constructed',
    headline: 'Constructed',
    year: 1976,
    text: 'Glimm and Jaffe, and Schrader, constructed the two-dimensional Yukawa model without cutoffs in the early 1970s; Seiler (1975) controlled its Euclidean correlation functions, and Magnen and Sénéor (1976) proved the Wightman axioms at weak coupling. The Gross–Neveu model of interacting fermions, which is asymptotically free like QCD, was constructed in two dimensions in 1985–86.',
    sources: [SUMMERS],
  },
  {
    id: 'yukawa-3',
    kind: 'yukawa',
    dimension: 3,
    status: 'constructed',
    headline: 'Constructed',
    year: 1980,
    text: 'Magnen and Sénéor (1980) established the Osterwalder–Schrader axioms for the pseudoscalar Yukawa model in three dimensions, and proved that its perturbation series, though divergent, determines the theory uniquely by Borel summation.',
    lesson: 'a-field-theory-in-one-integral',
    sources: [SUMMERS, { citation: 'V. Rivasseau, “Constructive Field Theory and Applications: Perspectives and Open Problems”, J. Math. Phys. 41, 3764 (2000)', url: 'https://arxiv.org/abs/math-ph/0006017' }],
  },
  {
    id: 'yukawa-4',
    kind: 'yukawa',
    dimension: 4,
    status: 'believed-trivial',
    headline: 'Believed trivial',
    year: 1988,
    text: 'Nothing rigorous. A Yukawa theory in four dimensions needs a φ⁴ coupling for its scalar, and in perturbation theory both couplings grow with energy as the φ⁴ coupling alone does, so the same fate is expected. This is an expectation supported by perturbation theory and lattice studies, not a theorem.',
    sources: [
      { citation: 'D. J. E. Callaway, “Triviality pursuit: can elementary scalar particles exist?”, Phys. Rep. 167, 241 (1988)', url: 'https://doi.org/10.1016/0370-1573(88)90008-7' },
      SUMMERS,
    ],
  },
  {
    id: 'qed-2',
    kind: 'qed',
    dimension: 2,
    status: 'constructed',
    headline: 'Solved and constructed',
    year: 1981,
    text: 'Schwinger (1962) solved massless electrodynamics in two dimensions exactly: the photon acquires a mass and no charged particle appears. Brydges, Fröhlich and Seiler (1979–81) constructed the two-dimensional abelian Higgs model from the lattice and verified every Osterwalder–Schrader axiom except the uniqueness of the vacuum.',
    lesson: 'anomalies-and-topology',
    sources: [{ citation: 'J. Schwinger, “Gauge Invariance and Mass. II”, Phys. Rev. 128, 2425 (1962)', url: 'https://doi.org/10.1103/PhysRev.128.2425' }, SUMMERS],
  },
  {
    id: 'qed-3',
    kind: 'qed',
    dimension: 3,
    status: 'partial',
    headline: 'Partly constructed',
    year: 1986,
    text: 'King (1986) constructed the abelian Higgs model in three dimensions, a photon coupled to a charged scalar, and verified the Osterwalder–Schrader axioms apart from two technical ones. Balaban, Imbrie and Jaffe studied its Higgs mechanism; the last step of their proof of a mass gap in the continuum was never published.',
    lesson: 'symmetry-breaking',
    sources: [SUMMERS],
  },
  {
    id: 'qed-4',
    kind: 'qed',
    dimension: 4,
    status: 'believed-trivial',
    headline: 'Believed not to exist alone',
    year: 1998,
    text: 'The electric charge grows with energy, and at one loop it becomes infinite at a finite energy, the Landau pole (Landau and collaborators, 1954–55). For QED with only the electron that energy is absurdly high, far beyond the Planck scale, so no experiment notices. Lattice simulations (Göckeler and collaborators, 1998) indicate that the continuum limit has zero charge. Not proved; and QED is in any case part of the electroweak theory at high energy.',
    lesson: 'the-renormalisation-group',
    sources: [
      { citation: 'M. Göckeler et al., “Is there a Landau pole problem in QED?”, Phys. Rev. Lett. 80, 4119 (1998)', url: 'https://arxiv.org/abs/hep-th/9712244' },
      SUMMERS,
    ],
  },
  {
    id: 'yang-mills-2',
    kind: 'yang-mills',
    dimension: 2,
    status: 'constructed',
    headline: 'Constructed',
    year: 1989,
    text: 'Gross, King and Sengupta, and Driver (1989), constructed the two-dimensional Yang–Mills measure and showed it is the limit of lattice gauge theory; Lévy (2003) extended it to any compact surface and gauge group. Chevyrev and Shen (published 2026) proved that this measure on the torus is invariant under the renormalised stochastic dynamics built by Chandra, Chevyrev, Hairer and Shen (2022). In two dimensions gluons have no local degrees of freedom, which is what makes this tractable.',
    lesson: 'confinement',
    sources: [
      { citation: 'L. Gross, C. King and A. Sengupta, “Two dimensional Yang–Mills theory via stochastic differential equations”, Ann. Phys. 194, 65 (1989)', url: 'https://doi.org/10.1016/0003-4916(89)90032-8' },
      { citation: 'B. K. Driver, “YM₂: continuum expectations, lattice convergence, and lassos”, Commun. Math. Phys. 123, 575 (1989)', url: 'https://doi.org/10.1007/BF01218586' },
      { citation: 'T. Lévy, “Yang–Mills measure on compact surfaces”, Mem. Amer. Math. Soc. 163 (2003)', url: 'https://arxiv.org/abs/math/0101239' },
      { citation: 'I. Chevyrev and H. Shen, “Invariant measure and universality of the 2D Yang–Mills Langevin dynamic”, Comm. Pure Appl. Math. (2026)', url: 'https://arxiv.org/abs/2302.12160' },
      { citation: 'A. Chandra, I. Chevyrev, M. Hairer and H. Shen, “Langevin dynamic for the 2D Yang–Mills measure”, Publ. Math. IHES 136, 1 (2022)', url: 'https://arxiv.org/abs/2006.04987' },
    ],
  },
  {
    id: 'yang-mills-3',
    kind: 'yang-mills',
    dimension: 3,
    status: 'open',
    headline: 'Open',
    year: 2024,
    text: 'Expected to exist, because its divergences are mild, but not constructed. Chandra, Chevyrev, Hairer and Shen (2024) proved that the stochastic Yang–Mills–Higgs flow in three dimensions has solutions for short times and that one choice of counterterms makes them gauge covariant: a candidate dynamics whose stationary state would be the theory. The stationary measure itself, and a mass gap, have not been obtained.',
    lesson: 'confinement',
    sources: [CCHS_3D, SUMMERS],
  },
  {
    id: 'yang-mills-4',
    kind: 'yang-mills',
    dimension: 4,
    status: 'open',
    headline: 'Open: a Millennium Problem',
    year: 2000,
    text: 'To prove that Yang–Mills theory exists in four dimensions and that its lightest particle has positive mass is one of the seven Clay Millennium Problems, set in 2000 and unsolved. Balaban proved in the 1980s that the lattice theory stays under control as the spacing shrinks (ultraviolet stability), which is expected to be the core of an existence proof, but the series stopped before correlation functions were constructed. In October 2026 OpenAI announced a machine-checked construction of a continuum limit; a group of experts judged on 10 November that it yields theories satisfying the Wightman axioms, but not that the infinite-volume limit is unique or that there is a mass gap, and it has not been refereed by a journal (checked 18 December 2026). Lattice simulations show a mass gap numerically; that is evidence, not proof.',
    lesson: 'confinement',
    sources: [
      JAFFE_WITTEN,
      { citation: 'Clay Mathematics Institute, “Yang–Mills and the Mass Gap” (status: unsolved)', url: 'https://www.claymath.org/millennium/yang-mills-the-maths-gap/' },
      { citation: 'Yang–Mills group, “Validation of the OpenAI Yang–Mills construction” (10 November 2026)', url: 'https://github.com/yang-mills-group/YM' },
      SUMMERS,
    ],
  },
  {
    id: 'cft-2',
    kind: 'cft',
    dimension: 2,
    status: 'constructed',
    headline: 'Many constructed',
    year: 2004,
    text: 'Belavin, Polyakov and Zamolodchikov (1984) showed that the infinite conformal symmetry of two dimensions solves a whole family of theories exactly. They have been made rigorous as vertex operator algebras and conformal nets, with a complete classification below central charge one (Kawahigashi and Longo, 2004), and Liouville theory was constructed by probabilistic methods (2016–20).',
    sources: [
      { citation: 'A. A. Belavin, A. M. Polyakov and A. B. Zamolodchikov, “Infinite conformal symmetry in two-dimensional quantum field theory”, Nucl. Phys. B 241, 333 (1984)', url: 'https://doi.org/10.1016/0550-3213(84)90052-X' },
      { citation: 'Y. Kawahigashi and R. Longo, “Classification of local conformal nets. Case c < 1”, Ann. of Math. 160, 493 (2004)', url: 'https://arxiv.org/abs/math-ph/0201015' },
      ...LIOUVILLE,
    ],
  },
  {
    id: 'cft-3',
    kind: 'cft',
    dimension: 3,
    status: 'open',
    headline: 'Open; known numerically',
    year: 2016,
    text: 'The critical point of the three-dimensional Ising model is believed to be a conformal field theory, and the conformal bootstrap pins down its scaling dimensions to six digits (El-Showk and collaborators, 2012; Kos, Poland, Simmons-Duffin and Vichi, 2016). Those are numerical bounds resting on the assumption that the theory exists and is conformal. Neither has been proved.',
    lesson: 'the-renormalisation-group',
    sources: [
      { citation: 'S. El-Showk et al., “Solving the 3D Ising Model with the Conformal Bootstrap”, Phys. Rev. D 86, 025022 (2012)', url: 'https://arxiv.org/abs/1203.6064' },
      { citation: 'F. Kos, D. Poland, D. Simmons-Duffin and A. Vichi, “Precision islands in the Ising and O(N) models”, JHEP 08 (2016) 036', url: 'https://arxiv.org/abs/1603.04436' },
    ],
  },
  {
    id: 'cft-4',
    kind: 'cft',
    dimension: 4,
    status: 'open',
    headline: 'Open',
    year: 1982,
    text: 'Free massless fields are conformal and rigorous. Interacting examples are believed to exist, such as gauge theories with enough massless quarks for the coupling to stop running at a fixed point (Banks and Zaks, 1982) and the maximally supersymmetric Yang–Mills theory, but none has been constructed.',
    sources: [
      { citation: 'T. Banks and A. Zaks, “On the phase structure of vector-like gauge theories with massless fermions”, Nucl. Phys. B 196, 189 (1982)', url: 'https://doi.org/10.1016/0550-3213(82)90035-9' },
      JAFFE_WITTEN,
    ],
  },
  {
    id: 'gravity-2',
    kind: 'gravity',
    dimension: 2,
    status: 'constructed',
    headline: 'Constructed',
    year: 2020,
    text: 'In two dimensions Einstein’s action is a topological number and quantum gravity reduces to Liouville theory, the field theory of the metric’s local scale. David, Kupiainen, Rhodes and Vargas (2016) constructed it as a probability measure on random surfaces, and Kupiainen, Rhodes and Vargas (2020) proved the formula for its three-point function that physicists had guessed in the 1990s.',
    sources: LIOUVILLE,
  },
  {
    id: 'gravity-3',
    kind: 'gravity',
    dimension: 3,
    status: 'open',
    headline: 'Open',
    year: 2007,
    text: 'Gravity in three dimensions has no gravitational waves; Witten (1988) recast it as a topological gauge theory and argued it is exactly soluble. Whether pure three-dimensional gravity with black holes exists as a quantum theory is unsettled: Maloney and Witten (2007) summed its known contributions and found a result that cannot be the partition function of an ordinary quantum system.',
    sources: [
      { citation: 'E. Witten, “2 + 1 dimensional gravity as an exactly soluble system”, Nucl. Phys. B 311, 46 (1988)', url: 'https://doi.org/10.1016/0550-3213(88)90143-5' },
      { citation: 'A. Maloney and E. Witten, “Quantum gravity partition functions in three dimensions”, JHEP 02 (2010) 029', url: 'https://arxiv.org/abs/0712.0155' },
      { citation: 'E. Witten, “Three-dimensional gravity revisited”, arXiv:0706.3359 (2007)', url: 'https://arxiv.org/abs/0706.3359' },
    ],
  },
  {
    id: 'gravity-4',
    kind: 'gravity',
    dimension: 4,
    status: 'effective-only',
    headline: 'An effective theory only',
    year: 1986,
    text: 'General relativity treated as a quantum field theory needs a new counterterm at two loops that no parameter of Einstein’s theory can absorb (Goroff and Sagnotti, 1986), and more at every further order. As an effective theory it is fine: Donoghue (1994) showed it gives definite, immeasurably small quantum corrections at ordinary energies. It gives out near the Planck scale, and what replaces it is not known.',
    sources: [
      { citation: 'M. H. Goroff and A. Sagnotti, “The ultraviolet behavior of Einstein gravity”, Nucl. Phys. B 266, 709 (1986)', url: 'https://doi.org/10.1016/0550-3213(86)90193-8' },
      DONOGHUE,
    ],
  },
];

export function rigourCell(kind: TheoryKind, dimension: Dimension): RigourCell | undefined {
  return RIGOUR_GRID.find((c) => c.kind === kind && c.dimension === dimension);
}

// ---------------------------------------------------------------------------
// 3c. What "exists" would mean
// ---------------------------------------------------------------------------

export interface Axiom {
  id: string;
  name: string;
  statement: string;
  /** Where in this module the reader met it. */
  seen: string;
  lesson: string;
}

/** The Wightman axioms, informally, with the Euclidean condition that replaces positivity. */
export const AXIOMS: Axiom[] = [
  {
    id: 'states',
    name: 'States',
    statement: 'The states form a Hilbert space, and exactly one of them, the vacuum, looks the same to every observer in uniform motion.',
    seen: 'The ground state of the chain of oscillators, with particles as its excitations.',
    lesson: 'fields-from-oscillators',
  },
  {
    id: 'fields',
    name: 'Fields',
    statement: 'A field at a point is not an operator. Only its average over a small region is: fields are operator-valued distributions.',
    seen: 'The average of a vacuum sample over a disc swung more wildly the smaller the disc; at a single point the variance is infinite in the continuum.',
    lesson: 'the-vacuum',
  },
  {
    id: 'covariance',
    name: 'Relativity',
    statement: 'Translations, rotations and boosts act on the states and transform the fields into themselves.',
    seen: 'The propagator 1/(p² + m²) treats every direction of spacetime alike.',
    lesson: 'propagators-and-forces',
  },
  {
    id: 'spectrum',
    name: 'Stability',
    statement: 'Energy is bounded below, and no state has less energy than the vacuum in any frame.',
    seen: 'In imaginary time every state decays at a rate set by its energy, leaving the ground state; that works only because the energies have a floor.',
    lesson: 'the-path-integral',
  },
  {
    id: 'locality',
    name: 'Causality',
    statement: 'Fields at spacelike separation commute, or anticommute for half-integer spin, so no measurement can signal faster than light.',
    seen: 'A single particle’s wave packet leaked outside its light cone, and the field’s commutator cancelled the leak exactly.',
    lesson: 'relativity-and-antiparticles',
  },
  {
    id: 'reflection',
    name: 'Euclidean form',
    statement: 'Osterwalder and Schrader (1973–75): correlation functions in imaginary time that are symmetric, Euclidean invariant and reflection positive can be continued back to a theory obeying all of the above.',
    seen: 'Every Monte Carlo simulation in this module sampled such correlation functions; reflection positivity is what makes them decay like sums of positive exponentials.',
    lesson: 'the-path-integral',
  },
];

export const AXIOM_SOURCES: Source[] = [
  WIGHTMAN_1956,
  { citation: 'K. Osterwalder and R. Schrader, “Axioms for Euclidean Green’s functions”, Commun. Math. Phys. 31, 83 (1973)', url: 'https://doi.org/10.1007/BF01645738' },
  { citation: 'K. Osterwalder and R. Schrader, “Axioms for Euclidean Green’s functions II”, Commun. Math. Phys. 42, 281 (1975)', url: 'https://doi.org/10.1007/BF01608978' },
  { citation: 'J. Earman and D. Fraser, “Haag’s theorem and its implications for the foundations of quantum field theory”, Erkenntnis 64, 305 (2006)', url: 'https://doi.org/10.1007/s10670-005-5814-y' },
];

export interface OpenQuestion {
  id: string;
  question: string;
  status: string;
  /** A lesson slug of this module, or a route of another module beginning with "/". */
  link: string;
  linkLabel: string;
}

export const OPEN_QUESTIONS: OpenQuestion[] = [
  {
    id: 'confinement',
    question: 'A proof of confinement',
    status: 'Seen in every lattice simulation of QCD and never derived from the equations; proved only for lattice theories at strong coupling.',
    link: 'confinement',
    linkLabel: 'Confinement on a Lattice',
  },
  {
    id: 'strong-cp',
    question: 'The strong CP problem',
    status: 'QCD allows an angle θ that would give the neutron an electric dipole moment; none is seen, so θ is below about 10⁻¹⁰, and nothing in the theory says why.',
    link: 'anomalies-and-topology',
    linkLabel: 'Anomalies and Topology',
  },
  {
    id: 'resummation',
    question: 'What the perturbation series means',
    status: 'The series of QED and QCD are believed to diverge (Dyson, 1952). In the low-dimensional theories that have been constructed, the series does determine the answer; in four dimensions nobody knows what, if anything, it sums to.',
    link: 'a-field-theory-in-one-integral',
    linkLabel: 'A Field Theory in One Integral',
  },
  {
    id: 'quantum-gravity',
    question: 'Quantum gravity beyond the effective theory',
    status: 'Low-energy quantum gravity is a working effective field theory. Its completion at the Planck scale is unknown, and no proposal has been tested.',
    link: '/string-theory',
    linkLabel: 'String Theory',
  },
  {
    id: 'no-lagrangian',
    question: 'Theories with no Lagrangian',
    status: 'Some quantum field theories are believed to exist that cannot be written as fields with an action at all, so none of the methods of this module defines them.',
    link: 'the-renormalisation-group',
    linkLabel: 'The Renormalisation Group',
  },
];
