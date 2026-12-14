/**
 * Antihydra: a six-state Turing machine whose halting problem is a Collatz-like open question.
 *
 * Source: the bbchallenge wiki page "Antihydra" (retrieved 13 December 2026). The machine
 * 1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_---0RA was first reported on 28 June 2024 and its high-level
 * rules found soon after. Write A(a, b) for the tape 0^∞ 1^a 0 1^b E> 0^∞ (state E, head just right
 * of the last 1). From a blank tape the machine reaches A(0, 4) after 11 steps, and then
 *   A(a, 2k)     → A(a + 2, 3k + 2)
 *   A(a + 1, 2k + 1) → A(a, 3k + 3)
 *   A(0, 2k + 1) → halts (it reaches the undefined transition F0).
 * In terms of b alone, b ↦ ⌊3b/2⌋ + 2, with a counter a that gains 2 at each even b and loses 1 at
 * each odd b; the machine halts if an odd b ever arrives when the counter is 0. Equivalently (the
 * wiki's Python), h = b + 4 starts at 8 and h ↦ ⌊3h/2⌋, which has the same parities.
 *
 * Whether this ever happens is open. If the parities behaved like fair coin flips, the counter
 * would be a random walk with steps +2 and −1, drifting up by ½ per step; from counter c such a walk
 * ever reaches −1 with probability ((√5 − 1)/2)^{c+1}, since the chance r of ever falling one
 * level satisfies r = ½ + ½r³. That is a heuristic, not a proof.
 */

import { ONE, THREE, TWO, ZERO } from './core';
import { TuringRun, ANTIHYDRA_CODE } from './turing';

export interface AntihydraState {
  /** Rule steps applied so far. */
  step: number;
  /** The Collatz-like value b. */
  b: bigint;
  /** The counter a. */
  a: number;
  halted: boolean;
  /** Lowest counter value seen so far (after the start). */
  lowest: number;
  evens: number;
  odds: number;
}

export const ANTIHYDRA_START: AntihydraState = { step: 0, b: BigInt(4), a: 0, halted: false, lowest: 0, evens: 0, odds: 0 };

/** One rule step of Antihydra's high-level iteration. */
export function antihydraStep(s: AntihydraState): AntihydraState {
  if (s.halted) return s;
  const even = (s.b & ONE) === ZERO;
  if (!even && s.a === 0) return { ...s, halted: true };
  const a = even ? s.a + 2 : s.a - 1;
  const b = (THREE * s.b) / TWO + TWO; // BigInt division floors for positive b
  return { step: s.step + 1, b, a, halted: false, lowest: Math.min(s.lowest, a), evens: s.evens + (even ? 1 : 0), odds: s.odds + (even ? 0 : 1) };
}

/** Run `count` rule steps (or until halting), recording the counter after each when `trace` is given. */
export function antihydraRun(s: AntihydraState, count: number, trace?: number[]): AntihydraState {
  let t = s;
  for (let i = 0; i < count && !t.halted; i++) {
    t = antihydraStep(t);
    trace?.push(t.a);
  }
  return t;
}

/** The golden-ratio constant r = (√5 − 1)/2 ≈ 0.618 of the random-walk model. */
export const RUIN_RATIO = (Math.sqrt(5) - 1) / 2;

/** The model's probability that a +2/−1 fair walk ever falls from counter a to −1. */
export function modelHaltProbability(a: number): number {
  return a < 0 ? 1 : RUIN_RATIO ** (a + 1);
}

/** Read the configuration A(a, b) off a running Antihydra machine, or null if it is not in that form. */
function readConfiguration(run: TuringRun): { a: number; b: number } | null {
  if (run.state !== 4) return null; // state E
  const { from, cells } = run.nonBlank();
  // The head must sit just right of the last 1 (cells end at position head − 1), or on a blank tape.
  if (cells.length === 0) return null;
  if (from + cells.length !== run.position) return null;
  let zeros = 0;
  let zeroAt = -1;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === 0) {
      zeros++;
      zeroAt = i;
    }
  }
  if (zeros === 0) return { a: 0, b: cells.length }; // the separating 0 is left of the first 1
  if (zeros !== 1) return null;
  return { a: zeroAt, b: cells.length - zeroAt - 1 };
}

/** A fresh Antihydra machine on a blank tape. */
export function antihydraMachine(): TuringRun {
  return new TuringRun(ANTIHYDRA_CODE, 1024);
}

/**
 * Run the machine until it next stands in a configuration A(a, b), or until `budget` steps have
 * been used. The machine is stopped each time it is in state E reading a 0 (the end of E's sweep to
 * the right), and the tape is then checked against the pattern.
 */
export function runToConfiguration(run: TuringRun, budget: number): { config: { a: number; b: number } | null; used: number } {
  let used = 0;
  while (used < budget && !run.halted) {
    used += run.run(budget - used, { state: 4, symbol: 0 });
    if (run.halted || used >= budget) break;
    const config = readConfiguration(run);
    if (config) return { config, used };
  }
  return { config: null, used };
}
