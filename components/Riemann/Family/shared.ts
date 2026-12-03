import type { Complex } from '@/lib/rh/complex';
import type { Character } from '@/lib/rh/l-functions';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { domainColour } from '../shared/canvas';

/** A complex number to a fixed number of decimals; a real one is written without its imaginary part. */
export function formatComplex(z: Complex, decimals = 4): string {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '∞';
  if (Math.abs(z.im) < 0.5 * 10 ** -decimals) return fixed(z.re, decimals);
  return `${fixed(z.re, decimals)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(decimals)}i`;
}

/** The colour of a value on the unit circle: its phase as a hue, the same wheel as the domain colourings. */
export function phaseColour(re: number, im: number): string {
  const [r, g, b] = domainColour(re, im, false);
  return `rgb(${r}, ${g}, ${b})`;
}

/** The name a character goes by in the demos: χ with its position in the table as a subscript (for MathText or a canvas label). */
export function characterName(chi: Character): string {
  return `χ_${chi.index}`;
}

/** A character in a few words: its order, parity, and where it comes from. */
export function describeCharacter(chi: Character): string {
  if (chi.principal) return 'the principal character: 1 at every n coprime to the modulus';
  const parts = [
    chi.real ? 'real' : 'complex',
    `of order ${chi.order}`,
    chi.odd ? 'odd (χ(−1) = −1)' : 'even (χ(−1) = 1)',
    chi.primitive ? 'primitive' : `induced by a character modulo ${chi.conductor}`,
  ];
  return parts.join(', ');
}
