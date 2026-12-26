/**
 * The colour code of the module, the same in every lesson:
 *  - text and tokens:                       sky
 *  - attention:                             amber
 *  - the residual stream, vectors:          violet
 *  - MLPs (the feed-forward layers):        emerald
 *  - the model's prediction, probability:   cyan
 *  - loss, a wrong or made-up answer:       rose
 *  - a right answer:                        lime
 *  - what the reader has picked:            yellow
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  faint: 'rgba(148, 163, 184, 0.28)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.65)',
  token: '#38bdf8',
  attention: '#fbbf24',
  stream: '#a78bfa',
  mlp: '#34d399',
  predict: '#22d3ee',
  loss: '#fb7185',
  right: '#a3e635',
  picked: '#fde047',
};

/** Distinct colours for several series on one chart. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a78bfa', '#34d399', '#fb7185', '#22d3ee', '#a3e635', '#f472b6', '#fb923c'];

/** A colour for a value in [0, 1] on a dark ground, from almost black through the given hue to near white. */
export function heat(v: number, hue = 45): string {
  const x = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  return `hsl(${hue} ${Math.round(40 + 55 * x)}% ${Math.round(9 + 62 * x)}%)`;
}
