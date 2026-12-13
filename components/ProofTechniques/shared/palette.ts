/**
 * The Proof Techniques colour code, the same in every lesson:
 *  - the object under study, hypotheses:       teal (the module accent)
 *  - a second object, the image of a map:      amber
 *  - true, checked, holds:                     emerald
 *  - false, fails, counterexample:             rose
 *  - steps, paths, arrows of reasoning:        sky
 *  - what the reader has picked:               yellow highlight
 *  - published data:                           orange
 * SVG and canvas demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.14)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  object: '#2dd4bf',
  second: '#fbbf24',
  holds: '#34d399',
  fails: '#fb7185',
  step: '#38bdf8',
  highlight: '#fde047',
  data: '#fb923c',
};

/** Distinct colours for classes, pigeonholes, residues, colourings and so on. */
const COLOURS = ['#2dd4bf', '#38bdf8', '#fbbf24', '#a78bfa', '#fb7185', '#fb923c', '#f472b6', '#a3e635', '#34d399', '#e879f9', '#93c5fd', '#fca5a5'];

/** A colour for index k, cycling through COLOURS. */
export const colourOf = (k: number) => COLOURS[((k % COLOURS.length) + COLOURS.length) % COLOURS.length];
