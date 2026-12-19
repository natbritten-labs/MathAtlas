import { readFormula, type Fn } from './formula';

/** Hidden rules to work out from their outputs, from plain to awkward. */
export const HIDDEN_RULES: readonly { src: string; hint: string }[] = [
  { src: '2x + 1', hint: 'Feed it 0, then 1, then 2. How much does each step add?' },
  { src: '10 - 3x', hint: 'What comes out for 0, and how does the output change when the input goes up by 1?' },
  { src: 'x^2', hint: 'Compare the outputs for 3 and −3.' },
  { src: 'x^2 + x', hint: 'Feed it 1, 2, 3 and 4, and see whether each output is a product of neighbours.' },
  { src: '|x - 2|', hint: 'Walk the input past 2 and watch the output turn round.' },
  { src: '2^x', hint: 'Each step up of 1 in the input multiplies the output by the same number.' },
  { src: '12/x', hint: 'Multiply each input by its output. Then try 0.' },
];

const same = (p: number, q: number) => (Number.isFinite(p) && Number.isFinite(q) ? Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q)) : !Number.isFinite(p) && !Number.isFinite(q));

export interface GuessCheck {
  /** The fed inputs where the guess is wrong. */
  misses: number[];
  /** Whether the guess agrees on a wide spread of inputs, not only the ones fed in. */
  everywhere: boolean;
}

/** Compare a guessed rule with the hidden one. */
export function checkGuess(rule: Fn, guess: Fn, fed: readonly number[]): GuessCheck {
  const misses = fed.filter((x) => !same(rule(x), guess(x)));
  let everywhere = misses.length === 0;
  for (let x = -20; x <= 20 && everywhere; x += 0.25) everywhere = same(rule(x), guess(x));
  return { misses, everywhere };
}

export function hiddenRule(index: number): Fn {
  const r = readFormula(HIDDEN_RULES[index].src);
  return r.f ?? (() => NaN);
}
