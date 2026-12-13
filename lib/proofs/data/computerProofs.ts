/**
 * Milestones in computer-assisted proof, formal verification and AI theorem proving, for the
 * Proofs and Computers lesson. Each entry gives its source; facts were checked against these
 * sources on 13 December 2026. Recent entries, the AI ones above all, describe announcements and
 * say who checked what: they date quickly.
 */

export type MilestoneKind = 'computation' | 'formal' | 'sat' | 'ai';

export interface Milestone {
  /** Year, for sorting and filtering. */
  year: number;
  /** The date as printed: a year, a month or a day, whichever the sources support. */
  when: string;
  kind: MilestoneKind;
  title: string;
  who: string;
  what: string;
  /** Who or what checked the result, and how. */
  checked: string;
  source: string;
  url: string;
}

export const KIND_LABELS: Record<MilestoneKind, string> = {
  computation: 'Computer-assisted proof',
  formal: 'Formal verification',
  sat: 'SAT solving',
  ai: 'AI systems',
};

export const MILESTONES: Milestone[] = [
  {
    year: 1976,
    when: '1976 (papers 1977)',
    kind: 'computation',
    title: 'The Four Colour Theorem',
    who: 'Kenneth Appel and Wolfgang Haken, with John Koch',
    what: 'Every planar map can be coloured with four colours. The proof reduces the theorem to an unavoidable set of configurations, each shown reducible by a computer program: 1,936 of them in the 1976 announcement, cut to 1,482 in the published papers.',
    checked: 'The reducibility of each configuration was checked by programs nobody could verify by hand; readers had to trust the code and the hardware.',
    source: 'K. Appel and W. Haken, “Every planar map is four colorable”, Parts I and II, Illinois Journal of Mathematics 21 (1977).',
    url: 'https://projecteuclid.org/journals/illinois-journal-of-mathematics/volume-21/issue-3',
  },
  {
    year: 1997,
    when: '1997',
    kind: 'computation',
    title: 'A simpler Four Colour proof',
    who: 'Neil Robertson, Daniel Sanders, Paul Seymour and Robin Thomas',
    what: 'A new proof with 633 configurations and 32 discharging rules, designed so that the computer part can be rerun and checked independently.',
    checked: 'Independent programs; the computer part is still too large to check by hand.',
    source: 'N. Robertson, D. Sanders, P. Seymour and R. Thomas, “The four-colour theorem”, Journal of Combinatorial Theory, Series B 70 (1997) 2–44.',
    url: 'https://thomas.math.gatech.edu/FC/fourcolor.html',
  },
  {
    year: 1998,
    when: '1998 (paper 2005)',
    kind: 'computation',
    title: 'The Kepler conjecture',
    who: 'Thomas Hales, with Samuel Ferguson',
    what: 'No packing of equal spheres is denser than the familiar stacking of oranges. The proof combines a long argument with extensive computer calculations, including linear programs and interval arithmetic.',
    checked: 'Referees for the Annals of Mathematics worked on it for years and reported that they were 99% certain but could not check every computation.',
    source: 'T. C. Hales, “A proof of the Kepler conjecture”, Annals of Mathematics 162(3) (2005) 1065–1185.',
    url: 'https://annals.math.princeton.edu/2005/162-3/p01',
  },
  {
    year: 2005,
    when: '2005',
    kind: 'formal',
    title: 'Four Colour Theorem in Coq',
    who: 'Georges Gonthier, with Benjamin Werner',
    what: 'The whole proof, the mathematical argument and the configuration checking together, written in the Coq proof assistant.',
    checked: 'Coq’s small kernel checks every inference, so the remaining trust is in that kernel rather than in hand-written special-purpose programs.',
    source: 'G. Gonthier, “Formal proof — the four-color theorem”, Notices of the AMS 55(11) (December 2008) 1382–1393.',
    url: 'https://www.ams.org/notices/200811/tx081101382p.pdf',
  },
  {
    year: 2014,
    when: '10 August 2014 (paper 2017)',
    kind: 'formal',
    title: 'Flyspeck: Kepler formally verified',
    who: 'Thomas Hales and 21 coauthors',
    what: 'A complete formal proof of the Kepler conjecture, including the computer calculations, in the proof assistants HOL Light and Isabelle.',
    checked: 'Every step checked by the two proof assistants’ kernels; this settled what the referees could not.',
    source: 'T. Hales et al., “A formal proof of the Kepler conjecture”, Forum of Mathematics, Pi 5 (2017) e2.',
    url: 'https://doi.org/10.1017/fmp.2017.1',
  },
  {
    year: 2016,
    when: 'May 2016',
    kind: 'sat',
    title: 'Boolean Pythagorean triples',
    who: 'Marijn Heule, Oliver Kullmann and Victor Marek',
    what: 'The numbers 1 to 7824 can be coloured red and blue with no single-coloured a² + b² = c²; 1 to 7825 cannot. Settled with about two days on roughly 800 cores of the Stampede supercomputer.',
    checked: 'The solver produced a proof of impossibility, about 200 terabytes (68 GB compressed), which a separate checking program verified.',
    source: 'M. J. H. Heule, O. Kullmann and V. W. Marek, “Solving and verifying the Boolean Pythagorean triples problem via cube-and-conquer”, SAT 2016, LNCS 9710, 228–245.',
    url: 'https://doi.org/10.1007/978-3-319-40970-2_15',
  },
  {
    year: 2017,
    when: 'November 2017 (AAAI 2018)',
    kind: 'sat',
    title: 'Schur number five',
    who: 'Marijn Heule',
    what: 'S(5) = 160: the numbers 1 to 160 can be split into five sets with no x + y = z inside a set, and 1 to 161 cannot.',
    checked: 'The solver’s proof of impossibility, about two petabytes, was checked by an independent proof checker.',
    source: 'M. J. H. Heule, “Schur number five”, AAAI 2018; arXiv:1711.08076.',
    url: 'https://arxiv.org/abs/1711.08076',
  },
  {
    year: 2020,
    when: '2020 (journal 2022)',
    kind: 'sat',
    title: 'Keller’s conjecture, dimension 7',
    who: 'Joshua Brakensiek, Marijn Heule, John Mackey and David Narváez',
    what: 'Keller’s 1930 conjecture on cube tilings is true in dimension 7, the last open case: Perron had proved it up to dimension 6, and it was known to fail from dimension 8.',
    checked: 'The solver’s proof certificate was checked by an independent proof checker.',
    source: 'J. Brakensiek, M. Heule, J. Mackey and D. Narváez, “The resolution of Keller’s conjecture”, IJCAR 2020; Journal of Automated Reasoning 66 (2022) 277–300.',
    url: 'https://doi.org/10.1007/s10817-022-09623-5',
  },
  {
    year: 2022,
    when: 'July 2022 (challenge December 2020)',
    kind: 'formal',
    title: 'The Liquid Tensor Experiment',
    who: 'Johan Commelin and the Lean community, on a challenge by Peter Scholze',
    what: 'A central theorem of Clausen and Scholze’s condensed mathematics, whose proof Scholze wanted checked, formalised in Lean. The key part was done by June 2021 and the whole project completed on 14 July 2022.',
    checked: 'Lean’s kernel.',
    source: 'Lean community blog, “Completion of the Liquid Tensor Experiment”, July 2022.',
    url: 'https://leanprover-community.github.io/blog/posts/lte-final/',
  },
  {
    year: 2024,
    when: 'July 2024',
    kind: 'ai',
    title: 'AlphaProof and AlphaGeometry 2 at IMO 2024',
    who: 'Google DeepMind',
    what: 'Solved four of the six problems for 28 of 42 points, the silver-medal standard. The problems were translated into Lean by hand first, and some solutions took up to three days, against the contestants’ two sessions of four and a half hours.',
    checked: 'AlphaProof’s solutions were Lean proofs, so Lean checked them; the scoring was done by Timothy Gowers and Joseph Myers, not by the IMO. The method was published in Nature on 12 November 2025.',
    source: 'Google DeepMind blog, 25 July 2024; T. Hubert et al., Nature (2025), doi:10.1038/s41586-025-09833-y.',
    url: 'https://deepmind.google/discover/blog/ai-solves-imo-problems-at-silver-medal-level/',
  },
  {
    year: 2024,
    when: '2024',
    kind: 'formal',
    title: 'Fermat’s Last Theorem project in Lean',
    who: 'Kevin Buzzard and contributors',
    what: 'A five-year project, funded by the UK’s EPSRC, to formalise a modern proof of Fermat’s Last Theorem in Lean and its library mathlib.',
    checked: 'In progress; see the 2026 entry for a different, complete formalisation.',
    source: 'EPSRC grant EP/Y022904/1; the project’s blueprint and Buzzard’s Xena blog.',
    url: 'https://imperialcollegelondon.github.io/FLT/',
  },
  {
    year: 2025,
    when: 'July 2025',
    kind: 'ai',
    title: 'Gold-medal scores at IMO 2025',
    who: 'Google DeepMind (Gemini Deep Think); OpenAI (an experimental model)',
    what: 'Both systems solved five of the six problems for 35 of 42 points, the gold-medal standard, writing natural-language proofs within the contest’s time limits.',
    checked: 'Deep Think’s solutions were graded and certified by the IMO coordinators (announced 21 July 2025). OpenAI’s were graded by three former IMO medallists, not by the IMO (announced 19 July 2025). Neither was checked by a proof assistant.',
    source: 'Google DeepMind blog, 21 July 2025; OpenAI researchers’ announcement, 19 July 2025.',
    url: 'https://deepmind.google/discover/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad/',
  },
  {
    year: 2026,
    when: 'March 2026',
    kind: 'formal',
    title: 'Sphere packing in dimensions 8 and 24, in Lean',
    who: 'Sidharth Hariharan, Maryna Viazovska and collaborators, with Math Inc’s AI system Gauss',
    what: 'Viazovska’s proofs that the E₈ and Leech lattices give the densest packings formalised in Lean. The project began in 2024 with a detailed human-written blueprint; Gauss completed intermediate steps, and the dimension-24 case runs to over 200,000 lines.',
    checked: 'Lean’s kernel.',
    source: 'EPFL news, “Prof. Viazovska’s proofs of sphere packing formalized”, March 2026.',
    url: 'https://actu.epfl.ch/news/prof-viazovska-s-proofs-of-sphere-packing-formaliz/',
  },
  {
    year: 2026,
    when: '20 May 2026',
    kind: 'ai',
    title: 'Erdős’s unit-distance conjecture disproved',
    who: 'A general-purpose reasoning model at OpenAI',
    what: 'OpenAI announced a construction, for infinitely many n, of n points in the plane with at least n^(1+δ) unit distances for some fixed δ > 0. Erdős had conjectured in 1946 that the most possible is n^(1+o(1)).',
    checked: 'According to OpenAI, checked by a group of external mathematicians, who wrote a companion paper explaining it. Not formally verified.',
    source: 'OpenAI, “Model disproves discrete geometry conjecture”, 20 May 2026.',
    url: 'https://openai.com/index/model-disproves-discrete-geometry-conjecture/',
  },
  {
    year: 2026,
    when: '4 September 2026',
    kind: 'formal',
    title: 'Fermat’s Last Theorem formalised',
    who: 'Anthropic (an internal model)',
    what: 'Anthropic announced a complete Lean proof of Fermat’s Last Theorem, over 13.4 million lines produced in 11 days, following the Darmon–Diamond–Taylor account of the Wiles and Taylor–Wiles proof.',
    checked: 'Kevin Buzzard compiled it, ran the comparator checking tool on it, and reported that it checks out.',
    source: 'K. Buzzard, “FLT: Anthropic has beaten me to it”, Xena blog, 4 September 2026.',
    url: 'https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/',
  },
];
