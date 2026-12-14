/**
 * The Collatz Conjecture colour code, the same in every lesson:
 *  - an orbit, the object under study:          blue (the module accent)
 *  - an odd step, 3n + 1, going up:             orange
 *  - an even step, n/2, going down:             cyan
 *  - reaches 1, proved, checked:                emerald
 *  - a cycle other than 1 → 4 → 2, a failure:   rose
 *  - open or unverified:                        violet
 *  - a model, heuristic or prediction:          pink
 *  - published data (OEIS, papers):             amber
 *  - what the reader has picked:                yellow
 * SVG and canvas demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  orbit: '#60a5fa',
  odd: '#fb923c',
  even: '#22d3ee',
  holds: '#34d399',
  fails: '#fb7185',
  open: '#a78bfa',
  model: '#f472b6',
  data: '#fbbf24',
  highlight: '#fde047',
};

/** Distinct colours for several orbits, residue classes or series at once. */
const SERIES = ['#60a5fa', '#fb923c', '#34d399', '#f472b6', '#fbbf24', '#a78bfa', '#22d3ee', '#fb7185', '#a3e635', '#e879f9'];

/** A colour for index k, cycling through SERIES. */
export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];
