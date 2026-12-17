/**
 * First machines for the "What Is Computation?" lesson: a coin-operated turnstile and a vending
 * machine as finite automata, and binary addition carried out by looking up a fixed table of
 * eight rules, one column at a time, the way a clerk (or a circuit) could do it without knowing
 * what numbers are.
 */

import { fromTable, type Automaton } from './automata';

/**
 * The turnstile: locked until a coin goes in, locked again once someone pushes through.
 * Symbols: c = coin, p = push. State 0 is Locked, state 1 is Open.
 */
export const TURNSTILE: Automaton = fromTable(
  ['c', 'p'],
  [
    { c: 1, p: 0 },
    { c: 1, p: 0 },
  ],
  [],
  0,
  ['Lock', 'Open'],
);

/**
 * A vending machine selling a 20p snack for 5p and 10p coins. The state is the credit so far;
 * at 20p it accepts (the snack can be bought) and refuses further coins. A 10p coin at 15p
 * brings the credit to 20p and returns 5p change. Symbols: 5 = a 5p coin, t = a 10p coin,
 * v = press "vend" (only does something at 20p).
 */
export const VENDING: Automaton = fromTable(
  ['5', 't', 'v'],
  [
    { '5': 1, t: 2, v: 0 },
    { '5': 2, t: 3, v: 1 },
    { '5': 3, t: 4, v: 2 },
    { '5': 4, t: 4, v: 3 },
    { '5': 4, t: 4, v: 0 },
  ],
  [4],
  0,
  ['0p', '5p', '10p', '15p', '20p'],
);

/** One row of the addition table: digits a and b, carry in; sum digit and carry out. */
export interface AdditionRule {
  a: number;
  b: number;
  carryIn: number;
  sum: number;
  carryOut: number;
}

/** The eight rules of binary addition, in the order a, b, carry in = 000, 001, …, 111. */
export const ADDITION_TABLE: readonly AdditionRule[] = Array.from({ length: 8 }, (_, k) => {
  const a = (k >> 2) & 1;
  const b = (k >> 1) & 1;
  const carryIn = k & 1;
  const total = a + b + carryIn;
  return { a, b, carryIn, sum: total & 1, carryOut: total >> 1 };
});

/** Row index of the rule for these three bits. */
export const ruleIndex = (a: number, b: number, carryIn: number) => (a << 2) | (b << 1) | carryIn;

interface AdditionStep {
  /** Column, counted from the right (0 = units). */
  column: number;
  /** The row of ADDITION_TABLE used. */
  rule: number;
}

export interface AdditionRun {
  /** The two inputs, padded with leading zeros to the same width. */
  top: string;
  bottom: string;
  steps: AdditionStep[];
  /** The sum in binary (one digit longer than the inputs if the last carry is 1). */
  result: string;
}

/** The longest binary input the demo accepts. */
const MAX_ADDEND_BITS = 24;

/** Validate a binary numeral typed by a reader; returns an error message or null. */
export function binaryInputError(s: string): string | null {
  if (s.length === 0) return 'type a binary number';
  if (!/^[01]+$/.test(s)) return 'use only the digits 0 and 1';
  if (s.length > MAX_ADDEND_BITS) return `keep it to ${MAX_ADDEND_BITS} digits`;
  return null;
}

/** Add two binary numerals column by column, recording which rule each column used. */
export function addByTable(x: string, y: string): AdditionRun {
  const err = binaryInputError(x) ?? binaryInputError(y);
  if (err) throw new Error(err);
  const width = Math.max(x.length, y.length);
  const top = x.padStart(width, '0');
  const bottom = y.padStart(width, '0');
  const steps: AdditionStep[] = [];
  let carry = 0;
  let digits = '';
  for (let column = 0; column < width; column++) {
    const a = Number(top[width - 1 - column]);
    const b = Number(bottom[width - 1 - column]);
    const rule = ruleIndex(a, b, carry);
    steps.push({ column, rule });
    digits = String(ADDITION_TABLE[rule].sum) + digits;
    carry = ADDITION_TABLE[rule].carryOut;
  }
  return { top, bottom, steps, result: (carry ? '1' : '') + digits };
}
