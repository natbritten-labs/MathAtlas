import type { ChainKind } from '@/lib/set-theory/bernstein';
import { INK, SERIES } from '../shared/canvas';

/**
 * How each kind of chain is shown in this lesson. The kind decides the rule, so it also picks the
 * colour of h's arrows: chains that start in A (sky, like A) and chains that start in B (amber,
 * like B), loops (lime) and chains that run back forever (violet).
 */
export const KIND_COLOUR: Record<ChainKind, string> = {
  startsInA: INK.a,
  startsInB: INK.b,
  cycle: SERIES[2],
  twoWay: INK.order,
};

export const KIND_LABEL: Record<ChainKind, string> = {
  startsInA: 'starts in A',
  startsInB: 'starts in B',
  cycle: 'loops',
  twoWay: 'goes back forever',
};

/** The rule h follows on a chain of this kind. */
export const KIND_RULE: Record<ChainKind, string> = {
  startsInA: 'h = f',
  startsInB: 'h = g⁻¹',
  cycle: 'h = f',
  twoWay: 'h = f',
};
