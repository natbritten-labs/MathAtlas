/**
 * The Theory of Computation colour code, the same in every lesson:
 *  - machines, states, the object under study:   teal (the module accent)
 *  - the current state, the head, the redex:      yellow
 *  - accepted, halts, proved, solved:             emerald
 *  - rejected, loops for ever, contradiction:     rose
 *  - input symbols, the tape, the word:           sky
 *  - the stack, a second machine or tape:         violet
 *  - undecided, gave up, open:                    orange
 *  - published data and records:                  amber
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
  machine: '#2dd4bf',
  machineDim: 'rgba(45, 212, 191, 0.45)',
  current: '#fde047',
  accept: '#34d399',
  reject: '#fb7185',
  symbol: '#38bdf8',
  stack: '#a78bfa',
  open: '#fb923c',
  data: '#fbbf24',
};

/** Distinct colours for classes of states, parse trees, series and so on. */
const SERIES = ['#2dd4bf', '#38bdf8', '#fbbf24', '#a78bfa', '#fb7185', '#fb923c', '#f472b6', '#a3e635', '#34d399', '#e879f9', '#93c5fd', '#fca5a5'];

/** A colour for index k, cycling through SERIES. */
export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];
