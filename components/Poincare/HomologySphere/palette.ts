import { GLUE } from '../shared/canvas';
import { GENERATOR_NAMES, type DodecahedralGluing } from '@/lib/poincare/dodecahedral';

/**
 * Colours and labels shared by the homology-sphere demos. A pair of opposite faces k is GLUE[k] (the
 * module's colour for glued edge letter k), labelled with its generator: the first face of pair k is
 * the generator, the opposite face its inverse.
 */

/** n evenly spaced colours, for classes of glued edges or corners. */
export const classColour = (i: number, n: number) => `hsl(${Math.round((360 * i) / Math.max(1, n) + 12) % 360}, 85%, 63%)`;

export const pairColour = (pair: number) => GLUE[pair % GLUE.length];

/** "a" for the first face of a pair, "a⁻¹" for the opposite one. */
export function faceLabel(g: DodecahedralGluing, face: number): string {
  const name = GENERATOR_NAMES[g.pairOf[face]];
  return g.sign[face] > 0 ? name : `${name}⁻¹`;
}

/** Five colours for the five corners of a face, to show where the gluing sends each one. */
export const CORNER_COLOURS = ['#f8fafc', '#fbbf24', '#34d399', '#e879f9', '#38bdf8'];

/** Twists offered in the demos, in tenths of a turn. */
export const TWISTS = [
  { value: 1, label: '1/10 turn' },
  { value: 3, label: '3/10 turn' },
  { value: 5, label: '1/2 turn' },
] as const;

export type TwistValue = (typeof TWISTS)[number]['value'];
