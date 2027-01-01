import { CRITICAL } from '@/lib/diff-equations/fireflies';

/** When each part of the opening begins, in seconds */
export const TIMES = { second: 6.4, equation: 13.4, river: 20, heed: 27, together: 33.4, meaning: 39.4, over: 45.6 };

export const INVITE = 'Tap a tree to startle its fireflies. Drag to look along the river. The slider sets how much they heed one another.';

export const OPENING: [number, string][] = [
  [0.5, 'This is a firefly, a small beetle that makes its own light. It flashes to a rhythm of its own.'],
  [TIMES.second, 'Here is a second one, out of step. Each follows one rule: hurry a little if the other is ahead, wait a little if it is behind.'],
  [TIMES.equation, 'A rule for how something changes from moment to moment is called a differential equation.'],
  [TIMES.river, 'In South-East Asia, thousands of males gather in riverside trees. Here, to begin with, none of them heeds the others.'],
  [TIMES.heed, 'Now each hurries or waits a little, following the average of all. Waves of light begin to run through the tree.'],
  [TIMES.together, 'In this model the whole bank soon flashes together, although no firefly leads.'],
  [TIMES.meaning, 'The rule only speaks of this moment, yet order follows from it. Close relatives of this equation describe power grids.'],
  [TIMES.over, INVITE],
];

export const NOTE = 'Slower than in life. Real fireflies follow a more complicated rule.';
const mark = CRITICAL.toFixed(2);

export function startled(count: number, heed: number, together: boolean): string {
  if (!count) return INVITE;
  const who = `You startled ${count.toLocaleString('en-GB')} fireflies.`;
  if (heed > CRITICAL && !together) return `${who} The bank had not found its beat yet, and now it takes a little longer.`;
  return heed > CRITICAL
    ? `${who} Fear spreads from one to the next, and they lose the beat. Then each hurries or waits until it is back in step.`
    : `${who} At this setting they heed one another too little to come into step.`;
}

export function heeded(heed: number): string {
  if (heed === 0) return 'Now nobody heeds anybody. Each keeps its own rhythm, and the bank glitters at random.';
  if (heed < CRITICAL) return `Below ${mark} the pull is too weak for their different rhythms. However long you wait, the bank does not agree.`;
  if (heed < 1.25 * CRITICAL) return `Just above ${mark} a common beat appears, slowly at first. Those with an unusual rhythm still go their own way.`;
  return `Well above ${mark} nearly all of them keep one beat. The stronger the pull, the closer they flash together.`;
}

export const SCATTERED = 'All of them have lost the beat. Watch whether it comes back.';
