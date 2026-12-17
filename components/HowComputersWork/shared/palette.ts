/**
 * The How Computers Work colour code, the same in every lesson:
 *  - a wire or bit at 1, a lit lamp, current flowing:  yellow
 *  - a wire or bit at 0:                                slate
 *  - unknown (X), or a fault:                           orange / rose
 *  - gates, blocks and the machine itself:              purple (the module accent)
 *  - instruction fields: opcode purple, rd emerald, rs1 sky, rs2 pink, funct3 amber, funct7 orange, immediate lime
 *  - published data and records:                       amber
 * SVG and canvas demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  panelLight: '#1a1a38',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  machine: '#c084fc',
  machineDim: 'rgba(192, 132, 252, 0.45)',
  one: '#facc15',
  zero: 'rgba(148, 163, 184, 0.55)',
  unknown: '#fb923c',
  fault: '#fb7185',
  good: '#34d399',
  data: '#fbbf24',
  selected: '#38bdf8',
};

/** Colour of a logic value: 0, 1 or X (2). */
export const wireColour = (v: number) => (v === 1 ? INK.one : v === 0 ? INK.zero : INK.unknown);

export const FIELD_COLOURS = {
  opcode: '#c084fc',
  rd: '#34d399',
  rs1: '#38bdf8',
  rs2: '#f472b6',
  funct3: '#fbbf24',
  funct7: '#fb923c',
  imm: '#a3e635',
} as const;

/** Distinct colours for series, groups and so on. */
const SERIES = ['#c084fc', '#38bdf8', '#fbbf24', '#34d399', '#fb7185', '#fb923c', '#f472b6', '#a3e635', '#2dd4bf', '#e879f9', '#93c5fd', '#fca5a5'];

/** A colour for index k, cycling through SERIES. */
export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];
