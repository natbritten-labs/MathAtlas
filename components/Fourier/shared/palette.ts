/**
 * The Fourier colour code, the same in every lesson:
 *  - the signal under study (time or space):        violet (the module accent)
 *  - an approximation, reconstruction or second signal: amber
 *  - spectra and anything in frequency space:        sky
 *  - error, residual, aliases and failure:           rose
 *  - a closed form, a check that passes, success:    emerald
 *  - what the reader has drawn or picked:            yellow highlight
 *  - published data:                                 orange
 * SVG and canvas demos draw on the dark background used by the module's 3D scenes.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.45)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  signal: '#a78bfa',
  approx: '#fbbf24',
  spectrum: '#38bdf8',
  error: '#fb7185',
  exact: '#34d399',
  highlight: '#fde047',
  data: '#fb923c',
};

export const INK_HEX = {
  background: 0x0a0a1a,
  signal: 0xa78bfa,
  approx: 0xfbbf24,
  spectrum: 0x38bdf8,
  error: 0xfb7185,
  exact: 0x34d399,
  highlight: 0xfde047,
};

/** Distinct colours for harmonics, components, subcarriers and so on. */
const COLOURS = ['#a78bfa', '#38bdf8', '#fbbf24', '#34d399', '#fb7185', '#fb923c', '#f472b6', '#a3e635', '#2dd4bf', '#e879f9', '#93c5fd', '#fca5a5'];

/** A colour for index k, cycling through COLOURS. */
export const colourOf = (k: number) => COLOURS[((k % COLOURS.length) + COLOURS.length) % COLOURS.length];
