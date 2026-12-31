import type { Plot } from '@/lib/collatz/reef';

/** When each part of the opening begins, in seconds */
export const TIMES = { fall: 2.6, seven: 8.4, branch: 15.4, meet: 23.2, all: 32, open: 39, over: 46 };

/** The coral is every number from 1 to this. A phone gets fewer. */
export const MOST = { large: 5000, small: 2500 };
export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 560;

const SHAPE = { eager: 0.8, halving: 0.32, tripling: 0.55, lean: 0, most: 1.45, fair: 0.35, deep: 0.12 };
/** Broad for a wide screen, tall for a phone */
export const PLOTS: Record<'broad' | 'tall', Plot> = {
  broad: { ...SHAPE, first: 0.42, shrink: 0.945, least: 0.1, span: 2.2, wide: 1.6 },
  tall: { ...SHAPE, first: 0.42, shrink: 0.945, least: 0.1, span: 2.2, wide: 1.1, fair: 0.55 },
};

export const said = (n: number | bigint) => n.toLocaleString('en');

export const INVITE = 'Tap a branch to follow its number down to 1. Drag to look round the reef.';
export const CHECKED = 'Nobody has proved that every number comes down to 1. By January 2025, computers had checked all of them below 2⁷¹, which is about 2.36 × 10²¹.';

const opening = (most: number): [number, string][] => [
  [0.8, 'Take any whole number. If it is even, halve it. If it is odd, triple it and add one. Then do the same to the answer, again and again.'],
  [TIMES.seven, 'This is what happens to 7. It goes to 22, then 11, then 34. It rises and falls, and after 16 steps it arrives at 1.'],
  [TIMES.branch, 'Now read the path backwards, from 1, as a branch of coral. It bends left where a number was halved, and right where one was tripled.'],
  [TIMES.meet, 'The path of 27 grows from the same foot. At 40 it meets the path of 7, and they share the rest. It takes 111 steps and climbs to 9,232.'],
  [TIMES.all, `Here are the paths of all the numbers from 1 to ${said(most)}. The thicker a stem is, the more of them pass through it.`],
  [TIMES.open, CHECKED],
  [TIMES.over, INVITE],
];
export const OPENINGS = { large: opening(MOST.large), small: opening(MOST.small) };
