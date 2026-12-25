/**
 * Where the coloring of the plane stands. Every fact in the module that can go out of date is here: update an entry,
 * its `checked` date and AS_OF together.
 *
 * Wording used across the site:
 *  - proved: refereed, or otherwise accepted by the field;
 *  - lean: a Lean proof that a named outsider has re-run and whose statement they compared, not yet refereed;
 *  - claimed: a manuscript or formal proof with no such check found, or one that builds on a result marked lean;
 *  - open.
 */
export const AS_OF = '2026-12-24';
export const AS_OF_TEXT = '24 December 2026';

export type Standing = 'proved' | 'lean' | 'claimed' | 'open';

export interface StatusEntry {
  id: string;
  title: string;
  standing: Standing;
  summary: string;
  detail: string;
  source: string;
  url?: string;
  checked: string;
}

export const STATUS: readonly StatusEntry[] = [
  {
    id: 'exact',
    title: 'The exact number of colors',
    standing: 'open',
    summary: 'Open. It is 5, 6 or 7 from refereed work alone, and 6 or 7 if the 2026 Lean proof holds up.',
    detail: 'Nobody has a six-coloring of the plane, and nobody has a proof that there is none. Manuscripts that claim exactly seven have appeared, but none has been accepted.',
    source: 'Erdős Problem 508, edited 20 December 2026',
    url: 'https://www.erdosproblems.com/508',
    checked: AS_OF,
  },
  {
    id: 'seven',
    title: 'Seven colors are enough',
    standing: 'proved',
    summary: 'John Isbell colored a honeycomb of hexagons with seven colors in 1950. The first proof in print is Hugo Hadwiger’s, in 1961.',
    detail: 'The hexagons may have any diameter from 2/√7, about 0.756, up to 1. Nothing better has been found since.',
    source: 'Soifer, The Mathematical Coloring Book (2009), chapters 2 and 3',
    checked: AS_OF,
  },
  {
    id: 'five',
    title: 'Four colors are not enough',
    standing: 'proved',
    summary: 'Aubrey de Grey found a finite set of points that cannot be four-colored, and posted it in April 2018.',
    detail: 'His graph has 1,581 points. The step that needed a computer has been repeated by many people with different programs, and Geoffrey Exoo and Dan Ismailescu published a second proof.',
    source: 'de Grey, Geombinatorics 28 (2018); arXiv 1804.02385. Exoo and Ismailescu, Discrete Comput. Geom. 64 (2020)',
    url: 'https://arxiv.org/abs/1804.02385',
    checked: AS_OF,
  },
  {
    id: 'six',
    title: 'Five colors are not enough',
    standing: 'lean',
    summary: 'OpenAI released a manuscript and a Lean proof on 6 October 2026. MathVet, an independent reviewer run by Tejpal Virk, re-ran the proof and judged that it proves the full statement. It is not yet refereed.',
    detail: 'The formal statement covers every way of assigning five colors to the points of the plane, however wild. The proof does not produce a finite graph that a reader could look at. MathVet checks that a formal proof runs and says what is claimed. AI agents made its comparison, and it says that there is no second human reader yet. Carlos Toledo has also run the finished proof through a second checking program. None of this is review by a specialist.',
    source: 'OpenAI, “The Euclidean plane is not five-colorable”, family 158; MathVet’s report on family 158; Toledo, “OpenAI Math Kernel Certificates”, 10 October 2026',
    url: 'https://github.com/openai/math/blob/main/lean/docs/158.md',
    checked: AS_OF,
  },
  {
    id: 'measurable',
    title: 'Five colors at least, if each color is a measurable set',
    standing: 'proved',
    summary: 'Kenneth Falconer proved it in 1981, thirty-seven years before the same bound was known for arbitrary colorings.',
    detail: 'Since 2023 there is a second proof: one measurable color can cover less than a quarter of the plane.',
    source: 'Falconer, J. Combin. Theory A 31 (1981), 184–189; Ambrus and others, Math. Programming 207 (2024), 303–327',
    checked: AS_OF,
  },
  {
    id: 'maps',
    title: 'Six colors at least, if the coloring is a map',
    standing: 'proved',
    summary: 'For regions with ordinary borders, five colors are never enough. Douglas Woodall gave a proof in 1973 that had a gap; Stephen Townsend’s, announced in 1981, was published in full in 2005.',
    detail: 'In a preprint of February 2025, Georgy Sokolov and Vsevolod Voronov argue that regions with straight sides need seven, so for them the answer would be exactly seven.',
    source: 'Woodall, J. Combin. Theory A 14 (1973); Townsend, Geombinatorics 14 (2005); arXiv 2502.01958',
    url: 'https://arxiv.org/abs/2502.01958',
    checked: AS_OF,
  },
  {
    id: 'density',
    title: 'One color covers less than a quarter of the plane',
    standing: 'proved',
    summary: 'A measurable set with no two points one apart covers at most 24.70% of the plane. The best known example covers 22.94%.',
    detail: 'The upper limit is due to Ambrus, Csiszárik, Matolcsi, Varga and Zsámboki, and the example to Hallard Croft in 1967.',
    source: 'Math. Programming 207 (2024), 303–327; arXiv 2207.14179',
    url: 'https://arxiv.org/abs/2207.14179',
    checked: AS_OF,
  },
  {
    id: 'small-graph',
    title: 'A graph that needs five colors, with 449 points',
    standing: 'claimed',
    summary: 'Marijn Heule and Jan Przybocki posted it on 21 November 2026, beating a record of 509 that had stood since 2020.',
    detail: 'The paper is a preprint. It gives the construction and a checkable refutation. Within weeks others reported smaller ones. The smallest, Erik deNeve’s, has 440 points, posted on GitHub on 27 November and listed by MathWorld.',
    source: 'arXiv 2611.28518; Wolfram MathWorld, “deNeve Graphs”',
    url: 'https://arxiv.org/abs/2611.28518',
    checked: AS_OF,
  },
  {
    id: 'six-graph',
    title: 'An explicit graph that needs six colors',
    standing: 'claimed',
    summary: 'A paper of 8 December 2026 by Elliot Glazer and others describes one and bounds its size by the number TREE(3), which is far too large to write down.',
    detail: 'It reworks the OpenAI argument and is partly checked in Lean. If five colors are not enough then some finite graph shows it, but nobody has one that could be drawn.',
    source: 'Glazer and others, “A unit distance graph of chromatic number 6 with < TREE(3) vertices”, on GitHub',
    url: 'https://github.com/elliotglazer/hadwiger-nelson-tree3',
    checked: AS_OF,
  },
  {
    id: 'space',
    title: 'Three dimensions: between 6 and 15',
    standing: 'proved',
    summary: 'Oren Nechushtan proved in 2002 that five colors are not enough for space, and David Coulson that fifteen are.',
    detail: 'A preprint of October 2026 by Koshelev, Kupavskii and Voronov raises 6 to 7. It relies on a theorem from the OpenAI manuscript, so it can be no more certain than that. King Tat Wong claims at least eight for measurable colorings (December 2026, with a Lean proof that nobody else is known to have re-checked). Taken together the two would give eight for all colorings.',
    source: 'Discrete Math. 256 (2002), 499–507 and 83–90; arXiv 2610.18907 and 2612.19123',
    url: 'https://arxiv.org/abs/2610.18907',
    checked: AS_OF,
  },
  {
    id: 'higher',
    title: 'Four dimensions and more: wild colorings gain nothing',
    standing: 'claimed',
    summary: 'James Davies argues in a preprint of October 2026 that arbitrary and measurable colorings need equally many colors in every dimension from four up.',
    detail: 'That lifts many lower bounds at once: from 25 to 174 in dimension eight, for example. He conjectures that the plane needs exactly six.',
    source: 'arXiv 2610.12301 (8 October 2026)',
    url: 'https://arxiv.org/abs/2610.12301',
    checked: AS_OF,
  },
];

/* ------------------------------------------------------------- the race down */

export interface GraphRecord {
  /** Year with the day of the year as a fraction. */
  when: number;
  date: string;
  who: string;
  points: number;
  edges?: number;
  standing: 'proved' | 'claimed';
  note: string;
}
/**
 * Smallest known unit-distance graphs that need five colors. Dates and counts from Wolfram MathWorld's table for the
 * Hadwiger–Nelson problem, checked against the papers named where there is one.
 */
export const GRAPH_RECORDS: readonly GraphRecord[] = [
  { when: 2018.27, date: '11 April 2018', who: 'Aubrey de Grey', points: 1581, edges: 7877, standing: 'proved', note: 'The first. An earlier version of the same idea had 20,425 points.' },
  { when: 2018.28, date: 'April 2018', who: 'Dustin Mixon', points: 1577, standing: 'proved', note: 'Four points turned out to be spare.' },
  { when: 2018.29, date: '14 April 2018', who: 'Marijn Heule', points: 874, standing: 'proved', note: 'Three days after de Grey’s paper, a SAT solver had thrown away almost half of it.' },
  { when: 2018.33, date: '30 April 2018', who: 'Marijn Heule', points: 803, standing: 'proved', note: 'He had 826 two weeks earlier.' },
  { when: 2018.35, date: '6 May 2018', who: 'Marijn Heule', points: 633, standing: 'proved', note: 'New starting points, and the same trimming.' },
  { when: 2018.41, date: '30 May 2018', who: 'Marijn Heule', points: 553, standing: 'proved', note: 'By way of 610. The search trims the proof along with the graph.' },
  { when: 2019.5, date: '1 July 2019', who: 'Marijn Heule', points: 529, standing: 'proved', note: 'More than a year for the next 24 points.' },
  { when: 2019.57, date: '28 July 2019', who: 'Marijn Heule', points: 517, standing: 'proved', note: 'Jaan Parts had 525 twelve days earlier.' },
  { when: 2019.59, date: '3 August 2019', who: 'Jaan Parts', points: 510, standing: 'proved', note: 'Found by the same methods, by the person who would hold the record longest.' },
  { when: 2020.15, date: 'early 2020', who: 'Jaan Parts', points: 509, edges: 2442, standing: 'proved', note: 'This one stood for more than six years.' },
  { when: 2026.89, date: '21 November 2026', who: 'Marijn Heule and Jan Przybocki', points: 449, standing: 'claimed', note: 'A new starting shape, two seven-pointed stars. The paper is a preprint.' },
  { when: 2026.91, date: '27 November 2026', who: 'Erik deNeve', points: 440, edges: 2099, standing: 'claimed', note: 'Posted on GitHub with a computer refutation, and listed by MathWorld.' },
];

/* --------------------------------------------------------- bounds through time */

export interface BoundEvent {
  year: number;
  text: string;
  who: string;
  low: number;
  high: number;
  what: string;
  standing: 'proved' | 'lean';
}
export const BOUNDS: readonly BoundEvent[] = [
  { year: 1950, text: '1950', who: 'Edward Nelson and John Isbell', low: 4, high: 7, what: 'Nelson, who was 18, asked the question in Chicago and showed that three colors are not enough. Isbell answered with seven colors on hexagons. Neither published it.', standing: 'proved' },
  { year: 1960, text: 'October 1960', who: 'Martin Gardner', low: 4, high: 7, what: 'The question first appears in print, in Gardner’s column in Scientific American. He had it from Leo Moser.', standing: 'proved' },
  { year: 1961, text: '1961', who: 'Hugo Hadwiger, and Leo and William Moser', low: 4, high: 7, what: 'Both bounds are published. Hadwiger credits Nelson and Isbell. The Mosers print their seven-point spindle.', standing: 'proved' },
  { year: 1981, text: '1981', who: 'Kenneth Falconer', low: 4, high: 7, what: 'If every color must be a measurable set, at least five are needed. For arbitrary colorings the bound stays at four.', standing: 'proved' },
  { year: 2018, text: 'April 2018', who: 'Aubrey de Grey', low: 5, high: 7, what: 'A graph with 1,581 points that cannot be four-colored. The lower bound moves for the first time in 68 years.', standing: 'proved' },
  { year: 2026, text: 'October 2026', who: 'OpenAI', low: 6, high: 7, what: 'A Lean proof that five colors are not enough, re-checked independently by MathVet, not yet refereed. If it holds up, six or seven are left.', standing: 'lean' },
];

/* ------------------------------------------------- how much one color can cover */

export const CROFT = 0.22936;
/** Upper limits for the share of the plane covered by a measurable set without two points one apart. */
export const DENSITY_LIMITS: readonly { year: number; who: string; limit: number; note: string }[] = [
  { year: 1961, who: 'the Moser spindle', limit: 2 / 7, note: 'At most two of its seven points share a color, whichever way it falls.' },
  { year: 1984, who: 'László Székely', limit: 12 / 43, note: 'Several small point sets at once, instead of one.' },
  { year: 2010, who: 'Fernando de Oliveira Filho and Frank Vallentin', limit: 0.2684, note: 'Fourier analysis and linear programming come in.' },
  { year: 2016, who: 'Keleti, Matolcsi, de Oliveira Filho and Ruzsa', limit: 0.2588, note: 'The same method with sharper constraints.' },
  { year: 2018, who: 'Bellitto, Pêcher and Sédillot', limit: 0.25647, note: 'A large weighted graph found by computer.' },
  { year: 2022, who: 'Ambrus and Matolcsi', limit: 0.25442, note: 'Uses how triples of points correlate, and gets very close to a quarter.' },
  { year: 2023, who: 'Ambrus, Csiszárik, Matolcsi, Varga and Zsámboki', limit: 0.247, note: 'Below a quarter, as Erdős had conjectured. So four measurable colors cannot cover the plane.' },
];

/* -------------------------------------------------------------- other dimensions */

/**
 * Lower bounds by dimension. `before` was known before October 2026. `after` rests on Davies, arXiv 2610.12301
 * (Table 1), and in dimension 3 on arXiv 2610.18907 (arXiv 2612.19123 would make it 8); in dimension 2 on the OpenAI manuscript.
 */
export const DIMENSIONS: readonly { d: number; before: number; after: number; upper?: number }[] = [
  { d: 1, before: 2, after: 2, upper: 2 },
  { d: 2, before: 5, after: 6, upper: 7 },
  { d: 3, before: 6, after: 7, upper: 15 },
  { d: 4, before: 10, after: 11 },
  { d: 5, before: 10, after: 24 },
  { d: 6, before: 14, after: 52 },
  { d: 7, before: 18, after: 98 },
  { d: 8, before: 25, after: 174 },
  { d: 9, before: 30, after: 357 },
  { d: 10, before: 33, after: 729 },
];
