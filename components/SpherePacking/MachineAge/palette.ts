/**
 * One colour vocabulary for the whole lesson.
 *
 * Upper bounds rule packings out, lower bounds construct them, and exact
 * results settle a dimension outright. Every demo on this page uses the same
 * three colours for those three things, so a colour learned in one figure
 * carries into the next.
 */

type BoundKind = 'upper' | 'lower' | 'exact';

/** SVG stroke/fill colours, chosen to read on the dark plot background. */
export const KIND_COLOR: Record<BoundKind, string> = {
  upper: '#fb923c',
  lower: '#22d3ee',
  exact: '#a78bfa',
};

/** Slightly lighter variants for text sitting on the dark plots. */
export const KIND_TEXT_COLOR: Record<BoundKind, string> = {
  upper: '#fdba74',
  lower: '#67e8f9',
  exact: '#c4b5fd',
};

export const KIND_LABEL: Record<BoundKind, string> = {
  upper: 'Upper bound',
  lower: 'Lower bound',
  exact: 'Exact result',
};

/** Tailwind classes for the badge that names a result's kind. */
export const KIND_BADGE_CLASS: Record<BoundKind, string> = {
  upper:
    'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  lower: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  exact:
    'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
};

export const GRID_COLOR = '#1e293b';
export const AXIS_COLOR = '#334155';
export const AXIS_TEXT = '#64748b';
