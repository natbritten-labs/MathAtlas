/**
 * The colour code of the Complex Analysis module, the same in every lesson. Phase portraits have
 * colours of their own (lib/complex/portrait.ts), so marks that sit on a portrait are white with a
 * dark edge; these are for drawings on the dark background.
 *  - z, the input, anything the reader drags:       orange (the module accent)
 *  - w = f(z), the output, an image:                sky
 *  - a path or contour:                             yellow
 *  - an exact formula or theorem's side:            emerald
 *  - a measured or summed value:                    amber
 *  - a singularity, a failure, a forbidden region:  rose
 *  - a second function or comparison:               violet
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  input: '#fb923c',
  output: '#38bdf8',
  path: '#fde047',
  exact: '#34d399',
  measured: '#fbbf24',
  bad: '#fb7185',
  other: '#a78bfa',
  white: '#ffffff',
};

/** Distinct colours for several paths, sheets or residues. */
export const SERIES = ['#fde047', '#38bdf8', '#34d399', '#fb7185', '#a78bfa', '#fb923c', '#22d3ee', '#f472b6'];
