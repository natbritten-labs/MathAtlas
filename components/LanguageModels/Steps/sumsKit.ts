import { makeRandom } from '@/lib/quantum-mechanics/random';
import { makeQuestion, parseReply, questionText, type SumQuestion } from '@/lib/language-models/sums';
import { CHARS } from '../Training/charData';

/** One solved example before each question, in the format each model was trained on. */
export const EXAMPLE = { direct: 'Q 1 2\nA 3\n', working: 'Q 1 2 3\nW 3 6\nA 6\n' } as const;
export type Style = keyof typeof EXAMPLE;

export const STEPS = 40;

export function prompt(style: Style, q: SumQuestion): number[] {
  return CHARS.encode(EXAMPLE[style] + questionText(q));
}

/** The reply up to and including the answer line. */
export function replyText(ids: readonly number[]): string {
  const text = CHARS.decode(ids as number[]);
  const a = text.indexOf('A ');
  if (a < 0) return text;
  const end = text.indexOf('\n', a);
  return end < 0 ? text : text.slice(0, end + 1);
}

export function graded(ids: readonly number[], q: SumQuestion) {
  const text = replyText(ids);
  const r = parseReply(text);
  return { text, ...r, right: r.answer === q.answer };
}

/** Fixed questions for each number of terms, so the two models face the same ones. */
export function questionSet(seed: number, perCount: number, counts: readonly number[]): SumQuestion[] {
  const r = makeRandom(seed);
  return counts.flatMap((k) => Array.from({ length: perCount }, () => makeQuestion(r, k)));
}

/** Read "12 45 7" or "12 + 45 + 7" typed by the reader: two to seven whole numbers from 1 to 99. */
export function readQuestion(typed: string): SumQuestion | string {
  const nums = typed.split(/[^0-9]+/).filter(Boolean).map(Number);
  if (nums.length < 2) return 'Type at least two numbers.';
  if (nums.length > 7) return 'At most seven numbers: the models were trained on two to seven.';
  if (nums.some((n) => n < 1 || n > 99)) return 'Use whole numbers from 1 to 99, as the models were trained on.';
  return { terms: nums, answer: nums.reduce((s, x) => s + x, 0) };
}
