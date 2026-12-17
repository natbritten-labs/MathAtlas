/**
 * Small universal Turing machines, as (states, symbols) pairs.
 *
 * Standard machines (blank tape outside a finite input, a halting rule): Table 1 of T. Neary and
 * D. Woods, “The complexity of small universal Turing machines: a survey”, arXiv:1110.2230 (2011),
 * from the original papers it cites: M. Minsky, “Size and structure of universal Turing machines
 * using tag systems”, Recursive Function Theory, Proc. Symp. Pure Math. 5 (AMS, 1962);
 * Y. Rogozhin, “Small universal Turing machines”, Theoretical Computer Science 168 (1996) 215–240;
 * Y. Rogozhin, a 22-state 2-symbol machine, Romanian J. Inf. Sci. Tech. 1 (1998); C. Baiocchi,
 * “Three small universal Turing machines”, MCU 2001, LNCS 2055; M. Kudlek and Y. Rogozhin,
 * “A universal Turing machine with 3 states and 9 symbols”, DLT 2001, LNCS 2295 (2002);
 * T. Neary and D. Woods, “Four small universal Turing machines”, MCU 2007, LNCS 4664, and
 * Fundamenta Informaticae 91 (2009) 123–144.
 *
 * Weakly universal machines (a fixed infinite pattern outside the input): Neary and Woods, “Small
 * weakly universal Turing machines”, FCT 2009, LNCS 5699, simulating Rule 110; Wolfram's 2,3
 * machine, proved universal by Alex Smith (prize announced 24 October 2007; A. Smith,
 * “Universality of Wolfram's 2, 3 Turing machine”, Complex Systems 29(1), 2020), whose initial
 * tape is infinite and not periodic.
 *
 * Retrieved 2026-12-17. The survey is a 2011 snapshot; later improvements are possible.
 */

export interface SmallUtm {
  states: number;
  symbols: number;
  who: string;
  year: number;
  kind: 'standard' | 'weak';
}

export const SMALL_UTMS: readonly SmallUtm[] = [
  { states: 7, symbols: 4, who: 'Minsky', year: 1962, kind: 'standard' },
  { states: 24, symbols: 2, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 10, symbols: 3, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 7, symbols: 4, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 5, symbols: 5, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 4, symbols: 6, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 3, symbols: 10, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 2, symbols: 18, who: 'Rogozhin', year: 1996, kind: 'standard' },
  { states: 22, symbols: 2, who: 'Rogozhin', year: 1998, kind: 'standard' },
  { states: 19, symbols: 2, who: 'Baiocchi', year: 2001, kind: 'standard' },
  { states: 3, symbols: 9, who: 'Kudlek and Rogozhin', year: 2002, kind: 'standard' },
  { states: 18, symbols: 2, who: 'Neary and Woods', year: 2007, kind: 'standard' },
  { states: 15, symbols: 2, who: 'Neary and Woods', year: 2009, kind: 'standard' },
  { states: 9, symbols: 3, who: 'Neary and Woods', year: 2009, kind: 'standard' },
  { states: 6, symbols: 4, who: 'Neary and Woods', year: 2009, kind: 'standard' },
  { states: 5, symbols: 5, who: 'Neary and Woods', year: 2009, kind: 'standard' },
  { states: 6, symbols: 2, who: 'Neary and Woods', year: 2009, kind: 'weak' },
  { states: 3, symbols: 3, who: 'Neary and Woods', year: 2009, kind: 'weak' },
  { states: 2, symbols: 4, who: 'Neary and Woods', year: 2009, kind: 'weak' },
  { states: 2, symbols: 3, who: 'Wolfram’s machine, proved by Smith', year: 2007, kind: 'weak' },
];

/**
 * Pairs for which no universal machine exists (with one transition reserved for halting), from
 * the same survey: 1 state (Hermann 1968), 2 states and 2 symbols (Pavlotskaya 1973; Kudlek
 * 1996), 3 states and 2 symbols (Pavlotskaya 1978). Machines with one symbol are trivial.
 */
export const NOT_UNIVERSAL: readonly { states: number; symbols: number }[] = [
  { states: 2, symbols: 2 },
  { states: 3, symbols: 2 },
];
