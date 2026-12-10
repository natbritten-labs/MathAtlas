/**
 * The Knot Theory colour code, the same in every lesson:
 *  - the knot itself, and the first component of a link:  cyan (the module accent)
 *  - second and third components:                          amber, rose
 *  - right-handed (+1) crossings:                          emerald
 *  - left-handed (−1) crossings:                           rose
 *  - Seifert circles and Fox colours:                      the COLOURS cycle
 *  - published data (KnotInfo, the literature):            orange
 *  - open or unverified:                                   violet
 */
export const STRAND = ['#22d3ee', '#fbbf24', '#fb7185', '#a78bfa', '#34d399'] as const;
export const STRAND_HEX = [0x22d3ee, 0xfbbf24, 0xfb7185, 0xa78bfa, 0x34d399];

export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  knot: '#22d3ee',
  positive: '#34d399',
  negative: '#fb7185',
  data: '#fb923c',
  open: '#a78bfa',
  highlight: '#fde047',
};

/** Distinct colours for Seifert circles, Fox colourings, states and so on. */
export const COLOURS = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#c084fc', '#fb923c', '#f472b6', '#a3e635', '#2dd4bf', '#e879f9', '#93c5fd', '#fca5a5', '#fde68a'];

/** A colour for value k of a Fox n-colouring. */
export const foxColour = (k: number) => COLOURS[((k % COLOURS.length) + COLOURS.length) % COLOURS.length];
