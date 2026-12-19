/**
 * The Machine Learning colour code, the same in every lesson:
 *  - the model, its fitted curve or boundary:     emerald (the module accent)
 *  - class 0 / class 1 / class 2:                 sky / orange / violet
 *  - training data:                               filled dots
 *  - held-out (test) data, test error:            rose
 *  - the true function or known answer:           amber
 *  - gradients and backward-pass values:          pink
 *  - what the reader has picked:                  yellow
 * SVG and canvas demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  model: '#34d399',
  modelDim: 'rgba(52, 211, 153, 0.45)',
  test: '#fb7185',
  truth: '#fbbf24',
  gradient: '#f472b6',
  pick: '#fde047',
  train: '#38bdf8',
};

/** Class colours as hex, and as RGB for the decision-region shading. */
export const CLASS_HEX = ['#38bdf8', '#fb923c', '#a78bfa'];
export const CLASS_RGB: [number, number, number][] = [
  [56, 189, 248],
  [251, 146, 60],
  [167, 139, 250],
];

/** Distinct colours for the ten digit classes. */
export const DIGIT_HEX = ['#38bdf8', '#fb923c', '#34d399', '#f472b6', '#facc15', '#a78bfa', '#fb7185', '#2dd4bf', '#e879f9', '#93c5fd'];
