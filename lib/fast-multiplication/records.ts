/**
 * The record for ω, the matrix multiplication exponent, from 1969 to the end of 2026, with a source for each
 * step. Values are as stated in the sources (tables in arXiv:2608.16884 and arXiv:2610.10593 list the chain).
 * OpenAI's manuscripts carry dates of 23 September to 2 October 2026, but its repository became public on
 * 6 October 2026, which is the date used here. Checked 2026-12-25.
 */

/** How settled a result is, in the site's own wording. */
export type Standing = 'refereed' | 'thesis' | 'preprint' | 'certificate' | 'lean-rechecked' | 'lean-claimed';
export const STANDING_TEXT: Record<Standing, string> = {
  refereed: 'Refereed',
  thesis: 'PhD thesis',
  preprint: 'Preprint, not yet refereed',
  certificate: 'Computer-checked certificate, not a paper, not refereed',
  'lean-rechecked': 'Lean proof, re-checked independently, not yet refereed',
  'lean-claimed': 'Claimed, with a Lean proof',
};

export interface OmegaRecord {
  /** Decimal year, for placing on the timeline. */
  at: number;
  date: string;
  /** Upper bound on ω proved by this work. */
  omega: number;
  /** The exact value as the source states it. */
  shown: string;
  who: string;
  how: string;
  standing: Standing;
  source: string;
  /** Over which numbers the bound holds, when that matters. */
  over?: string;
  /** Why a result is shown beside the record line instead of on it. */
  aside?: string;
}

const OPENAI = 'https://github.com/openai/math/blob/main/';
export const NINE_QUARTERS_UPPER = `${OPENAI}preprints/Matrix-Multiplication-Nine-Fourths-October-2-2026/paper.pdf`;
const NINE_QUARTERS_EXACT = `${OPENAI}preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf`;
const EVERY_FIELD = `${OPENAI}preprints/Staggered-extraction-for-exact-matrix-multiplication-over-every-field-September-24-2026/Staggered-extraction-for-exact-matrix-multiplication-over-every-field-September-24-2026.pdf`;
export const TOLEDO_CHECK = 'https://carlostoledo.co/omega/';
/** MathVet's independent re-run of OpenAI's Lean statements for the upper bound (family 107), October 2026. */
export const MATHVET_107 = 'https://github.com/mathvet/mathvet/blob/main/reviews/openai-math/fidelity-table.csv';
/** Papers by others that write out a proof of ω ≤ 9/4. All of them start from OpenAI's, and say so. */
export const OUTSIDE_PROOFS = [
  { who: 'Rafael Pass', what: 'a short constructive proof that isolates OpenAI’s packing', source: 'https://arxiv.org/abs/2610.28627', date: '20 October 2026' },
  { who: 'Amanov, van den Berg and Zuiddam', what: 'an exposition that works over every field and shows that 9/4 is as far as these ingredients go', source: 'https://arxiv.org/abs/2610.30054', date: '21 October 2026' },
  { who: 'Baitian Li', what: 'an exposition built on one lemma about overlapping tensors', source: 'https://arxiv.org/abs/2611.04175', date: '3 November 2026' },
  { who: 'Doğan, Lysikov, Sakabe and Walter', what: 'an exposition over every field, with a Lean proof of its own', source: 'https://arxiv.org/abs/2611.09716', date: '6 November 2026' },
] as const;

export const RECORDS: readonly OmegaRecord[] = [
  { at: 1969.5, date: '1969', omega: 2.8074, shown: 'log₂ 7 ≈ 2.8074', who: 'Volker Strassen', how: 'seven products for a 2 × 2 product', standing: 'refereed', source: 'https://doi.org/10.1007/BF02165411' },
  { at: 1978.8, date: '1978', omega: 2.796, shown: '2.796', who: 'Victor Pan', how: 'trilinear aggregating', standing: 'refereed', source: 'https://doi.org/10.1109/SFCS.1978.34' },
  { at: 1979.5, date: '1979', omega: 2.7799, shown: '2.7799', who: 'Bini, Capovani, Romani and Lotti', how: 'approximate schemes (border rank)', standing: 'refereed', source: 'https://doi.org/10.1016/0020-0190(79)90113-3' },
  { at: 1981.5, date: '1981', omega: 2.522, shown: '2.522', who: 'Arnold Schönhage', how: 'sums of independent products (the τ-theorem)', standing: 'refereed', source: 'https://doi.org/10.1137/0210032' },
  { at: 1982.2, date: '1982', omega: 2.517, shown: '2.517', who: 'Francesco Romani', how: 'sums of rectangular products', standing: 'refereed', source: 'https://doi.org/10.1137/0211020' },
  { at: 1982.6, date: '1982', omega: 2.495548, shown: '2.4955', who: 'Coppersmith and Winograd', how: 'combining Schönhage’s ideas with rectangular products', standing: 'refereed', source: 'https://doi.org/10.1137/0211038' },
  { at: 1986.8, date: '1986', omega: 2.479, shown: '2.479', who: 'Volker Strassen', how: 'the laser method', standing: 'refereed', source: 'https://doi.org/10.1109/SFCS.1986.52' },
  { at: 1990.2, date: '1990', omega: 2.375477, shown: '2.375477', who: 'Coppersmith and Winograd', how: 'the laser method on their own tensor, with progression-free sets', standing: 'refereed', source: 'https://doi.org/10.1016/S0747-7171(08)80013-2' },
  { at: 2010.5, date: '2010', omega: 2.37369, shown: '2.37369', who: 'Andrew Stothers', how: 'the fourth power of the Coppersmith–Winograd tensor', standing: 'thesis', source: 'http://hdl.handle.net/1842/4734' },
  { at: 2012.4, date: '2012', omega: 2.3729, shown: '2.3729', who: 'Virginia Vassilevska Williams', how: 'higher powers, analysed by computer', standing: 'refereed', source: 'https://doi.org/10.1145/2213977.2214056' },
  { at: 2014.1, date: '2014', omega: 2.3728639, shown: '2.3728639', who: 'François Le Gall', how: 'faster optimisation of the same analysis', standing: 'refereed', source: 'https://arxiv.org/abs/1401.7714' },
  { at: 2020.8, date: '2021', omega: 2.3728596, shown: '2.3728596', who: 'Alman and Vassilevska Williams', how: 'refined laser method', standing: 'refereed', source: 'https://arxiv.org/abs/2010.05846' },
  { at: 2022.8, date: '2023', omega: 2.371866, shown: '2.371866', who: 'Duan, Wu and Zhou', how: 'asymmetric hashing', standing: 'refereed', source: 'https://arxiv.org/abs/2210.10173' },
  { at: 2023.5, date: '2024', omega: 2.371552, shown: '2.371552', who: 'Vassilevska Williams, Xu, Xu and Zhou', how: 'more asymmetry', standing: 'refereed', source: 'https://arxiv.org/abs/2307.07970' },
  { at: 2024.3, date: '2025', omega: 2.371339, shown: '2.371339', who: 'Alman, Duan, Vassilevska Williams, Xu, Xu and Zhou', how: 'more asymmetry still', standing: 'refereed', source: 'https://arxiv.org/abs/2404.16349' },
  { at: 2026.63, date: '17 August 2026', omega: 2.371177, shown: '2.371177', who: 'Dupont and coauthors, from Google DeepMind and universities', how: 'computer search over laser-method parameters', standing: 'preprint', source: 'https://arxiv.org/abs/2608.16884' },
  { at: 2026.763, date: '6 October 2026', omega: 2.371054886, shown: '2.371054886', who: 'OpenAI', how: 'staggered extraction', standing: 'lean-rechecked', source: EVERY_FIELD, over: 'every field' },
  { at: 2026.764, date: '6 October 2026', omega: 2.258, shown: '2.258', who: 'OpenAI', how: 'a new way past the laser method’s limits', standing: 'lean-rechecked', source: `${OPENAI}preprints/Complex-Matrix-Multiplication-Below-2.258-and-Rectangular-Bounds-September-24-2026/Complex-Matrix-Multiplication-Below-2.258-and-Rectangular-Bounds-September-24-2026.pdf`, over: 'the complex numbers' },
  { at: 2026.765, date: '6 October 2026', omega: 2.25, shown: '9/4 = 2.25', who: 'OpenAI', how: 'polynomial packings', standing: 'lean-rechecked', source: NINE_QUARTERS_UPPER, over: 'the complex numbers' },
];

/** Results of the same week that are not part of the record line, each with the reason. */
export const SIDE_RECORDS: readonly OmegaRecord[] = [
  { at: 2026.758, date: '5 October 2026', omega: 2.371169353, shown: '2.371169353', who: 'an anonymous author on GitHub', how: 'laser-method optimisation on a laptop, with the arithmetic certified in Lean', standing: 'certificate', source: 'https://github.com/bsd-developer/matrix-math-publish/releases/tag/l4-2026-10-04-search043', aside: 'The lowest public value for a day, but released as software that relies on a published theorem, not as a paper.' },
  { at: 2026.77, date: '6 October 2026', omega: 2.37115924, shown: '2.37115924', who: 'Reza Zadeh', how: 'laser-method optimisation, found independently', standing: 'preprint', source: 'https://arxiv.org/abs/2610.10593', aside: 'Submitted on the day OpenAI’s lower values became public, so it never held the record.' },
];

/** The matching lower bound, a separate claim with weaker outside support. */
export const FLOOR = {
  date: '24 November 2026',
  shown: '9/4',
  who: 'OpenAI',
  standing: 'lean-rechecked' as Standing,
  source: NINE_QUARTERS_EXACT,
  check: TOLEDO_CHECK,
  checkDate: '25 November 2026',
  before: 2,
};

/** Bläser's bound for n × n schemes over any field, n ≥ 3: 2n² + n − 2. At these sizes it beats his 5n²/2 − 3n of 1999. */
export const BLASER_2003 = 'https://doi.org/10.1016/S0885-064X(02)00007-9';

/** Fewest products known for small products, and the best lower bounds. */
export interface SmallCase {
  dims: string;
  schoolbook: number;
  best: number;
  bestOver: string;
  bestWho: string;
  lower: number;
  lowerWho: string;
  source: string;
  /** What is known when the arithmetic changes. */
  note?: string;
}
export const SMALL_CASES: readonly SmallCase[] = [
  { dims: '2 × 2 × 2', schoolbook: 8, best: 7, bestOver: 'every ring', bestWho: 'Strassen 1969', lower: 7, lowerWho: 'Winograd 1971; Hopcroft and Kerr 1971', source: 'https://doi.org/10.1016/0024-3795(71)90009-7' },
  { dims: '3 × 3 × 3', schoolbook: 27, best: 23, bestOver: 'every ring', bestWho: 'Laderman 1976', lower: 19, lowerWho: 'Bläser 2003, for every field', source: BLASER_2003, note: 'Modulo 2, preprints from 2026 raised the bound step by step to 22 (Rudich and Rousseau, arXiv:2610.01639) and then 23 (Tomar, arXiv:2610.11823; Tomar, Rousseau and Rudich, arXiv:2612.19539), the last two steps with Lean proofs. If they hold, 23 is exact modulo 2 and for schemes with whole-number coefficients; schemes with fractions or decimals could still do better. None was refereed by December 2026.' },
  { dims: '4 × 4 × 4', schoolbook: 64, best: 47, bestOver: 'arithmetic modulo 2', bestWho: 'AlphaTensor 2022', lower: 34, lowerWho: 'Bläser 2003, for every field', source: 'https://doi.org/10.1038/s41586-022-05172-4', note: 'With complex numbers the fewest known is 48 (AlphaEvolve, 2025), and the same with fractions (Dumas, Pernet and Sedoglavic, 2025).' },
  { dims: '5 × 5 × 5', schoolbook: 125, best: 93, bestOver: 'every ring', bestWho: 'Moosbauer and Poole 2025', lower: 53, lowerWho: 'Bläser 2003, for every field', source: 'https://arxiv.org/abs/2502.04514' },
];
