/**
 * Reference data for sphere packing.
 *
 * Densities are the fraction of space filled by non-overlapping equal spheres.
 * Kissing numbers count how many unit spheres can touch one central unit sphere.
 * Where a dimension is unsolved, best-known lower and upper bounds are given
 * instead of an exact value.
 */

export interface PackingRecord {
  dimension: number;
  /** Best packing density known in this dimension. */
  density: number;
  /** Name of the arrangement achieving it. */
  packing: string;
  /** True when the density is proven optimal, not merely the best known. */
  proven: boolean;
  /** Closed form of the density, for display. */
  formula?: string;
  /** Who proved optimality, and when. */
  provenBy?: string;
}

/**
 * Densest packings known, dimensions 1–8 plus the notable higher cases.
 * Only dimensions 1, 2, 3, 8 and 24 have proven optima.
 */
export const PACKING_RECORDS: PackingRecord[] = [
  {
    dimension: 1,
    density: 1,
    packing: 'Segments on a line',
    proven: true,
    formula: '1',
    provenBy: 'Trivial',
  },
  {
    dimension: 2,
    density: Math.PI / Math.sqrt(12),
    packing: 'Hexagonal (A₂)',
    proven: true,
    formula: 'π/√12',
    provenBy: 'Thue 1890, Fejes Tóth 1940',
  },
  {
    dimension: 3,
    density: Math.PI / Math.sqrt(18),
    packing: 'Face-centred cubic (A₃)',
    proven: true,
    formula: 'π/√18',
    provenBy: 'Hales 1998, formalised 2014',
  },
  {
    dimension: 4,
    density: Math.PI ** 2 / 16,
    packing: 'D₄ (checkerboard)',
    proven: false,
    formula: 'π²/16',
  },
  {
    dimension: 5,
    density: Math.PI ** 2 / (15 * Math.sqrt(2)),
    packing: 'D₅',
    proven: false,
    formula: 'π²/(15√2)',
  },
  {
    dimension: 6,
    density: Math.PI ** 3 / (48 * Math.sqrt(3)),
    packing: 'E₆',
    proven: false,
    formula: 'π³/(48√3)',
  },
  {
    dimension: 7,
    density: Math.PI ** 3 / 105,
    packing: 'E₇',
    proven: false,
    formula: 'π³/105',
  },
  {
    dimension: 8,
    density: Math.PI ** 4 / 384,
    packing: 'E₈',
    proven: true,
    formula: 'π⁴/384',
    provenBy: 'Viazovska 2016',
  },
  {
    dimension: 12,
    density: Math.PI ** 6 / 19440,
    packing: 'K₁₂ (Coxeter–Todd)',
    proven: false,
    formula: 'π⁶/19440',
  },
  {
    dimension: 16,
    density: Math.PI ** 8 / 645120,
    packing: 'Λ₁₆ (Barnes–Wall)',
    proven: false,
    formula: 'π⁸/645120',
  },
  {
    dimension: 24,
    density: Math.PI ** 12 / 479001600,
    packing: 'Leech lattice (Λ₂₄)',
    proven: true,
    formula: 'π¹²/12!',
    provenBy: 'Cohn, Kumar, Miller, Radchenko, Viazovska 2016',
  },
];

export interface KissingRecord {
  dimension: number;
  /** Best construction known. */
  lower: number;
  /** Best proven ceiling. Equal to `lower` when the dimension is solved. */
  upper: number;
  /** True when lower === upper and the value is proven. */
  proven: boolean;
  /** Arrangement achieving the lower bound. */
  arrangement?: string;
  note?: string;
}

/**
 * Kissing numbers. Exact in dimensions 1, 2, 3, 4, 8 and 24 only;
 * everywhere else a stubborn gap remains between construction and proof.
 */
export const KISSING_RECORDS: KissingRecord[] = [
  { dimension: 1, lower: 2, upper: 2, proven: true, arrangement: 'Two neighbours on a line' },
  { dimension: 2, lower: 6, upper: 6, proven: true, arrangement: 'Hexagonal ring' },
  {
    dimension: 3,
    lower: 12,
    upper: 12,
    proven: true,
    arrangement: 'Cuboctahedron (FCC)',
    note: 'The Newton–Gregory question, settled in 1953',
  },
  {
    dimension: 4,
    lower: 24,
    upper: 24,
    proven: true,
    arrangement: 'D₄ / 24-cell',
    note: 'Settled by Musin in 2003',
  },
  { dimension: 5, lower: 40, upper: 44, proven: false, arrangement: 'D₅' },
  { dimension: 6, lower: 72, upper: 78, proven: false, arrangement: 'E₆' },
  { dimension: 7, lower: 126, upper: 134, proven: false, arrangement: 'E₇' },
  {
    dimension: 8,
    lower: 240,
    upper: 240,
    proven: true,
    arrangement: 'E₈ root system',
    note: 'The 240 roots of E₈, each touching the centre',
  },
  { dimension: 9, lower: 306, upper: 363, proven: false, arrangement: 'Λ₉' },
  {
    dimension: 10,
    lower: 510,
    upper: 553,
    proven: false,
    arrangement: 'Ganzhinov’s highly symmetric configuration',
    note: 'Lower bound raised from 500 to 510 in 2025',
  },
  {
    dimension: 11,
    lower: 604,
    upper: 868,
    proven: false,
    arrangement: 'Configuration found by Bianchi, Kwon, Pappu and Zou',
    note: 'Long-standing lower bound 582; 604 is from a 2026 preprint',
  },
  {
    dimension: 12,
    lower: 841,
    upper: 1355,
    proven: false,
    arrangement: 'Takhanov, Assylbekov and Yun’s configuration',
    note: 'Lower bound raised from 840 to 841 in a 2026 preprint',
  },
  { dimension: 16, lower: 4320, upper: 7355, proven: false, arrangement: 'Λ₁₆' },
  {
    dimension: 19,
    lower: 11948,
    upper: 31066,
    proven: false,
    arrangement: 'Odd-sign construction inside the Golay code',
    note: 'Lower bound raised from 11,692 to 11,948 in 2026',
  },
  {
    dimension: 24,
    lower: 196560,
    upper: 196560,
    proven: true,
    arrangement: 'Leech lattice minimal vectors',
    note: 'Proven optimal by Odlyzko and Sloane, 1979',
  },
];

/** Random close packing — what you get by pouring spheres in and shaking. */
export const RANDOM_CLOSE_PACKING_DENSITY = 0.64;

/** Random loose packing — poured gently, no shaking. */
export const RANDOM_LOOSE_PACKING_DENSITY = 0.55;

/** Simple cubic packing, π/6. Not dense, but easy to picture. */
export const SIMPLE_CUBIC_DENSITY = Math.PI / 6;

/** Body-centred cubic, π√3/8. */
export const BODY_CENTRED_CUBIC_DENSITY = (Math.PI * Math.sqrt(3)) / 8;

/** Kepler's density, π/√18 ≈ 0.74048. Achieved by both FCC and HCP. */
export const KEPLER_DENSITY = Math.PI / Math.sqrt(18);

/** Densest circle packing in the plane, π/√12 ≈ 0.90690. */
export const HEXAGONAL_DENSITY = Math.PI / Math.sqrt(12);

interface BoundEvent {
  year: number;
  /** 'upper' bounds rule packings out; 'lower' bounds construct them. */
  kind: 'upper' | 'lower' | 'exact';
  title: string;
  who: string;
  /**
   * Asymptotic exponent c in density ≈ 2^(-c·n). Lower bounds of the
   * form c·n^k·2^(-n) all have exponent 1 — the polynomial factor is the
   * battleground, which is why progress there looks so slow.
   */
  exponent?: number;
  /** Polynomial prefactor for lower bounds, as a display string. */
  prefactor?: string;
  summary: string;
}

/**
 * The bounds race. Upper bounds squeeze from above, lower bounds build from
 * below, and the true density lives somewhere in a gap that is still
 * exponentially wide in high dimensions.
 */
export const BOUNDS_TIMELINE: BoundEvent[] = [
  {
    year: 1611,
    kind: 'exact',
    title: 'Kepler states the conjecture',
    who: 'Johannes Kepler',
    summary:
      'Stacking cannonballs the way a grocer stacks oranges fills π/√18 ≈ 74% of space, and Kepler asserts nothing does better.',
  },
  {
    year: 1831,
    kind: 'exact',
    title: 'Gauss proves the lattice case',
    who: 'Carl Friedrich Gauss',
    summary:
      'No lattice packing in three dimensions beats face-centred cubic. Non-lattice packings stay open for another 167 years.',
  },
  {
    year: 1905,
    kind: 'lower',
    title: 'Minkowski’s existence bound',
    who: 'Hermann Minkowski',
    exponent: 1,
    prefactor: '≈ 1',
    summary:
      'A counting argument shows some lattice reaches density about 2^(−n). No construction — just a proof that one must exist.',
  },
  {
    year: 1947,
    kind: 'lower',
    title: 'Rogers’ ellipsoid method',
    who: 'Claude Ambrose Rogers',
    exponent: 1,
    prefactor: 'c·n',
    summary:
      'Growing an ellipsoid inside a lattice gains a factor of n. For 78 years later work improves on it only by logarithmic factors.',
  },
  {
    year: 1978,
    kind: 'upper',
    title: 'The Kabatianskii–Levenshtein bound',
    who: 'Kabatianskii & Levenshtein',
    exponent: 0.5990558,
    summary:
      'Linear programming on spherical codes proves no packing beats 2^(−0.5990558·n). The best general upper bound for 48 years.',
  },
  {
    year: 1992,
    kind: 'lower',
    title: 'Ball’s improvement',
    who: 'Keith Ball',
    exponent: 1,
    prefactor: '2(n−1)ζ(n)',
    summary:
      'A cleaner argument doubles Rogers’ constant. The shape of the bound, c·n·2^(−n), does not budge.',
  },
  {
    year: 2016,
    kind: 'exact',
    title: 'Dimensions 8 and 24 are solved',
    who: 'Maryna Viazovska and collaborators',
    summary:
      'Magic functions built from modular forms prove E₈ and the Leech lattice are optimal — the only dimensions above three ever settled.',
  },
  {
    year: 2025,
    kind: 'lower',
    title: 'Klartag’s stochastic ellipsoid',
    who: 'Bo’az Klartag',
    exponent: 1,
    prefactor: 'c·n²',
    summary:
      'A randomly growing ellipsoid gains another factor of n — the largest improvement to the lower bound since 1947.',
  },
  {
    year: 2026,
    kind: 'upper',
    title: 'The linear programming ceiling',
    who: 'OpenAI’s Astra model',
    exponent: 0.6044005,
    summary:
      'The first improvement to the general upper bound exponent since 1978, pinning the exact asymptotic limit of the Cohn–Elkies method at e/2π.',
  },
];

/** The Kabatianskii–Levenshtein exponent, unbeaten from 1978 to 2026. */
export const KL_EXPONENT = 0.5990558;

/** The 2026 exponent, derived from the exact asymptotics of the LP bound. */
export const LP_CEILING_EXPONENT = 0.6044005;

/**
 * The limit of LP_d^(2/d) as d → ∞, equal to e/(2π) ≈ 0.4326 — so
 * LP_d^(1/d) → √(e/2π) ≈ 0.6577. Minus half the base-2 logarithm of
 * e/(2π) is what fixes LP_CEILING_EXPONENT.
 */
export const LP_ASYMPTOTIC_LIMIT = Math.E / (2 * Math.PI);
