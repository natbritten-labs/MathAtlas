/**
 * The Probability colour code, the same in every lesson:
 *  - simulated frequencies, what actually happened:   amber (the module accent)
 *  - exact probabilities, what theory says:           cyan
 *  - the event of interest, a success, a win:         emerald
 *  - its complement, a loss, a failure:               rose
 *  - a second series or alternative:                  violet
 *  - an approximation such as the normal curve:       pink
 *  - what the reader has picked:                      yellow
 * Charts draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  sim: '#fbbf24',
  exact: '#22d3ee',
  event: '#34d399',
  fail: '#fb7185',
  alt: '#a78bfa',
  approx: '#f472b6',
  pick: '#fde047',
};

const SERIES = ['#fbbf24', '#22d3ee', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#60a5fa', '#a3e635'];

/** A colour for index k, cycling through a fixed list. */
export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];
