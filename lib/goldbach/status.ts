/**
 * Where Goldbach's conjecture stands. Every fact in the module that can go out of date is here:
 * update an entry, its `checked` date and AS_OF together.
 *
 * Wording used across the site:
 *  - proved: refereed, or otherwise accepted by the field;
 *  - lean: a Lean proof re-checked by someone other than its authors, not yet refereed;
 *  - claimed: a manuscript or formal proof with no independent check found;
 *  - open.
 */
export const AS_OF = '2026-12-24';
export const AS_OF_TEXT = '24 December 2026';

export type Standing = 'proved' | 'computed' | 'lean' | 'claimed' | 'open';

export interface StatusEntry {
  id: string;
  title: string;
  standing: Standing;
  /** One or two sentences: exactly what is known. */
  summary: string;
  /** What it rests on, and what it leaves out. */
  detail: string;
  source: string;
  url?: string;
  checked: string;
}

export const STATUS: readonly StatusEntry[] = [
  {
    id: 'two',
    title: 'Every even number above 2 is a sum of two primes',
    standing: 'open',
    summary: 'Open. No proof has been accepted, and none of the results below implies it.',
    detail: 'It is open even for “all large enough even numbers”. The generalised Riemann hypothesis is not known to imply it either.',
    source: 'Letter from Goldbach to Euler, 7 June 1742; Bhowmik and Grimmelt, survey, arXiv 2607.27282 (July 2026)',
    url: 'https://arxiv.org/abs/2607.27282',
    checked: AS_OF,
  },
  {
    id: 'checked',
    title: 'Every even number up to 4 × 10^18',
    standing: 'computed',
    summary: 'Checked one by one, and double-checked up to 4 × 10^17. No exception.',
    detail: 'The hardest case needed the prime 9781, at 3,325,581,707,333,960,528.',
    source: 'Oliveira e Silva, Herzog and Pardi, Math. Comp. 83 (2014), 2033–2060',
    url: 'https://sweet.ua.pt/tos/goldbach.html',
    checked: AS_OF,
  },
  {
    id: 'three',
    title: 'Every odd number above 5 is a sum of three primes',
    standing: 'proved',
    summary: 'Proved by Harald Helfgott in 2013, building on Vinogradov’s theorem of 1937, and accepted by the field.',
    detail:
      'The papers are preprints. A book version was accepted for the Annals of Mathematics Studies in 2015 subject to revision. The author chose to rewrite it, and it is still listed as “to appear”. In November 2026 a Lean version by Charlie Reams was re-checked by another person. It takes two computations as inputs: Platt’s check of zeros of L-functions, and the check of even numbers to 4 × 10^18.',
    source: 'Helfgott, arXiv 1305.2897, 1312.7748 and 1501.05438; calr3/ternary-goldbach on GitHub; Quanta, 11 November 2026',
    url: 'https://arxiv.org/abs/1312.7748',
    checked: AS_OF,
  },
  {
    id: 'three-grh',
    title: 'Three primes, from the generalised Riemann hypothesis',
    standing: 'proved',
    summary: 'In 1997 Deshouillers, Effinger, te Riele and Zinoviev proved that GRH implies every odd number above 5 is a sum of three primes.',
    detail: 'With the Lean proof of GRH below, this gives a second route to a theorem that was already known. It says nothing about two primes.',
    source: 'Electronic Research Announcements of the AMS 3 (1997), 99–104',
    checked: AS_OF,
  },
  {
    id: 'grh',
    title: 'GRH for Dirichlet L-functions',
    standing: 'lean',
    summary: 'Levent Alpöge’s Lean proof, announced on 20 November 2026, was re-checked independently by Andrew Sutherland. It is not yet refereed.',
    detail: 'Several results on this page that used to be conditional on GRH now rest on this proof instead.',
    source: 'Andrew Sutherland’s page on the check, November 2026',
    url: 'https://math.mit.edu/~drew/grh/',
    checked: AS_OF,
  },
  {
    id: 'chen',
    title: 'Every large even number is a prime plus a number with at most two prime factors',
    standing: 'proved',
    summary: 'Proved by Chen Jingrun: announced in 1966, published in full in 1973.',
    detail: '“Large” has been made explicit: above e^(e^32.7) without any hypothesis.',
    source: 'Chen, Scientia Sinica 16 (1973), 157–176; Bordignon, Johnston and Starichkova on the explicit version',
    checked: AS_OF,
  },
  {
    id: 'chen-all',
    title: 'Chen’s theorem for every even number from 4 on',
    standing: 'claimed',
    summary: 'Two preprints of late 2026 claim it, by Li and Shen and by the “Our Goldbach” project, each with a Lean file.',
    detail: 'Both use GRH and the computer check to 4 × 10^18 as inputs. We found no independent check of either.',
    source: 'arXiv 2612.02559 (v2, 14 December 2026) and 2612.38135 (23 December 2026)',
    url: 'https://arxiv.org/abs/2612.02559',
    checked: AS_OF,
  },
  {
    id: 'almost-all',
    title: 'Almost all even numbers are sums of two primes',
    standing: 'proved',
    summary: 'Proved in 1937–38 by van der Corput, Chudakov and Estermann. At most X^0.72 even numbers up to X can fail, for large X.',
    detail: 'The exponent 0.72 is Pintz’s, from a 2018 preprint. Zhao’s preprint of November 2025 has 0.7.',
    source: 'Montgomery and Vaughan, Acta Arith. 27 (1975); Pintz, arXiv 1804.09084; Zhao, arXiv 2511.05631 (v2, January 2026)',
    url: 'https://arxiv.org/abs/1804.09084',
    checked: AS_OF,
  },
  {
    id: 'droll',
    title: 'At most X^0.129 exceptions up to X',
    standing: 'claimed',
    summary: 'A preprint of 1 December 2026 claims every exponent above 29/225, about 0.1289.',
    detail:
      'It comes with a Lean formalisation that takes the Lean GRH theorem as an input. Its page is labelled “Primarily AI-generated text”. It is not refereed, and we found no independent check. Any positive exponent still leaves room for infinitely many exceptions.',
    source: 'Droll, Hexagon 2611.01394 (v1, posted 1 December 2026)',
    url: 'https://hexagonmath.org/2611.01394',
    checked: AS_OF,
  },
  {
    id: 'few',
    title: 'Every whole number above 1 is a sum of at most four primes',
    standing: 'proved',
    summary: 'It follows from the three-primes theorem: take 3 away from an even number and split the odd rest.',
    detail: 'Terence Tao had proved in 2012 that every odd number above 1 needs at most five. Goldbach’s conjecture would bring four down to three.',
    source: 'Tao, Math. Comp. 83 (2014), 997–1038; Helfgott, arXiv 1312.7748',
    checked: AS_OF,
  },
  {
    id: 'polynomials',
    title: 'Goldbach for polynomials over certain finite fields',
    standing: 'proved',
    summary: 'Sawin and Shusterman’s work on twin primes for polynomials also gives sums of two primes, when the field is a large enough power of an odd prime.',
    detail: 'The condition is q > 685,090 p². Their method gets round the parity barrier using geometry that ordinary whole numbers do not have.',
    source: 'Sawin and Shusterman, Annals of Mathematics 196 (2022), Remark 1.2; arXiv 1808.04001',
    url: 'https://arxiv.org/abs/1808.04001',
    checked: AS_OF,
  },
];

/* --------------------------------------------- size of the exceptional set */

export interface ExponentEntry {
  year: number;
  who: string;
  /** At most X^θ exceptions up to X (up to factors smaller than any power). */
  theta: number;
  standing: Exclude<Standing, 'open' | 'computed'>;
  /** What the argument takes as given. */
  needs: 'nothing' | 'GRH' | 'zero-free';
  note: string;
}

/**
 * Exponents for the exceptional set. Collected from the introductions of Pintz (arXiv 1804.09084),
 * Bhowmik and Grimmelt (2607.27282) and the papers named. Theorems proved under GRH are marked as
 * needing it; since November 2026 a Lean proof of GRH stands behind them.
 */
export const EXPONENTS: readonly ExponentEntry[] = [
  { year: 1924, who: 'Hardy and Littlewood', theta: 0.5, standing: 'proved', needs: 'GRH', note: 'The first result of this kind, and it assumed GRH.' },
  { year: 1980, who: 'Chen and Pan', theta: 0.99, standing: 'proved', needs: 'nothing', note: 'Montgomery and Vaughan had shown in 1975 that some exponent below 1 works. This was the first number put to it.' },
  { year: 1983, who: 'Chen', theta: 0.96, standing: 'proved', needs: 'nothing', note: 'The same method, tightened.' },
  { year: 1989, who: 'Chen and Liu', theta: 0.95, standing: 'proved', needs: 'nothing', note: 'The same method, tightened again.' },
  { year: 2000, who: 'Li', theta: 0.914, standing: 'proved', needs: 'nothing', note: 'Li had reached 0.921 a year earlier.' },
  { year: 2010, who: 'Lu', theta: 0.879, standing: 'proved', needs: 'nothing', note: 'Thirty years of work had taken the exponent from 0.99 to here.' },
  { year: 2018, who: 'Pintz', theta: 0.72, standing: 'proved', needs: 'nothing', note: 'A big step, using explicit formulas for the major arcs. It is a preprint that later papers build on.' },
  { year: 2026.06, who: 'Zhao', theta: 0.7, standing: 'claimed', needs: 'nothing', note: 'A preprint (arXiv 2511.05631, v2 of January 2026). The bound is ineffective: it gives no way to say how large X must be.' },
  { year: 2026.78, who: 'Pintz and Althöfer', theta: 7 / 12, standing: 'claimed', needs: 'zero-free', note: 'A preprint (arXiv 2610.15559, October 2026) giving 7/12. It uses a uniform strip free of zeros of L-functions, a weaker statement than GRH.' },
  { year: 2026.92, who: 'Droll', theta: 29 / 225, standing: 'claimed', needs: 'GRH', note: 'A preprint (Hexagon 2611.01394, December 2026) labelled mainly AI-generated, with a Lean file that takes the Lean proof of GRH as an input. We found no independent check.' },
];

/* ------------------------------------------------- what each assumption buys */

export type Assumption = 'nothing' | 'zero-free' | 'grh' | 'goldbach';
export type Verdict = 'yes' | 'large' | 'most' | 'no';

export interface Consequence {
  question: string;
  answers: Record<Assumption, { verdict: Verdict; why: string }>;
}

export const CONSEQUENCES: readonly Consequence[] = [
  {
    question: 'Every odd number above 5 is a sum of three primes',
    answers: {
      nothing: { verdict: 'yes', why: 'Helfgott, 2013.' },
      'zero-free': { verdict: 'yes', why: 'Already known without it.' },
      grh: { verdict: 'yes', why: 'Deshouillers, Effinger, te Riele and Zinoviev, 1997, sixteen years before the unconditional proof.' },
      goldbach: { verdict: 'yes', why: 'Take 3 away and split the even number that is left.' },
    },
  },
  {
    question: 'Every whole number above 1 is a sum of at most three primes',
    answers: {
      nothing: { verdict: 'no', why: 'Four is the best proved.' },
      'zero-free': { verdict: 'no', why: 'Four is still the best.' },
      grh: { verdict: 'no', why: 'For even numbers this is Goldbach’s conjecture in disguise.' },
      goldbach: { verdict: 'yes', why: 'Two for even numbers, three for odd ones.' },
    },
  },
  {
    question: 'Every even number is a prime plus at most two primes multiplied together',
    answers: {
      nothing: { verdict: 'large', why: 'Chen, 1973, for large even numbers. How large is explicit: above e^(e^32.7).' },
      'zero-free': { verdict: 'large', why: 'Chen’s theorem, as without it.' },
      grh: { verdict: 'large', why: 'Two preprints of late 2026 claim every even number from 4 on; they await checking.' },
      goldbach: { verdict: 'yes', why: 'Goldbach gives a prime plus a prime.' },
    },
  },
  {
    question: 'Exceptions to Goldbach’s conjecture are rare',
    answers: {
      nothing: { verdict: 'most', why: 'At most X^0.72 of them up to a large X.' },
      'zero-free': { verdict: 'most', why: 'A preprint of October 2026 claims X^(7/12), about X^0.583.' },
      grh: { verdict: 'most', why: 'About X^0.5 since 1924. A preprint of December 2026 claims X^0.129.' },
      goldbach: { verdict: 'yes', why: 'There are none at all.' },
    },
  },
  {
    question: 'Every large even number is a sum of two primes',
    answers: {
      nothing: { verdict: 'no', why: 'Open.' },
      'zero-free': { verdict: 'no', why: 'Open.' },
      grh: { verdict: 'no', why: 'Open. GRH controls the primes one progression at a time, and that is not enough to stop the errors in two primes from conspiring.' },
      goldbach: { verdict: 'yes', why: 'That is what it says.' },
    },
  },
];

/* --------------------------------------------- how many primes are enough? */

export interface FewEntry {
  year: number;
  who: string;
  count: number;
  /** What the count covers. */
  covers: 'large' | 'all' | 'odd' | 'even';
  note: string;
}

/**
 * Numbers of primes that suffice. Sources: Ramaré, Ann. Scuola Norm. Sup. Pisa 22 (1995), 645–706;
 * Tao, Math. Comp. 83 (2014), introduction; Helfgott's lecture slides on Schnirelmann's constant.
 */
export const FEW_PRIMES: readonly FewEntry[] = [
  { year: 1930, who: 'Schnirelmann', count: 800_000, covers: 'all', note: 'The first proof that any fixed number of primes is enough. His method gives a figure below 800,000.' },
  { year: 1972, who: 'Klimov, Pil’tai and Sheptitskaya', count: 115, covers: 'all', note: 'Forty years later the figure was down to 115.' },
  { year: 1975, who: 'Klimov', count: 55, covers: 'all', note: 'Halved within three years.' },
  { year: 1977, who: 'Vaughan', count: 27, covers: 'all', note: 'Deshouillers had 26 in the same year.' },
  { year: 1983, who: 'Riesel and Vaughan', count: 19, covers: 'all', note: 'With numerical work on the distribution of primes.' },
  { year: 1995, who: 'Ramaré', count: 7, covers: 'all', note: 'Every even number needs at most six, so every number at most seven.' },
  { year: 2012, who: 'Tao', count: 5, covers: 'odd', note: 'Every odd number above 1 needs at most five.' },
  { year: 2013, who: 'Helfgott', count: 4, covers: 'all', note: 'Three for odd numbers above 5, so four for all. Goldbach’s conjecture would make it three.' },
];

/** The two-part shapes a + b: every large even number is a sum of a number with ≤ a and one with ≤ b prime factors. */
export const SHAPES: readonly { year: number; who: string; a: number; b: number }[] = [
  // Table 1 of arXiv 2306.17769, checked against Wang Yuan's survey (Math. Medley 10). Rényi's 1948 result, 1 + K with K not computed, is described in the text.
  { year: 1920, who: 'Brun', a: 9, b: 9 },
  { year: 1924, who: 'Rademacher', a: 7, b: 7 },
  { year: 1932, who: 'Estermann', a: 6, b: 6 },
  { year: 1938, who: 'Buchstab', a: 5, b: 5 },
  { year: 1940, who: 'Buchstab', a: 4, b: 4 },
  { year: 1956, who: 'A. I. Vinogradov', a: 3, b: 3 },
  { year: 1957, who: 'Wang Yuan', a: 2, b: 3 },
  { year: 1962, who: 'Pan Chengdong, and Barban', a: 1, b: 5 },
  { year: 1965, who: 'Buchstab, A. I. Vinogradov and Bombieri', a: 1, b: 3 },
  { year: 1973, who: 'Chen Jingrun', a: 1, b: 2 },
];
