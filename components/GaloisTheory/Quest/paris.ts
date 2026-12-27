/** The papers of Galois from 1829 to 1832: where each one was, and when. Dates follow Peter Neumann's edition of 2011. */
export const on = (y: number, m: number, d: number): number => {
  const start = Date.UTC(y, 0, 1);
  return y + (Date.UTC(y, m - 1, d) - start) / (Date.UTC(y + 1, 0, 1) - start);
};
export const LAST_NIGHT = on(1832, 5, 29);
/** Whole days from the date on the main memoir, 16 January 1831, to the last night. */
export const HEAD_START = Math.round((Date.UTC(1832, 4, 29) - Date.UTC(1831, 0, 16)) / 864e5);
export const RANGE: [number, number] = [1829, 1833.1];

export type Holder = 'self' | 'academy' | 'lost' | 'print' | 'friend' | 'school' | 'prison';
export interface Lane { name: string; spans: { from: number; to: number; who: Holder; text: string }[]; dots?: number[] }
export const LANES: Lane[] = [
  { name: 'First two papers', spans: [{ from: on(1829, 5, 25), to: on(1830, 1, 18), who: 'academy', text: 'with Cauchy' }, { from: on(1830, 1, 18), to: RANGE[1], who: 'lost', text: 'lost today' }] },
  { name: 'Prize paper', spans: [{ from: on(1830, 2, 25), to: on(1830, 5, 16), who: 'academy', text: '' }, { from: on(1830, 5, 16), to: RANGE[1], who: 'lost', text: 'lost in the Academy' }] },
  { name: 'Short articles, in print', spans: [], dots: [on(1829, 4, 1), on(1830, 4, 1), on(1830, 6, 1), on(1830, 6, 20), on(1830, 12, 1)] },
  { name: 'The main memoir', spans: [{ from: on(1831, 1, 17), to: on(1831, 7, 4), who: 'academy', text: 'Poisson' }, { from: on(1831, 7, 4), to: LAST_NIGHT, who: 'self', text: 'Galois' }, { from: LAST_NIGHT, to: RANGE[1], who: 'friend', text: 'Chevalier' }] },
  { name: 'The last letter', spans: [{ from: LAST_NIGHT, to: RANGE[1], who: 'friend', text: 'Chevalier' }] },
  { name: 'Galois', spans: [{ from: RANGE[0], to: on(1829, 7, 25), who: 'school', text: 'school' }, { from: on(1829, 11, 15), to: on(1831, 1, 4), who: 'school', text: 'college' }, { from: on(1831, 5, 10), to: on(1831, 6, 15), who: 'prison', text: '' }, { from: on(1831, 7, 14), to: on(1832, 3, 16), who: 'prison', text: 'prison' }] },
];

export interface ParisMoment { at: number; when: string; name: string; what: string; more: string; tale?: string; lane: number }
export const PARIS: ParisMoment[] = [
  { at: on(1829, 5, 25), lane: 0, when: '25 May and 1 June 1829', name: 'two papers', what: 'Évariste Galois, 17 years old and still at school, sends two papers on equations to the Academy in Paris. Cauchy is one of the two referees.', more: 'His first printed article, on continued fractions, had come out in April.' },
  { at: on(1829, 7, 2), lane: 5, when: 'July 1829', name: 'two blows', what: 'On 2 July his father dies by his own hand. Within weeks Galois fails the entrance examination of the École Polytechnique for the second time.', more: 'In November he enters the École Préparatoire, a college for teachers.' },
  { at: on(1830, 1, 18), lane: 0, when: 'January 1830', name: 'no report', what: 'No report on the two papers is ever given, and they are lost today.', more: 'The historian René Taton found evidence that Galois himself took them back, to work them into a paper for a prize.', tale: 'Cauchy is often said to have lost or ignored them. A letter of his from January 1830 says that he meant to present them.' },
  { at: on(1830, 2, 25), lane: 1, when: 'February 1830', name: 'the prize', what: 'Galois enters his work on equations for the Grand Prize of the Academy. Its secretary, Fourier, dies in May, and the paper is never found.', more: 'The prize goes to Jacobi, and to Abel, who had died the year before.' },
  { at: on(1830, 6, 1), lane: 2, when: 'June 1830', name: 'finite fields', what: 'A journal prints his article on the theory of numbers. In it are the finite fields that are now named after him.', more: 'It is one of three pieces by him in that journal between April and June. He is 18.' },
  { at: on(1831, 1, 17), lane: 3, when: '17 January 1831', name: 'the memoir', what: 'The main memoir reaches the Academy. It attaches a group to every equation, and says that an equation is solvable with roots exactly when its group can be taken down in steps of prime size.', more: 'Two weeks earlier he had been expelled from his college for a letter to a newspaper about its director.' },
  { at: on(1831, 7, 4), lane: 3, when: '4 July 1831', name: 'the report', what: 'Poisson reports that the argument is neither clear enough nor developed enough to be judged.', more: 'He suggests waiting until the author has published the whole of his theory.' },
  { at: on(1831, 7, 14), lane: 5, when: '14 July 1831', name: 'prison', what: 'Galois is arrested at a republican march, armed and in a banned uniform. In October he is sentenced to six months.', more: 'He had been in court in June too, for a toast that sounded like a threat to the king, and was acquitted.' },
  { at: LAST_NIGHT, lane: 4, when: '29 May 1832', name: 'the last night', what: 'On the night before a duel Galois corrects the memoir and writes a long letter to his friend Auguste Chevalier. It sums up his results and adds new ones.', more: 'Beside one proof he writes that something needs completing, and that he has no time.', tale: `He is said to have written down the whole theory in that one night. The memoir had been finished ${HEAD_START} days earlier.` },
  { at: on(1832, 5, 30), lane: 5, when: '30 and 31 May 1832', name: 'the duel', what: 'He is shot in the early morning and dies in hospital a day later, aged 20.', more: 'His friend and his brother copy the papers. The letter is printed in September, and the memoir by Liouville in 1846.', tale: 'A plot by the police, a love affair, a quarrel between friends: all have been told. Who shot him, and why, is not known.' },
];
