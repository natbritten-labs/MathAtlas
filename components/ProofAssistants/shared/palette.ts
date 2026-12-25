/** Colours of the module's drawings. Each has one meaning throughout, and none is used without a word or a sign beside it. */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.10)',
  faint: 'rgba(148, 163, 184, 0.28)',
  slate: '#94a3b8',
  text: 'rgba(226, 232, 240, 0.94)',
  dim: 'rgba(226, 232, 240, 0.68)',
  /** What is still to be proved. */
  goal: '#fbbf24',
  /** What is known. */
  known: '#7dd3fc',
  good: '#34d399',
  bad: '#fb7185',
  type: '#c4b5fd',
  /** Assumed without proof. */
  axiom: '#fb923c',
  picked: '#fef08a',
} as const;
