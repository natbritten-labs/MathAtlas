/**
 * The colour code of the module, the same in every lesson and used for nothing else:
 *  - message or data symbols:              sky
 *  - added checks:                         amber
 *  - damage, a failed check, a refusal:    rose
 *  - repaired, passed, recovered:          emerald
 *  - erased: known to be missing:          violet
 *  - wrong but accepted (fooled):          orange
 *  - what the reader has picked:           yellow
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  faint: 'rgba(148, 163, 184, 0.28)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.65)',
  data: '#38bdf8',
  check: '#fbbf24',
  hit: '#fb7185',
  fixed: '#34d399',
  erased: '#a78bfa',
  fooled: '#fb923c',
  picked: '#fde047',
};

/** Distinct colours for several codes on one chart. */
export const SERIES = ['#94a3b8', '#38bdf8', '#fbbf24', '#34d399', '#e879f9', '#fb923c', '#a3e635', '#22d3ee'];
