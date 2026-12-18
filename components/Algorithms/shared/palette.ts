/**
 * The Algorithms colour code, the same in every lesson:
 *  - items, bars, nodes at rest:                     indigo (the module accent)
 *  - being compared or examined now:                 yellow
 *  - being moved, swapped or written:                orange
 *  - finished, in final place, in the answer:        emerald
 *  - pivot, chosen, special:                         violet
 *  - waiting on the frontier:                        sky
 *  - wrong, failed, rejected:                        rose
 *  - the theory's prediction:                        slate, dashed
 *  - real data:                                      amber
 * SVG and canvas demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  panelLight: '#1c1c3a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  faint: 'rgba(226, 232, 240, 0.35)',
  item: '#818cf8',
  itemDim: 'rgba(129, 140, 248, 0.45)',
  current: '#fde047',
  moving: '#fb923c',
  done: '#34d399',
  special: '#c084fc',
  frontier: '#38bdf8',
  wrong: '#fb7185',
  theory: '#94a3b8',
  data: '#fbbf24',
  wall: '#334155',
};

/** Colours for several series in one chart (algorithms raced against each other). */
const SERIES = ['#818cf8', '#fbbf24', '#34d399', '#fb7185', '#38bdf8', '#c084fc', '#fb923c', '#a3e635'];

export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];
