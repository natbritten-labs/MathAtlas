/** What the opening picture shows of a line of terms: the rules to choose from, and the heights of a stretch of dolphins. */
import { LAST_PLACE, type Leaps, lift } from './leaps';
import { exampleById } from './data';
import { WALL_EXAMPLES } from './torus';

export type RuleId = 'berstel' | 'fourth' | 'both' | 'lucas' | 'five';

export interface Rule { id: RuleId; coeffs: readonly number[]; init: readonly number[] }

const from = (id: RuleId, { coeffs, init }: { coeffs: readonly number[]; init: readonly number[] }): Rule => ({ id, coeffs, init });

export const RULES: readonly Rule[] = [
  from('berstel', exampleById('berstel')),
  // Im (1 + i)ⁿ, so u(n + 4) = −4u(n), and every fourth term is zero
  { id: 'fourth', coeffs: [2, -2], init: [0, 1] },
  // Berstel’s sequence on the even places and zero on the odd ones: six strays and a chain
  { id: 'both', coeffs: [0, 2, 0, -4, 0, 4], init: [0, 0, 0, 0, 1, 0] },
  from('lucas', exampleById('lucas')),
  from('five', WALL_EXAMPLES.find((e) => e.id === 'eight-zeros')!),
];

/** The heights at places first, first + 1, …, and NaN where there is no such place */
export function windowOf(line: Leaps, first: number, count: number, into: Float32Array = new Float32Array(count)): Float32Array {
  for (let slot = 0; slot < count; slot++) {
    const n = first + slot;
    if (n < 0 || n > LAST_PLACE) { into[slot] = NaN; continue; }
    const { sign, share } = line.at(n);
    into[slot] = lift(sign, share);
  }
  return into;
}
