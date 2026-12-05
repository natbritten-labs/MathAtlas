/**
 * Colours for the Bubbles and Panics demos that the shared economics palette
 * leaves open. Each pair is chosen to stay distinct for most colour-vision
 * types: cyan against pink for the two states in a cascade, teal against
 * rose for fundamentalists against chartists.
 */

/** The two possible states of the world, and the signals and choices that point to them. */
export const STATE = { A: '#22d3ee', B: '#f472b6' } as const;

/** Traders who bet on fundamentals, and traders who chase trends. */
export const FUNDAMENTALIST = '#2dd4bf';
export const CHARTIST = '#fb7185';

/** Levels of reasoning in the beauty contest, from level 0 (grey) to level 6 (gold). */
export const LEVEL = ['#94a3b8', '#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb7185', '#fbbf24'] as const;

/** A bank’s cash, its long-term project, and the people at its door. */
export const CASH = '#fbbf24';
export const PROJECT = '#2dd4bf';
export const IMPATIENT = '#fcd34d';
export const PATIENT = 'rgba(203, 213, 225, 0.75)';
export const PANICKED = '#fb7185';

/** Healthy and failed banks in the contagion network. */
export const HEALTHY = '#38bdf8';
export const FAILED = '#f43f5e';
