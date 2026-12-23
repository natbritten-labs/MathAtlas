/**
 * Where the Skolem problem stands, as of 23 December 2026.
 *
 * The board records what is decidable, what is proved, what holds only under a conjecture, what is
 * open, and what has a Lean proof that was re-checked independently and is not yet refereed. Sources are the papers themselves where they
 * were read, and otherwise the survey of Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and
 * Worrell, “A Survey of the Skolem and Positivity Problems for Linear Recurrence Sequences”
 * (26 July 2026).
 *
 * The Lean proofs. https://math.mit.edu/~drew/alpoge-anon-claude/ (updated 16 December, read 23
 * December): the 41 statements announced on the 7th all have Lean proofs, received on 12 December,
 * and Andrew Sutherland’s 448 checks all pass. The table in github.com/AndrewVSutherland/alpoge-anon-claude
 * lists SkolemProblem and SkolemPositivity each as proved whole. Luke Sernau’s shorter rewriting
 * (github.com/lsernau/abc-lean, 18 December) includes skolem_decidable, skolem_explicit and the
 * positivity theorems. Whether the formal statements say what is intended is a separate question the
 * checks do not settle.
 *
 * Schanuel. OpenAI’s Lean proofs of Schanuel’s conjecture and of its p-adic form (openai/math family
 * 382, 12 December) pass the same kind of check: https://math.mit.edu/~drew/schanuel/ and
 * https://math.mit.edu/~drew/leopoldt/ (read 23 December). PadicLogarithms.lean states that
 * rationally independent p-adic logarithms of algebraic numbers are algebraically independent, the
 * form the 2022 algorithm uses. The Skolem conjecture (exponential local–global principle) is not
 * among these results and stays open.
 *
 * The December 2026 announcement. On 7 December 2026 Levent Alpöge (Anthropic) announced results made with
 * Claude. The first public material was an archive of Lean files containing theorem statements only,
 * downloaded from https://alpo.ge/statements_only.tar.gz (SHA-256
 * 8320c39d8c43ba74d4ba5d3b2e3bb87a6340764d1c2e5d923d3f99f848636796, the same archive recorded in
 * lib/abc/status.ts and lib/diophantine/status.ts) and read on 9 December 2026. Two files concern
 * this module: SkolemProblem.lean (183 lines) and SkolemPositivity.lean (215 lines). Each ended
 * `theorem statement : Statement := sorry`, so that release proved nothing by itself. The bounds they define are measured in claim.ts. Contrast: on 20 November 2026 Alpöge
 * released a proof of the Riemann hypothesis as complete Lean code, which the Lean FRO and the
 * Mathlib Initiative jointly certified on 21 November (see the Riemann Hypothesis module,
 * lib/rh/state-of-play.ts).
 */

export const STATUS_DATE = '2026-12-23';

export const STATEMENTS_ARCHIVE = {
  url: 'https://alpo.ge/statements_only.tar.gz',
  sha256: '8320c39d8c43ba74d4ba5d3b2e3bb87a6340764d1c2e5d923d3f99f848636796',
  announced: '2026-12-07',
  read: '2026-12-09',
} as const;

/** `checked`: a Lean proof that has been re-checked independently and not yet refereed. */
export type StatusKind = 'decidable' | 'proved' | 'conditional' | 'open' | 'checked';

export interface StatusItem {
  id: string;
  title: string;
  kind: StatusKind;
  summary: string;
  detail: string;
  source: string;
  /** A lesson slug in this module with more. */
  lesson?: string;
}

export const STATUS_BOARD: readonly StatusItem[] = [
  {
    id: 'sml',
    title: 'The Skolem–Mahler–Lech theorem',
    kind: 'proved',
    summary: 'The zeros are a finite set plus finitely many arithmetic progressions (1934–1953).',
    detail:
      'Skolem proved it for rational sequences (1934), Mahler for algebraic ones (1935) and Lech in characteristic 0 (1953), all by Skolem’s p-adic method. The proof bounds how many zeros lie off the progressions but not how large they are, which is why the decision problem is a separate question.',
    source: 'Skolem, 8th Scandinavian Congress (1934); Mahler, Proc. Akad. Wet. Amsterdam 38 (1935); Lech, Arkiv för Matematik 2 (1953)',
    lesson: 'zeros-in-progressions',
  },
  {
    id: 'infinitely-many',
    title: 'Infinitely many zeros',
    kind: 'decidable',
    summary: 'Decidable: the progressions can be computed (Berstel and Mignotte, 1976).',
    detail:
      'A sequence has infinitely many zeros exactly when it is degenerate in a way that makes some subsequence vanish identically, and the ratios of roots that are roots of unity can be found exactly. Whether the finitely many other zeros exist is the hard part, and it is the Skolem problem.',
    source: 'Berstel and Mignotte, Bull. Soc. Math. France 104 (1976)',
    lesson: 'zeros-in-progressions',
  },
  {
    id: 'order-four',
    title: 'Orders up to four',
    kind: 'decidable',
    summary: 'Decidable for integer sequences of order at most 4 (1984–85), and for all algebraic ones (Bacik, 2025).',
    detail:
      'Mignotte, Shorey and Tijdeman, and independently Vereshchagin, used Baker’s theorem on linear forms in logarithms: order 3 for algebraic sequences and order 4 for real algebraic ones. Bacik (TheoretiCS, 2025) completed order 4 for all algebraic sequences. More generally, the zeros can be computed whenever at most three roots are dominant (the MSTV class).',
    source: 'Mignotte, Shorey and Tijdeman, J. reine angew. Math. 349 (1984); Vereshchagin, Mat. Zametki 38 (1985); Bacik, TheoretiCS 4 (2025), arXiv:2409.01221',
    lesson: 'orders-up-to-four',
  },
  {
    id: 'corp',
    title: 'The complexity at order four',
    kind: 'decidable',
    summary: 'In coRP for orders up to 4 (Bacik, Ouaknine and Worrell, SODA 2026).',
    detail:
      'At these orders every zero lies below a threshold exponential in the size of the input, so the question is how fast that range can be searched. Bacik, Ouaknine and Worrell put the bounded search in the randomised class coRP for every fixed order, improving the previous NP^RP bound by a full exponential.',
    source: 'Bacik, Ouaknine and Worrell, “On the complexity of the Skolem problem at low orders”, SODA 2026',
    lesson: 'orders-up-to-four',
  },
  {
    id: 'reversible',
    title: 'Reversible sequences',
    kind: 'decidable',
    summary: 'Decidable for reversible integer sequences of order at most 7 (LICS 2022).',
    detail:
      'A sequence is reversible when running it backwards also gives integers (a_k = ±1). Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell proved decidability up to order 7; Kenison (MFCS 2022) gave another proof.',
    source: 'Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell, LICS 2022; Kenison, MFCS 2022',
    lesson: 'skolem-meets-schanuel',
  },
  {
    id: 'order-five',
    title: 'Order five and beyond',
    kind: 'checked',
    summary: 'No published method covers order 5; a Lean proof of December 2026 covers every order.',
    detail:
      'The proof is Alpöge’s, with Claude, and has its own card. For the published methods the hard case is two complex-conjugate pairs of dominant roots on one circle and a smaller real root: the dominant part is a sum of two cosines that can come close to 0, and Baker’s theorem does not bound how close it comes.',
    source: 'Survey of Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell (26 July 2026), Section 5.3; Sutherland, math.mit.edu/~drew/alpoge-anon-claude (updated 16 December 2026)',
    lesson: 'the-order-five-wall',
  },
  {
    id: 'zero-counts',
    title: 'How many zeros',
    kind: 'proved',
    summary: 'At most exp((6n)^(3n)) zeros for a simple sequence of order n ≥ 3 (2002); six at order 3 (1991).',
    detail:
      'Evertse, Schlickewei and Schmidt (Annals, 2002) bound the zeros of a simple sequence by its order alone. Beukers (1991) proved that a non-degenerate rational sequence of order 3 has at most six zeros, attained by Berstel’s sequence. These proofs count the zeros and do not locate them.',
    source: 'Evertse, Schlickewei and Schmidt, Annals of Mathematics 155 (2002); Beukers, Compositio Math. 77 (1991)',
    lesson: 'counting-zeros',
  },
  {
    id: 'positivity-five',
    title: 'Positivity up to order 5',
    kind: 'decidable',
    summary: 'Positivity and ultimate positivity are decidable for order at most 5 (Ouaknine and Worrell, SODA 2014).',
    detail:
      'Is every term nonnegative? Decidable up to order 5, with an explicit threshold beyond which ultimately positive sequences stay positive.',
    source: 'Ouaknine and Worrell, SODA 2014, arXiv:1307.2779',
    lesson: 'positivity',
  },
  {
    id: 'positivity-simple',
    title: 'Positivity for simple sequences',
    kind: 'decidable',
    summary: 'Positivity decidable for simple sequences up to order 9, ultimate positivity at every order (ICALP 2014).',
    detail:
      'For simple sequences (no repeated roots) Ouaknine and Worrell decide positivity up to order 9 and ultimate positivity at every order. The second result is ineffective: it proves the sign settles without saying when, because the growth theorem it uses rests on the subspace theorem. The Lean proof of December 2026 covers positivity at every order for simple sequences and gives an explicit index; it is not yet refereed.',
    source: 'Ouaknine and Worrell, ICALP 2014, arXiv:1309.1550 and arXiv:1309.1914',
    lesson: 'positivity',
  },
  {
    id: 'positivity-six',
    title: 'Positivity at order 6',
    kind: 'open',
    summary: 'Open, and a decision procedure would compute Diophantine constants nobody can compute.',
    detail:
      'Ouaknine and Worrell (SODA 2014) showed that deciding ultimate positivity at order 6 would make the Lagrange constants of a dense set of transcendental numbers computable, and deciding positivity would do the same for their approximation types. The witnessing sequences r·sin(nθ) − n(1 − cos nθ) have roots 1, e^(iθ), e^(−iθ), each repeated. The Lean proofs of December 2026 leave exactly this shape out.',
    source: 'Ouaknine and Worrell, SODA 2014, arXiv:1307.2779; survey (26 July 2026), Section 7.4',
    lesson: 'positivity',
  },
  {
    id: 'orbit',
    title: 'The orbit problem',
    kind: 'decidable',
    summary: 'Does Aⁿx = y for some n? Decidable in polynomial time (Kannan and Lipton, 1980 and 1986).',
    detail:
      'Hitting a point is easy; hitting a hyperplane is the Skolem problem. Chonev, Ouaknine and Worrell (J. ACM, 2016) decided target subspaces of dimension 1 to 3.',
    source: 'Kannan and Lipton, STOC 1980 and J. ACM 33(4) (1986); Chonev, Ouaknine and Worrell, J. ACM 63(3) (2016)',
    lesson: 'matrix-powers-and-orbits',
  },
  {
    id: 'mortality',
    title: 'Matrix mortality',
    kind: 'proved',
    summary: 'Undecidable for finite sets of 3 × 3 integer matrices (Paterson, 1970).',
    detail:
      'Is some product of the given matrices zero? With several matrices the problem can simulate computation and is undecidable; the best results use six 3 × 3 matrices or two 15 × 15 ones (2014–15). For 2 × 2 matrices a preprint of November 2026 (Quartz, Shevchenko, De Sterck and Liu) claims undecidability with 5,799 matrices, not yet refereed. One matrix is the Skolem problem’s territory.',
    source: 'Paterson, Stud. Appl. Math. 49 (1970); Cassaigne, Halava, Harju and Nicolas, arXiv:1404.0644; Neary, STACS 2015; Quartz, Shevchenko, De Sterck and Liu, arXiv:2611.06562 (2026)',
    lesson: 'matrix-powers-and-orbits',
  },
  {
    id: 'loops',
    title: 'Linear loop termination',
    kind: 'decidable',
    summary: 'Decidable over the reals (Tiwari, 2004) and rationals (Braverman, 2006).',
    detail:
      'Does while (c·x > 0) x = Ax terminate for every start? Tiwari decided it over the reals, Braverman over the rationals and, in the homogeneous case, over the integers. Termination from one given start is a positivity question.',
    source: 'Tiwari, CAV 2004; Braverman, CAV 2006',
    lesson: 'will-this-loop-terminate',
  },
  {
    id: 'schanuel',
    title: 'Skolem meets Schanuel',
    kind: 'conditional',
    summary: 'Decidable for simple sequences if the Skolem conjecture and a p-adic Schanuel conjecture hold (MFCS 2022).',
    detail:
      'Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell give an algorithm that always gives correct answers and terminates if both conjectures hold. Its output comes with a certificate checkable without them. The p-adic Schanuel conjecture has had a Lean proof since 12 December 2026, checked and not yet refereed; the Skolem conjecture is still open. It runs online at skolem.mpi-sws.org. Assuming the Skolem conjecture alone, order 5 is decidable for simple sequences (LICS 2022), and orders 6 and 7 too (Nieuwveld’s thesis, 2025).',
    source: 'Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell, MFCS 2022, arXiv:2204.13417; Lipton et al., LICS 2022; Nieuwveld, PhD thesis, Saarland University (2025)',
    lesson: 'skolem-meets-schanuel',
  },
  {
    id: 'padic-skolem',
    title: 'The p-adic Skolem problem',
    kind: 'conditional',
    summary: 'Its p-adic zeros can be computed, assuming the p-adic Schanuel conjecture (STACS 2026).',
    detail:
      'Bacik, Ouaknine, Purser and Worrell decide whether a sequence has a p-adic zero and compute them all, assuming the p-adic Schanuel conjecture. That conjecture has had a Lean proof since 12 December 2026, checked and not yet refereed. This route does not settle the Skolem problem: it gives no way to certify that a p-adic zero is not an integer.',
    source: 'Bacik, Ouaknine, Purser and Worrell, “On the p-adic Skolem problem”, STACS 2026, arXiv:2504.14413',
    lesson: 'the-p-adic-proof',
  },
  {
    id: 'cramer',
    title: 'Every order, assuming a conjecture about primes',
    kind: 'conditional',
    summary: 'Decidable for all sequences if a strengthened Cramér conjecture holds (Luca, Ouaknine and Worrell, July 2026).',
    detail:
      'Under a strengthened form of the Cramér–Granville conjecture on prime gaps, a non-degenerate sequence of large enough height H has every zero below exp exp(10·H·log H). Unconditionally, the same paper builds a universal Skolem set of density one: a set of indices on which the zeros of every sequence can be found.',
    source: 'Luca, Ouaknine and Worrell, “Conjectural decidability of the Skolem problem”, arXiv:2607.15510 (16 July 2026)',
    lesson: 'counting-zeros',
  },
  {
    id: 'continuous',
    title: 'The continuous problem',
    kind: 'conditional',
    summary: 'Bounded time decidable assuming Schanuel’s conjecture (ICALP 2016); unbounded time open.',
    detail:
      'Does a solution of a linear differential equation vanish? Chonev, Ouaknine and Worrell decided it on bounded intervals assuming Schanuel’s conjecture, and (J. ACM, 2023) the problem for order at most 8 under the same assumption; at those orders, whether there are infinitely many zeros is decidable unconditionally. At order 9 that question would compute Lagrange constants of real algebraic numbers. The unbounded problem in general is open. Schanuel’s conjecture itself has had a Lean proof since 12 December 2026, checked and not yet refereed, so the conditional results stand if it does.',
    source: 'Chonev, Ouaknine and Worrell, ICALP 2016 (LIPIcs 55) and J. ACM 70(4) (2023)',
    lesson: 'continuous-and-other-cousins',
  },
  {
    id: 'markov',
    title: 'Markov chain reachability',
    kind: 'checked',
    summary: 'Does the probability of a state at step n ever equal a given value? Exactly as hard as Skolem.',
    detail:
      'Akshay, Antonopoulos, Ouaknine and Worrell (IPL, 2015) reduced the Skolem problem to it; the reverse reduction is elementary, since the probabilities satisfy a linear recurrence. So an algorithm for one is an algorithm for the other, and the Lean proof of December 2026 settles both if it stands.',
    source: 'Akshay, Antonopoulos, Ouaknine and Worrell, Information Processing Letters 115(2) (2015)',
    lesson: 'continuous-and-other-cousins',
  },
  {
    id: 'claim',
    title: 'Decidable at every order, with Claude',
    kind: 'checked',
    summary: 'Announced 7 December 2026 as statements; Lean proofs followed on the 12th, and every check passes.',
    detail:
      'Levent Alpöge (Anthropic), a colleague not yet named, and Claude proved that the Skolem problem is decidable at every order, with an explicit bound on the first zero, and that positivity is decidable for large classes. The first release held statements only. The Lean proofs followed on 12 December, and Andrew Sutherland (MIT) checked them independently: Lean accepts all of them. Mathematicians have not yet refereed the arguments, or confirmed that the formal statements say what they should.',
    source: 'Sutherland, math.mit.edu/~drew/alpoge-anon-claude (updated 16 December 2026); statements archive at alpo.ge, read 9 December 2026',
  },
];

export interface ClaimPart {
  name: string;
  /** What the definition says, in words. */
  says: string;
  /** How it compares with published results as of 23 December 2026. */
  standing: 'new' | 'known' | 'partly-known' | 'routine';
  note: string;
}

/** The seven conjuncts of SkolemProblem.lean’s Statement, in order. */
export const SKOLEM_PROBLEM_PARTS: readonly ClaimPart[] = [
  {
    name: 'SkolemDecidable',
    says: 'Whether an integer recurrence (coefficient list, starting-value list) has a zero is a computable predicate.',
    standing: 'new',
    note: 'Decidability at every order. Published results stop at order 4.',
  },
  {
    name: 'SkolemZeroSet',
    says: 'A computable function returns the finite list of zeros and the arithmetic progressions, so that u(k) = 0 exactly when k is listed or lies on a listed progression.',
    standing: 'new',
    note: 'An effective Skolem–Mahler–Lech theorem. Berstel and Mignotte (1976) give the progressions; the finite part is the Skolem problem itself.',
  },
  {
    name: 'skolemBound_explicit',
    says: 'If a recurrence of order N with coefficients and starting values at most M in size has a zero, it has one at index at most skolemExplicit(N, M).',
    standing: 'new',
    note: 'An explicit search bound, so a finite search decides the problem in principle.',
  },
  {
    name: 'computable_skolemExplicit',
    says: 'skolemExplicit is a computable function of N and M.',
    standing: 'routine',
    note: 'It is built from factorials, powers and a tower of 2s, so this part is easy.',
  },
  {
    name: 'positivityDecision',
    says: 'For simple recurrences (separable characteristic polynomial, nonzero constant term), whether every term is ≥ 0 is decided by a computable function.',
    standing: 'partly-known',
    note: 'Known up to order 9 (Ouaknine and Worrell, ICALP 2014); new beyond.',
  },
  {
    name: 'skolemZerosPeriodic_explicit',
    says: 'Beyond index skolemExplicit(N, M), whether u(k) = 0 depends only on k mod skolemPeriod(N) = ((2·N!)^(N!+1))!.',
    standing: 'new',
    note: 'The periodic part is the Skolem–Mahler–Lech progressions; the new content is the explicit index where the stray zeros end.',
  },
  {
    name: 'positivity_explicit',
    says: 'A simple recurrence of order k with entries at most H that is eventually ≥ 0 is ≥ 0 from index signsExplicit(k, H) on; and one that is ≥ 0 up to that index is ≥ 0 for ever.',
    standing: 'new',
    note: 'An effective threshold for ultimate positivity of simple sequences, which the published proof cannot give.',
  },
];

/** The ten conjuncts of SkolemPositivity.lean’s Statement, summarised. */
export const SKOLEM_POSITIVITY_PARTS: readonly ClaimPart[] = [
  {
    name: 'ClassFormExists, ClassFormCount',
    says: 'On each residue class mod skolemPeriod(k), u is an exponential polynomial with distinct nonzero roots, of total size at most k.',
    standing: 'routine',
    note: 'The closed form of a subsequence; standard.',
  },
  {
    name: 'SignThresholdEffective',
    says: 'A computable threshold beyond which every term has the sign of the dominant part on its class.',
    standing: 'new',
    note: 'An effective form of the growth theorem of Evertse and of van der Poorten and Schlickewei, whose published proofs use the subspace theorem and give no threshold.',
  },
  {
    name: 'PositivityStableOrOscillating, PositivityTame',
    says: 'Positivity and ultimate positivity are decidable whenever every class is “tame”: stable, oscillating, at most 5 dominant roots counted with multiplicity, exactly 7, or 6 and not “critical”.',
    standing: 'new',
    note: 'The excluded critical class, with dominant part ρᵐ((Am + C)(1 − cos) + B·sin), is the shape of Ouaknine and Worrell’s order-6 sequences r·sin(nθ) − n(1 − cos nθ), whose positivity would compute unknown Diophantine constants.',
  },
  {
    name: 'PositivitySimpleDominant, simpleListDominant',
    says: 'Decidable when every dominant root is simple; simple recurrences qualify.',
    standing: 'partly-known',
    note: 'Known for simple sequences up to order 9.',
  },
  {
    name: 'PositivityOrderFive',
    says: 'Positivity and ultimate positivity are decidable for order at most 5.',
    standing: 'known',
    note: 'Ouaknine and Worrell, SODA 2014.',
  },
  {
    name: 'positivitySimple, ultimatePositivitySimple',
    says: 'Positivity and ultimate positivity are decidable for simple recurrences of every order.',
    standing: 'partly-known',
    note: 'Ultimate positivity is known at every order (ICALP 2014); positivity only up to order 9.',
  },
];

export interface TimelineEvent {
  year: number;
  /** A date within the year, where it matters. */
  date?: string;
  who: string;
  what: string;
  kind: StatusKind;
  source: string;
}

export const TIMELINE: readonly TimelineEvent[] = [
  { year: 1934, who: 'Skolem', what: 'Zeros of rational recurrences: finitely many off the progressions, by a p-adic argument', kind: 'proved', source: 'Comptes Rendus du 8e Congrès des Mathématiciens Scandinaves, Stockholm (1934), pp. 163–188' },
  { year: 1935, who: 'Mahler', what: 'The same for algebraic recurrences', kind: 'proved', source: 'Proc. Akad. Wet. Amsterdam 38 (1935)' },
  { year: 1937, who: 'Skolem', what: 'Conjectures that a zero-free exponential equation is zero-free modulo some m', kind: 'conditional', source: 'Avh. Norske Vid. Akad. Oslo (1937)' },
  { year: 1953, who: 'Lech', what: 'The theorem in characteristic 0, and the failure in characteristic p', kind: 'proved', source: 'Arkiv för Matematik 2 (1953)' },
  { year: 1970, who: 'Paterson', what: 'Matrix mortality is undecidable for 3 × 3 integer matrices', kind: 'proved', source: 'Stud. Appl. Math. 49 (1970)' },
  { year: 1976, who: 'Berstel, Mignotte', what: 'Infinitely many zeros is decidable', kind: 'decidable', source: 'Bull. Soc. Math. France 104 (1976)' },
  { year: 1980, who: 'Kannan, Lipton', what: 'The orbit problem is decidable (polynomial time, 1986)', kind: 'decidable', source: 'STOC 1980; J. ACM 33(4) (1986)' },
  { year: 1984, who: 'Mignotte, Shorey, Tijdeman', what: 'Orders 3 and 4 decidable, by Baker’s theorem (Vereshchagin independently, 1985)', kind: 'decidable', source: 'J. reine angew. Math. 349 (1984); Mat. Zametki 38 (1985)' },
  { year: 1991, who: 'Beukers', what: 'At most six zeros at order 3; Berstel’s sequence has six', kind: 'proved', source: 'Compositio Math. 77 (1991)' },
  { year: 2002, who: 'Evertse, Schlickewei, Schmidt', what: 'The number of zeros is bounded by the order alone', kind: 'proved', source: 'Annals of Mathematics 155 (2002)' },
  { year: 2004, who: 'Tiwari', what: 'Termination of linear loops over the reals is decidable', kind: 'decidable', source: 'CAV 2004' },
  { year: 2007, who: 'Tao', what: '“It is faintly outrageous that this problem is still open”', kind: 'open', source: 'What’s new (blog), 25 May 2007' },
  { year: 2014, who: 'Ouaknine, Worrell', what: 'Positivity up to order 5; order 6 tied to Diophantine approximation', kind: 'decidable', source: 'SODA 2014, arXiv:1307.2779; ICALP 2014' },
  { year: 2015, who: 'Akshay, Antonopoulos, Ouaknine, Worrell', what: 'Skolem reduces to Markov chain reachability', kind: 'open', source: 'Information Processing Letters 115(2) (2015)' },
  { year: 2016, who: 'Chonev, Ouaknine, Worrell', what: 'The continuous problem in bounded time, assuming Schanuel’s conjecture', kind: 'conditional', source: 'ICALP 2016, LIPIcs 55' },
  { year: 2022, who: 'Bilu, Luca, Nieuwveld, Ouaknine, Purser, Worrell', what: 'Skolem meets Schanuel: simple sequences, assuming two conjectures, with certificates', kind: 'conditional', source: 'MFCS 2022, arXiv:2204.13417' },
  { year: 2022, who: 'Lipton, Luca, Nieuwveld, Ouaknine, Purser, Worrell', what: 'Reversible sequences up to order 7', kind: 'decidable', source: 'LICS 2022' },
  { year: 2025, who: 'Bacik', what: 'Order 4 for all algebraic sequences', kind: 'decidable', source: 'TheoretiCS 4 (2025), arXiv:2409.01221' },
  { year: 2026, who: 'Bacik, Ouaknine, Worrell', what: 'Order at most 4 is in coRP', kind: 'decidable', source: 'SODA 2026' },
  { year: 2026, who: 'Bacik, Ouaknine, Purser, Worrell', what: 'The p-adic Skolem problem, assuming the p-adic Schanuel conjecture', kind: 'conditional', source: 'STACS 2026, arXiv:2504.14413' },
  { year: 2026, date: '16 July 2026', who: 'Luca, Ouaknine, Worrell', what: 'Every order, assuming a strengthened Cramér conjecture; a universal Skolem set of density one', kind: 'conditional', source: 'arXiv:2607.15510' },
  { year: 2026, date: '7 December 2026', who: 'Alpöge, with Claude', what: 'Announced: decidable at every order. Lean proofs followed on 12 December and passed independent checks; not yet refereed', kind: 'checked', source: 'Sutherland, math.mit.edu/~drew/alpoge-anon-claude (updated 16 December 2026)' },
];
