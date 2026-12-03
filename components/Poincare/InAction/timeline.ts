/**
 * Events in the checking of Perelman's proof, for the timeline in "How the proof was checked". Dates
 * and titles are as published; only events whose dates are certain are included.
 */

export type EventKind = 'papers' | 'checking' | 'prizes' | 'follow-ups';

export interface ProofEvent {
  id: string;
  /** Year as a decimal, for placing the event on the time axis. */
  t: number;
  date: string;
  kind: EventKind;
  title: string;
  description: string;
  source: string;
}

export const KIND_LABELS: Record<EventKind, string> = {
  papers: 'Perelman’s papers',
  checking: 'Checking',
  prizes: 'Prizes',
  'follow-ups': 'Follow-ups',
};

export const KIND_COLOURS: Record<EventKind, string> = {
  papers: '#fb7185',
  checking: '#38bdf8',
  prizes: '#fbbf24',
  'follow-ups': '#a78bfa',
};

export const EVENTS: ProofEvent[] = [
  {
    id: 'p1',
    t: 2002 + 314 / 365,
    date: '11 November 2002',
    kind: 'papers',
    title: 'The entropy formula for the Ricci flow',
    description:
      'Perelman’s first paper introduces the monotone quantities F, λ and W, proves that Ricci flow never collapses locally, and analyses what the flow looks like near a singularity. It ends with a sketch of how this leads to geometrisation.',
    source: 'G. Perelman, “The entropy formula for the Ricci flow and its geometric applications”, arXiv:math/0211159.',
  },
  {
    id: 'p2',
    t: 2003 + 68 / 365,
    date: '10 March 2003',
    kind: 'papers',
    title: 'Ricci flow with surgery on three-manifolds',
    description:
      'The second paper sets up the flow with surgery: cut along thin necks, cap off, continue. It proves the surgeries do not pile up in finite time and studies the long-time behaviour, the thick hyperbolic pieces and the thin collapsed ones, which gives geometrisation.',
    source: 'G. Perelman, “Ricci flow with surgery on three-manifolds”, arXiv:math/0303109.',
  },
  {
    id: 'tour',
    t: 2003 + 105 / 365,
    date: 'April 2003',
    kind: 'papers',
    title: 'Lectures in the United States',
    description: 'Perelman gave a series of lectures on the work at several American universities.',
    source: 'News reports at the time.',
  },
  {
    id: 'p3',
    t: 2003 + 197 / 365,
    date: '17 July 2003',
    kind: 'papers',
    title: 'Finite extinction time',
    description:
      'The third paper gives a shortcut to the Poincaré conjecture: on a simply connected closed 3-manifold the flow with surgery dies out in finite time, so the long-time analysis is not needed.',
    source: 'G. Perelman, “Finite extinction time for the solutions to the Ricci flow on certain three-manifolds”, arXiv:math/0307245.',
  },
  {
    id: 'kl',
    t: 2006 + 140 / 365,
    date: '2003 to 2008',
    kind: 'checking',
    title: 'Kleiner and Lott’s notes',
    description:
      'Bruce Kleiner and John Lott began posting notes filling in the details of the first two papers on their web pages in 2003, updating them as they went. The notes went on the arXiv in May 2006 and were published in 2008.',
    source: 'B. Kleiner and J. Lott, “Notes on Perelman’s papers”, arXiv:math/0605667; Geometry & Topology 12 (2008).',
  },
  {
    id: 'cz',
    t: 2006 + 160 / 365,
    date: 'June 2006',
    kind: 'checking',
    title: 'Cao and Zhu’s paper',
    description: 'Huai-Dong Cao and Xi-Ping Zhu published a long account of the Hamilton–Perelman theory and its application to the Poincaré and geometrisation conjectures.',
    source: 'H.-D. Cao and X.-P. Zhu, Asian Journal of Mathematics 10 (2006).',
  },
  {
    id: 'mt',
    t: 2006 + 206 / 365,
    date: 'July 2006',
    kind: 'checking',
    title: 'Morgan and Tian’s book',
    description:
      'John Morgan and Gang Tian posted a book-length, line-by-line proof of the Poincaré conjecture following Perelman’s papers, including the finite extinction argument. It was published by the Clay Mathematics Institute and the AMS in 2007.',
    source: 'J. Morgan and G. Tian, “Ricci Flow and the Poincaré Conjecture”, arXiv:math/0607607; Clay Mathematics Monographs 3 (2007).',
  },
  {
    id: 'fields',
    t: 2006 + 233 / 365,
    date: '22 August 2006',
    kind: 'prizes',
    title: 'Fields Medal, declined',
    description:
      'At the International Congress of Mathematicians in Madrid, Perelman was awarded a Fields Medal “for his contributions to geometry and his revolutionary insights into the analytical and geometric structure of the Ricci flow”. He declined it.',
    source: 'International Mathematical Union, Fields Medals 2006.',
  },
  {
    id: 'science',
    t: 2006 + 355 / 365,
    date: 'December 2006',
    kind: 'prizes',
    title: 'Breakthrough of the Year',
    description: 'The journal Science named the proof of the Poincaré conjecture its Breakthrough of the Year for 2006.',
    source: 'Science 314 (22 December 2006).',
  },
  {
    id: 'clay',
    t: 2010 + 76 / 365,
    date: '18 March 2010',
    kind: 'prizes',
    title: 'Millennium Prize, declined',
    description: 'The Clay Mathematics Institute announced that the first of its Millennium Prizes, for the Poincaré conjecture, was awarded to Perelman. He declined it later in 2010.',
    source: 'Clay Mathematics Institute, press release of 18 March 2010.',
  },
  {
    id: 'cm',
    t: 2005 + 0.5,
    date: '2005',
    kind: 'follow-ups',
    title: 'Colding and Minicozzi’s extinction proof',
    description:
      'Tobias Colding and William Minicozzi gave a second proof that the flow dies out on simply connected 3-manifolds, using the width: a min–max area over sweepouts by spheres.',
    source: 'T. Colding and W. Minicozzi, Journal of the American Mathematical Society 18 (2005).',
  },
  {
    id: 'bbbmp',
    t: 2010 + 0.5,
    date: '2010',
    kind: 'follow-ups',
    title: 'Geometrisation, written out',
    description:
      'Laurent Bessières, Gérard Besson, Michel Boileau, Sylvain Maillot and Joan Porti published a complete proof of the geometrisation conjecture, with their own version of the flow with surgery and of the long-time analysis.',
    source: 'L. Bessières, G. Besson, M. Boileau, S. Maillot and J. Porti, “Geometrisation of 3-Manifolds”, EMS Tracts in Mathematics 13 (2010).',
  },
  {
    id: 'mt14',
    t: 2014 + 0.5,
    date: '2014',
    kind: 'follow-ups',
    title: 'Morgan and Tian on geometrisation',
    description: 'Morgan and Tian completed their account with a second book, filling in the long-time behaviour and the collapsed pieces needed for geometrisation.',
    source: 'J. Morgan and G. Tian, “The Geometrization Conjecture”, Clay Mathematics Monographs 5 (2014).',
  },
];

/** The parts of the proof, for the "checked by" graph. */
export const PARTS = [
  { id: 'entropy', label: 'Entropy, no local collapsing (paper 1)' },
  { id: 'surgery', label: 'Flow with surgery (paper 2)' },
  { id: 'longtime', label: 'Long-time behaviour, geometrisation (paper 2)' },
  { id: 'extinction', label: 'Finite extinction, Poincaré (paper 3)' },
] as const;

export type PartId = (typeof PARTS)[number]['id'];

/** Which parts each account sets out to cover in detail, roughly. */
export const ACCOUNTS: { event: string; label: string; parts: PartId[] }[] = [
  { event: 'kl', label: 'Kleiner–Lott', parts: ['entropy', 'surgery', 'longtime'] },
  { event: 'cz', label: 'Cao–Zhu', parts: ['entropy', 'surgery', 'longtime'] },
  { event: 'mt', label: 'Morgan–Tian 2007', parts: ['entropy', 'surgery', 'extinction'] },
  { event: 'cm', label: 'Colding–Minicozzi', parts: ['extinction'] },
  { event: 'bbbmp', label: 'Bessières et al.', parts: ['surgery', 'longtime'] },
  { event: 'mt14', label: 'Morgan–Tian 2014', parts: ['longtime'] },
];
