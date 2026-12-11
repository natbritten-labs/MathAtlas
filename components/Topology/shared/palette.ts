/**
 * The Topology colour code, the same in every lesson:
 *  - the space or shape under study:          violet (the module accent)
 *  - a second space, or the image of a map:   amber
 *  - open sets, inside, success:              emerald
 *  - closed sets, outside, failure:           rose
 *  - boundaries, loops and paths:             sky
 *  - points the reader has picked:            yellow highlight
 *  - published data:                          orange
 * SVG and canvas demos draw on the dark background used by the module's 3D scenes.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.14)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  space: '#a78bfa',
  image: '#fbbf24',
  open: '#34d399',
  closed: '#fb7185',
  path: '#38bdf8',
  highlight: '#fde047',
  data: '#fb923c',
};

export const INK_HEX = {
  background: 0x0a0a1a,
  space: 0xa78bfa,
  image: 0xfbbf24,
  open: 0x34d399,
  closed: 0xfb7185,
  path: 0x38bdf8,
  highlight: 0xfde047,
};

/** Distinct colours for components, cover sets, generators, Sperner labels and so on. */
export const COLOURS = ['#a78bfa', '#38bdf8', '#fbbf24', '#34d399', '#fb7185', '#fb923c', '#f472b6', '#a3e635', '#2dd4bf', '#e879f9', '#93c5fd', '#fca5a5'];

/** A colour for index k, cycling through COLOURS. */
export const colourOf = (k: number) => COLOURS[((k % COLOURS.length) + COLOURS.length) % COLOURS.length];
