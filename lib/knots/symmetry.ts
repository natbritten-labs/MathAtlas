/**
 * Chirality and invertibility across the table. KnotInfo's symmetry column says, for each knot,
 * whether it can be deformed into its mirror image (amphicheiral) and whether it can be deformed into
 * itself with the direction reversed (invertible, "reversible" in KnotInfo):
 *   reversible            invertible, not amphicheiral
 *   fully amphicheiral    both
 *   negative amphicheiral the mirror image equals the reverse, but the knot is not invertible
 *   positive amphicheiral the mirror image equals the knot, but it is not invertible
 *   chiral                neither (KnotInfo's name for no symmetry at all)
 * Here each knot is also tested by invariants: the Jones polynomial of the mirror image is V(1/t), so
 * V(t) ≠ V(1/t) proves a knot chiral, and so does a nonzero signature. Neither test can prove a knot
 * amphicheiral.
 */
import { equals, substitutePower } from './poly';
import type { KnotRecord } from './table';

export interface ChiralityInfo {
  knot: KnotRecord;
  amphicheiral: boolean;
  invertible: boolean;
  jonesDetects: boolean;
  signatureDetects: boolean;
}

export function chirality(k: KnotRecord): ChiralityInfo {
  const amphicheiral = k.symmetry.includes('amphicheiral');
  const invertible = k.symmetry === 'reversible' || k.symmetry === 'fully amphicheiral';
  return {
    knot: k,
    amphicheiral,
    invertible,
    jonesDetects: !equals(k.jones, substitutePower(k.jones, -1)),
    signatureDetects: k.signature !== 0,
  };
}

export type ChiralityClass = 'amphicheiral' | 'jones' | 'signature-only' | 'missed';

/** Which test settles chirality: amphicheiral knots, chiral ones caught by Jones, by signature alone, or by neither. */
export function chiralityClass(c: ChiralityInfo): ChiralityClass {
  if (c.amphicheiral) return 'amphicheiral';
  if (c.jonesDetects) return 'jones';
  if (c.signatureDetects) return 'signature-only';
  return 'missed';
}
