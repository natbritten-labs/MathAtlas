/**
 * Where Schanuel's conjecture stands. The facts that can go out of date are here: update an entry and AS_OF together,
 * and the Schanuel entry of lib/great-problems/data.ts with them.
 *
 * Wording used across the site:
 *  - proved: refereed, or otherwise accepted by the field;
 *  - lean: a Lean proof that a named outsider has re-run and whose statement they compared, not yet refereed;
 *  - deduced: argued in a paper from a result marked lean, and not itself stated in Lean;
 *  - open.
 */
export const AS_OF_TEXT = 'December 25, 2026';
export type Standing = 'proved' | 'lean' | 'deduced' | 'open';

const CHECKS = { source: 'Andrew Sutherland (MIT), checks of the proof, updated December 19, 2026', url: 'https://math.mit.edu/~drew/schanuel/' };
const PAPER = { source: 'OpenAI, Schanuel’s conjecture, December 2026', url: 'https://github.com/openai/math/blob/main/lean/docs/382.md' };

export interface Claim {
  id: string;
  /** What is claimed, short enough for a button. */
  title: string;
  standing: Standing;
  /** The year it was settled, or null. */
  year: number | null;
  detail: string;
  source: string;
  url?: string;
}

export const CLAIMS: readonly Claim[] = [
  { id: 'e', title: 'e is transcendental', standing: 'proved', year: 1873, detail: 'Charles Hermite proved it. It was the first number not made for the purpose that was shown to be transcendental.', source: 'Hermite, 1873' },
  { id: 'pi', title: 'π is transcendental', standing: 'proved', year: 1882, detail: 'Ferdinand von Lindemann proved it, and with it that nobody can square the circle with compass and straightedge.', source: 'Lindemann, 1882', url: 'https://doi.org/10.1007/BF01446522' },
  { id: 'lw', title: 'Lindemann–Weierstrass theorem', standing: 'proved', year: 1885, detail: 'The conjecture when every z is algebraic. Karl Weierstrass completed Lindemann’s proof.', source: 'Weierstrass, 1885' },
  { id: 'gs', title: 'Gelfond–Schneider theorem', standing: 'proved', year: 1934, detail: 'Alexander Gelfond and Theodor Schneider proved independently that a^b is transcendental when a and b are algebraic, a is not 0 or 1, and b is irrational. The case 2^(√2) had fallen to Rodion Kuzmin in 1930.', source: 'Gelfond; Schneider, 1934' },
  { id: 'baker', title: 'Baker’s theorem on logarithms', standing: 'proved', year: 1966, detail: 'If logarithms of algebraic numbers have no linear relation with whole-number coefficients, they have none with algebraic coefficients. It says nothing about products of logarithms.', source: 'Baker, 1966', url: 'https://doi.org/10.1112/S0025579300003971' },
  { id: 'six', title: 'Six exponentials theorem', standing: 'proved', year: 1968, detail: 'Published by Serge Lang in 1966 and by Kanakanahalli Ramachandra in 1968. Carl Ludwig Siegel and Atle Selberg had known cases of it earlier.', source: 'Lang, 1966; Ramachandra, 1968' },
  { id: 'ax', title: 'The version for functions', standing: 'proved', year: 1971, detail: 'James Ax proved the same count for functions in place of numbers.', source: 'Ax, Annals of Mathematics, 1971', url: 'https://doi.org/10.2307/1970774' },
  { id: 'nesterenko', title: 'π and e^π are free of each other', standing: 'proved', year: 1996, detail: 'Yuri Nesterenko proved it with modular functions, and could add Γ(1/4) to the list.', source: 'Nesterenko, 1996' },
  { id: 'schanuel', title: 'Schanuel’s conjecture', standing: 'lean', year: 2026, detail: 'OpenAI released a paper and a Lean proof on December 12, 2026. Andrew Sutherland of MIT ran it again with several independent checkers, using Claude Code to manage the runs. Every check of the statement passes. Its text is the same as in Google DeepMind’s collection of formal conjectures.', ...CHECKS },
  { id: 'epi', title: 'e and π are free of each other', standing: 'lean', year: 2026, detail: 'It follows from Schanuel’s conjecture, and it also has its own statement in Lean, which passed the same checks. So e + π and e·π would both be transcendental.', ...CHECKS },
  { id: 'ee', title: 'e^e is transcendental', standing: 'lean', year: 2026, detail: 'It has its own statement in Lean, with the same text as in Google DeepMind’s collection. A companion statement covers 2^e.', ...CHECKS },
  { id: 'four', title: 'Four exponentials conjecture', standing: 'lean', year: 2026, detail: 'Lean states it in full, for complex numbers. One consequence: if t is a real irrational number, then 2^t and 3^t are not both algebraic.', ...CHECKS },
  { id: 'logs', title: 'Independent logarithms are free', standing: 'lean', year: 2026, detail: 'If logarithms of algebraic numbers have no linear relation with whole-number coefficients, they have no polynomial relation either. Lean states it, and also for π together with the logarithms of all primes.', ...CHECKS },
  { id: 'padic', title: 'The p-adic conjecture', standing: 'lean', year: 2026, detail: 'For every prime p, on the disk where the p-adic exponential series converges. It has a paper of its own. Its Lean statement passed the same kinds of check.', source: 'Andrew Sutherland (MIT), checks of the p-adic proof, updated December 14, 2026', url: 'https://math.mit.edu/~drew/leopoldt/' },
  { id: 'five', title: 'e, π, log π, e^π, π^e are free', standing: 'deduced', year: 2026, detail: 'The paper deduces it from the conjecture in a few lines. OpenAI’s list of Lean statements does not contain it.', ...PAPER },
  { id: 'decide', title: 'Real exponentials can be decided', standing: 'deduced', year: 2026, detail: 'Angus Macintyre and Alex Wilkie proved in 1996 that this follows from Schanuel’s conjecture for real numbers. OpenAI’s own description says that its Lean statements do not include it.', ...PAPER },
  { id: 'closed', title: 'Zilber’s guess about ℂ', standing: 'open', year: null, detail: 'Schanuel’s conjecture is one half of it. The other half says that every system of equations with exponentials has a solution unless there is a clear reason against it. No proof of that half was found for this page.', source: 'Zilber, Annals of Pure and Applied Logic, 2005', url: 'https://doi.org/10.1016/j.apal.2004.07.001' },
  { id: 'periods', title: 'The period conjecture', standing: 'open', year: null, detail: 'Grothendieck’s guess, which covers all periods and not just logarithms. One of the December 2026 papers proves a weaker bound for periods in general. That theorem is not among the Lean statements.', ...PAPER },
];

/** The years worth a stop on the slider: one before the first entry, then every year when something changed. */
export const STOPS: readonly number[] = [1870, ...new Set(CLAIMS.flatMap((c) => (c.year ? [c.year] : [])))];
export const standingIn = (c: Claim, year: number): Standing => (c.year !== null && c.year <= year ? c.standing : 'open');

export interface Statement {
  id: string;
  title: string;
  proved: boolean;
  x: number;
  y: number;
  /** What follows from this alone. */
  gives: readonly string[];
}
/** Statements placed on a 360 × 440 map, each above or beside all that follows from it. */
export const MAP: readonly Statement[] = [
  { id: 'periods', title: 'Period conjecture', proved: false, x: 92, y: 32, gives: ['schanuel'] },
  { id: 'zilber', title: 'Zilber’s guess about ℂ', proved: false, x: 268, y: 32, gives: ['schanuel'] },
  { id: 'schanuel', title: 'Schanuel’s conjecture', proved: false, x: 180, y: 112, gives: ['logs', 'lw', 'epi', 'ee', 'pie', 'decide'] },
  { id: 'logs', title: 'Independent logs are free', proved: false, x: 48, y: 204, gives: ['four', 'baker'] },
  { id: 'lw', title: 'Lindemann– Weierstrass', proved: true, x: 136, y: 204, gives: ['pi'] },
  { id: 'epi', title: 'e and π are free', proved: false, x: 224, y: 204, gives: ['sum', 'pi'] },
  { id: 'pie', title: 'π and e^π are free', proved: true, x: 312, y: 204, gives: ['pi'] },
  { id: 'four', title: 'Four exponentials', proved: false, x: 48, y: 296, gives: ['six'] },
  { id: 'baker', title: 'Baker’s theorem', proved: true, x: 136, y: 296, gives: ['gs', 'pi'] },
  { id: 'sum', title: 'e + π is irrational', proved: false, x: 312, y: 296, gives: [] },
  { id: 'ee', title: 'e^e is irrational', proved: false, x: 48, y: 112, gives: [] },
  { id: 'six', title: 'Six exponentials', proved: true, x: 48, y: 388, gives: [] },
  { id: 'gs', title: 'Gelfond– Schneider', proved: true, x: 136, y: 388, gives: [] },
  { id: 'pi', title: 'π is irrational', proved: true, x: 224, y: 296, gives: [] },
  { id: 'decide', title: 'Real equations decided', proved: false, x: 312, y: 112, gives: [] },
];

/** Everything that follows from a statement, with the number of steps to it; or, going up, everything that needs it. */
export function reach(from: string, up = false): Map<string, number> {
  const seen = new Map([[from, 0]]);
  for (const at of seen.keys()) {
    const next = up ? MAP.filter((s) => s.gives.includes(at)).map((s) => s.id) : MAP.find((s) => s.id === at)!.gives;
    for (const n of next) if (!seen.has(n)) seen.set(n, seen.get(at)! + 1);
  }
  seen.delete(from);
  return seen;
}

/** What the outside check looked at, one row for each statement. */
export interface Covered {
  id: string;
  title: string;
  lean: boolean;
  /** The statement has the same text as one written by another team. */
  matched: boolean;
}
export const COVERED: readonly Covered[] = [
  { id: 'schanuel', title: 'Schanuel’s conjecture', lean: true, matched: true },
  { id: 'epi', title: 'e and π are free', lean: true, matched: true },
  { id: 'ee', title: 'e^e is transcendental', lean: true, matched: true },
  { id: 'four', title: 'Four exponentials', lean: true, matched: true },
  { id: 'logs', title: 'Independent logs are free', lean: true, matched: false },
  { id: 'padic', title: 'The p-adic conjecture', lean: true, matched: false },
  { id: 'five', title: 'e, π, log π, e^π, π^e are free', lean: false, matched: false },
  { id: 'decide', title: 'Real exponentials decided', lean: false, matched: false },
];
export type Fault = 'none' | 'program' | 'statement' | 'deduction' | 'prose';
export type Effect = 'stands' | 'backup' | 'doubt';
/** What a fault of one kind would do to a row. */
export function effect(c: Covered, fault: Fault): Effect {
  if (fault === 'program') return 'backup';
  if (fault === 'statement') return c.matched ? 'backup' : 'doubt';
  if (fault === 'deduction') return c.lean ? 'stands' : 'doubt';
  return 'stands';
}
