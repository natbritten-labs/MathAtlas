/**
 * The colour code of the module, the same in every lesson:
 *  - primes, and the number being studied:   amber
 *  - a second number or player:              sky
 *  - a third, or a remainder:                violet
 *  - what works, divides, closes, is proved:  emerald
 *  - what fails or is left over:             rose
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  faint: 'rgba(148, 163, 184, 0.28)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.66)',
  prime: '#fbbf24',
  other: '#38bdf8',
  third: '#a78bfa',
  good: '#34d399',
  bad: '#fb7185',
  white: '#f8fafc',
};

/** Colours for telling several primes or classes apart, chosen to stay distinct without red–green vision. */
export const PIECES = ['#fbbf24', '#38bdf8', '#a78bfa', '#34d399', '#fb7185', '#e2e8f0', '#fb923c', '#a3e635', '#f472b6', '#22d3ee'] as const;
export const piece = (i: number): string => PIECES[((i % PIECES.length) + PIECES.length) % PIECES.length];

/** A hex colour with an opacity. */
export const alpha = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
/** A colour for a share of the way round the circle. */
export const wheel = (t: number, light = 62): string => `hsl(${(((t % 1) + 1) % 1) * 300 + 20} 85% ${light}%)`;
