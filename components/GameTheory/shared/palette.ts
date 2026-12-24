/**
 * The colour code of the module, the same in every lesson:
 *  - you, or the player choosing a row:        sky
 *  - the other player, choosing a column:      orange
 *  - a third player or strategy:               violet
 *  - an equilibrium, or what the solver says:  yellow
 *  - cooperation, a gain, a fair deal:         emerald
 *  - defection, a loss, a failure:             rose
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  faint: 'rgba(148, 163, 184, 0.28)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.65)',
  you: '#38bdf8',
  other: '#fb923c',
  third: '#a78bfa',
  solved: '#fde047',
  good: '#34d399',
  bad: '#fb7185',
};

/** Three players or strategies side by side. */
export const TRIO = [INK.you, INK.other, INK.third] as const;
