/**
 * Inter-universal Teichmüller theory and the abc conjecture: the record of the dispute, and the
 * arithmetic of the Scholze–Stix “hexagon”.
 *
 * Sources (all retrieved 8 December 2026):
 *  - Wikipedia, “abc conjecture”, section “Claimed proofs” (Mochizuki’s 2012 preprints, the March
 *    2018 Kyoto visit, the 3 April 2020 acceptance announcement, publication in PRIMS in March 2021).
 *  - P. Scholze and J. Stix, “Why abc is still a conjecture” (August 2018 version), hosted on
 *    Mochizuki’s web page; Mochizuki’s “Report on discussions … March 15–20, 2018” and his comments
 *    of July and September 2018.
 *  - S. Mochizuki, “Inter-universal Teichmüller theory I–IV”, Publ. Res. Inst. Math. Sci. 57 (2021), nos. 1/2.
 *  - K. Joshi, “Construction of arithmetic Teichmüller spaces IV: proof of the abc conjecture”,
 *    arXiv 2403.10430 (March 2024), and “Final report on the Mochizuki–Scholze–Stix controversy”,
 *    arXiv 2505.10568 (submitted 29 April 2025).
 *  - Frank Calegari’s 2017 remark, quoted in Quanta Magazine, 20 September 2018 (“Titans of Mathematics
 *    Clash Over Epic Proof of ABC Conjecture”).
 *  - ZEN University, ZEN Mathematics Center, announcement of Project LANA (“Lean for ANAbelian
 *    geometry”) at a press conference on 31 March 2026, zen.ac.jp/en/zmc/topics/jwz-o8xr3v6f.
 *  - Project LANA, “Interim report on IUT theory” (last updated 16 July 2026, released 17 July 2026),
 *    §0.2 and §10. Its §10.2 gives the scale factors used below.
 */

export type Side = 'kyoto' | 'critics' | 'independent' | 'lana';

export interface IutEvent {
  date: string;
  /** Short label for the timeline. */
  title: string;
  text: string;
  side: Side;
  source: string;
}

export const IUT_EVENTS: readonly IutEvent[] = [
  {
    date: '2012-08',
    title: 'Four preprints',
    text: 'Shinichi Mochizuki of the Research Institute for Mathematical Sciences (RIMS), Kyoto, posts four papers, more than 500 pages in all, building inter-universal Teichmüller theory, and claims they prove Szpiro’s conjecture and with it the abc conjecture. They rest on years of his earlier work in anabelian geometry.',
    side: 'kyoto',
    source: 'Wikipedia, “abc conjecture”; LANA interim report §0.1',
  },
  {
    date: '2015-12',
    title: 'Oxford workshop',
    text: 'Workshops at RIMS, Beijing and Oxford try to spread understanding of the theory. Many outside experts leave unsure where the key step of the argument is.',
    side: 'independent',
    source: 'LANA interim report §0.1; Brian Conrad’s notes on the Oxford workshop (December 2015)',
  },
  {
    date: '2018-03',
    title: 'Scholze and Stix in Kyoto',
    text: 'Peter Scholze and Jakob Stix spend a week in Kyoto discussing the theory with Mochizuki and Yuichiro Hoshi. The two sides do not reach agreement.',
    side: 'critics',
    source: 'Wikipedia, “abc conjecture”; Mochizuki, Report on discussions, March 15–20, 2018',
  },
  {
    date: '2018-08',
    title: '“Why abc is still a conjecture”',
    text: 'Scholze and Stix write that the passage from Theorem 3.11 to Corollary 3.12 of the third paper has a problem “so severe that … small modifications will not rescue the proof strategy”. Mochizuki replies that they identified objects the theory keeps apart and so simplified it into something else.',
    side: 'critics',
    source: 'Scholze–Stix (2018); Mochizuki, Comments on the manuscript by Scholze–Stix (2018)',
  },
  {
    date: '2020-04-03',
    title: 'Accepted by PRIMS',
    text: 'Two mathematicians at RIMS announce that the papers will appear in Publications of the Research Institute for Mathematical Sciences, the institute’s own journal. Mochizuki is its chief editor and recused himself from the review.',
    side: 'kyoto',
    source: 'Wikipedia, “abc conjecture”',
  },
  {
    date: '2021-03',
    title: 'Published',
    text: 'The four papers are published in PRIMS volume 57, numbers 1 and 2. Publication does not settle the question: the critics regard the step to Corollary 3.12 as unrepaired in the published version.',
    side: 'kyoto',
    source: 'PRIMS 57 (2021); LANA interim report §0.1',
  },
  {
    date: '2023',
    title: 'A prize for finding a flaw',
    text: 'Nobuo Kawakami announces the IUT Challenger Prize: one million dollars for a peer-reviewed paper showing an essential defect in the theory.',
    side: 'independent',
    source: 'LANA interim report §0.1',
  },
  {
    date: '2024-03',
    title: 'Joshi’s alternative',
    text: 'Kirti Joshi (University of Arizona) posts the fourth paper of his own series on arithmetic Teichmüller spaces, titled a proof of the abc conjecture, built with perfectoid methods. In April 2025 his “Final report” argues that the Scholze–Stix objections are mistaken and that Mochizuki’s proof is also incomplete. His work has not won acceptance from either camp.',
    side: 'independent',
    source: 'arXiv 2403.10430; arXiv 2505.10568',
  },
  {
    date: '2026-02',
    title: 'The “wall” located',
    text: 'At a Project LANA bootcamp in San Diego (16–20 February) the problem is pinned to one question: whether, once the three indeterminacies are allowed for, a certain diagram commutes, or a certain isomorphism is the identity.',
    side: 'lana',
    source: 'LANA interim report §0.2',
  },
  {
    date: '2026-03-31',
    title: 'Project LANA announced',
    text: 'ZEN University’s ZEN Mathematics Center announces Project LANA, led by Fumiharu Kato with Johan Commelin, Kiran Kedlaya, Yuichiro Hoshi and Adam Topaz. Its aims are to formalise anabelian geometry in the Lean proof assistant and to verify IUT through Lean. Work had begun in earnest in September 2024, and Mochizuki’s side now answers its questions.',
    side: 'lana',
    source: 'ZEN University announcement, 31 March 2026; LANA interim report §0.2',
  },
  {
    date: '2026-07-17',
    title: 'LANA interim report',
    text: 'The report narrows the dispute to deriving Corollary 3.12 from Theorem 3.11. It agrees with Scholze and Stix that their diagram does not commute, says Mochizuki’s argument does not pass through that diagram, and says the argument instead needs a compatibility that LANA cannot yet prove. It gives no verdict; many members hold that the original papers contain no formalizable proof, without full consensus.',
    side: 'lana',
    source: 'Project LANA, Interim report on IUT theory, §10 (July 2026)',
  },
];

export const SIDE_LABELS: Record<Side, string> = {
  kyoto: 'Mochizuki and RIMS',
  critics: 'Scholze and Stix',
  independent: 'Others',
  lana: 'Project LANA',
};

/** ℓ* = (ℓ − 1)/2 for an odd prime ℓ. */
export function ellStar(ell: number): number {
  return Math.max(1, Math.floor((ell - 1) / 2));
}

/**
 * The factor by which the Θ-pilot is scaled when the copies of the real line on the two sides of the
 * Θ-link are identified: (1/ℓ*)(1² + 2² + … + ℓ*²) = (ℓ* + 1)(2ℓ* + 1)/6 (LANA interim report §10.2,
 * reading the diagram of Scholze–Stix, p. 10). The q-pilot is scaled by 1.
 */
export function thetaScaleFactor(ell: number): number {
  const s = ellStar(ell);
  return ((s + 1) * (2 * s + 1)) / 6;
}

/** The same factor by direct summation, for checking. */
export function thetaScaleFactorBySum(ell: number): number {
  const s = ellStar(ell);
  let sum = 0;
  for (let j = 1; j <= s; j++) sum += j * j;
  return sum / s;
}

export function isOddPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 3 || n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

export type Reading = 'kyoto' | 'scholze-stix' | 'lana';

export interface ProofStep {
  id: string;
  label: string;
  detail: string;
  /** How each party regards the step: only Corollary 3.12 is where the parties part ways. */
  status: Record<Reading, 'not disputed' | 'holds' | 'gap' | 'unclear'>;
}

/** The chain from the theory to abc, and who accepts which link. */
export const PROOF_CHAIN: readonly ProofStep[] = [
  {
    id: 'hodge-theaters',
    label: 'IUT I–II: Hodge theaters, the Θ-link',
    detail: 'Two copies of the arithmetic of a number field, joined by the Θ-link, which matches the theta values on one side with the parameter q on the other. Only the multiplicative “shape” crosses the link, not the ring structure.',
    status: { kyoto: 'not disputed', 'scholze-stix': 'not disputed', lana: 'not disputed' },
  },
  {
    id: 'thm-311',
    label: 'IUT III, Theorem 3.11: the multiradial algorithm',
    detail: 'A way to describe the theta values on one side in terms the other side can read, up to three kinds of indeterminacy (Ind1, Ind2, Ind3).',
    status: { kyoto: 'not disputed', 'scholze-stix': 'not disputed', lana: 'not disputed' },
  },
  {
    id: 'cor-312',
    label: 'IUT III, Corollary 3.12: the inequality',
    detail: 'An inequality between log-volumes: the degree of q is bounded by the degree of Θ plus the cost of the indeterminacies. Scholze and Stix say the deduction from Theorem 3.11 fails; Mochizuki says they simplified the theory; LANA isolates a compatibility it cannot yet prove.',
    status: { kyoto: 'holds', 'scholze-stix': 'gap', lana: 'unclear' },
  },
  {
    id: 'iut-iv',
    label: 'IUT IV: log-volume computations',
    detail: 'Estimating the indeterminacies prime by prime turns Corollary 3.12 into Szpiro’s inequality for elliptic curves.',
    status: { kyoto: 'not disputed', 'scholze-stix': 'not disputed', lana: 'not disputed' },
  },
  {
    id: 'szpiro',
    label: 'Szpiro’s inequality ⇒ abc',
    detail: 'Standard: applied to the Frey curve of a triple, a strong enough Szpiro inequality gives abc (see Szpiro and the Frey Curve).',
    status: { kyoto: 'not disputed', 'scholze-stix': 'not disputed', lana: 'not disputed' },
  },
];
