/**
 * The ordinals below ω² set out along a path of finite length, for the room that opens Set Theory.
 *
 * Every ordinal below ω² is ω·a + b for exactly one pair of whole numbers (a, b). A gate stands for
 * each, at the place 1 − r^a + r^a·(1 − r)·(1 − r^b) on a path from 0 to 1, with r = 9/10. So each gap
 * in a row is nine tenths of the gap before it, and each row is nine tenths as long as the row before.
 * Row a ends exactly where the gate of ω·(a + 1) stands, and the rows end at 1, the place of ω².
 *
 * As in the lessons, the whole numbers begin with 0.
 */
import { pair, unpair } from './countable';
import { add, mul, nat, OMEGA, type Ordinal } from './ordinals';
import { ordinalText } from './well-orders';

/** ω·row + step */
export interface Gate { row: number; step: number }

/** Each gap, and each row, as a share of the one before */
export const RATIO = 0.9;

/** How much of the path is left at a gate: 1 at gate 0, and nothing at ω² */
export const pathLeft = ({ row, step }: Gate): number => RATIO ** row * (RATIO + (1 - RATIO) * RATIO ** step);

/** The row at a place with this much of the path left, and the share of that row still ahead: 1 at its first gate */
export function rowAt(left: number): { row: number; ahead: number } {
  // Rounding can put a great gate at the very end of the row before it
  const row = Math.max(0, Math.floor(Math.log(left) / Math.log(RATIO) + 1e-9));
  return { row, ahead: Math.min(1, Math.max(0, (left / RATIO ** row - RATIO) / (1 - RATIO))) };
}

export const ordinalOf = ({ row, step }: Gate): Ordinal => add(mul(OMEGA, nat(row)), nat(step));
export const nameOf = (gate: Gate): string => ordinalText(ordinalOf(gate));

/** The whole number paired with a gate. Every gate gets one, and every whole number is used once. */
export const numberOf = ({ row, step }: Gate): number => pair(row, step);
export function gateNumbered(n: number): Gate {
  const [row, step] = unpair(n);
  return { row, step };
}
