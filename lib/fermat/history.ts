import type { Rule } from './chain';

/**
 * Dated facts about computer-checked proofs of Fermat's Last Theorem, read on 23 December 2026.
 *
 * - https://math.mit.edu/~drew/flt/ (Andrew Sutherland, MIT; page updated 14 December 2026): Anthropic's
 *   Lean 4 proof, commit of 24 September 2026, 60,475 modules and 13,499,329 lines. Every check passed.
 * - https://math.mit.edu/~drew/beal/ (updated 15 December 2026): OpenAI's Lean proof of Beal's conjecture
 *   and of Fermat's Last Theorem deduced from it, 925 modules and 176,218 lines. Every check passed.
 * - https://andrewvsutherland2.github.io/FLTspeedrun/: a contest for the shortest Lean proof. Its
 *   leaderboards change daily, so no standing is stored here.
 * - https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/ (Kevin Buzzard).
 */
export const AS_OF = '23 December 2026';

export interface ProofRecord {
  id: string;
  title: string;
  date: string;
  lines: number;
  modules: number;
  note: string;
}

export const LEAN_PROOFS: readonly ProofRecord[] = [
  { id: 'anthropic', title: 'Anthropic’s Lean proof', date: 'September 2026', lines: 13_499_329, modules: 60_475, note: 'Follows Frey, Serre, Ribet, Wiles and Taylor–Wiles.' },
  { id: 'beal', title: 'OpenAI’s Lean proof, by way of Beal', date: 'December 2026', lines: 176_218, modules: 925, note: 'Proves Beal’s conjecture, and Fermat as the case of equal exponents.' },
];

/** What each route to the theorem rests on. */
export interface TrustItem {
  id: string;
  title: string;
  detail: string;
}

export const TRUST_ITEMS: readonly TrustItem[] = [
  { id: 'referees', title: 'Human reading', detail: 'Referees and thirty years of readers found no gap in the 1995 papers and the papers they cite.' },
  { id: 'kernel', title: 'The checking programs', detail: 'Lean’s kernel, and the independent checkers that agreed with it, have no bug that matters here.' },
  { id: 'axioms', title: 'Lean’s three standard axioms', detail: 'propext, Classical.choice and Quot.sound: ordinary mathematics, written as axioms.' },
  { id: 'statement', title: 'The formal statement', detail: 'That Mathlib’s FermatLastTheorem says what we mean by the theorem. It is one line, so anyone can read it.' },
  { id: 'claude', title: 'Anthropic’s proof files', detail: 'The Lean files of September 2026.' },
  { id: 'openai', title: 'OpenAI’s proof files', detail: 'The Lean files of December 2026.' },
];

export const TRUST_RULES: readonly Rule[] = [
  { id: 'paper', from: ['referees'], to: 'route-1995' },
  { id: 'lean', from: ['kernel', 'axioms', 'statement'], to: 'lean-trusted' },
  { id: 'claude-route', from: ['lean-trusted', 'claude'], to: 'route-claude' },
  { id: 'openai-route', from: ['lean-trusted', 'openai'], to: 'route-openai' },
  { id: 'from-1995', from: ['route-1995'], to: 'theorem' },
  { id: 'from-claude', from: ['route-claude'], to: 'theorem' },
  { id: 'from-openai', from: ['route-openai'], to: 'theorem' },
];

export const ROUTES = [
  { id: 'route-1995', title: 'The 1995 papers' },
  { id: 'route-claude', title: 'Lean, September 2026' },
  { id: 'route-openai', title: 'Lean by way of Beal, December 2026' },
] as const;
