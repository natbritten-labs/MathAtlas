/** When each part of the opening begins, in seconds */
export const TIMES = { rise: 5.5, ponds: 12, small: 19.5, marked: 26.8, slump: 35.5, spring: 45.5, drain: 53, over: 59.5 };

export const INVITE = 'Drag along the years, and the ponds follow. Tap a fish to go with it.';

/** Said by the picture's own clock, so that each line is true while it is up */
export const STORY: [number, string][] = [
  [0.6, 'This koi stands for 250,000 people in the United States.'],
  [TIMES.rise, 'In 2019 everyone there aged 16 and over, outside the armed forces and institutions, makes about a thousand fish.'],
  [TIMES.ponds, 'People with a job are in the great pond, people looking for work in the small one, and everyone else in the third.'],
  [TIMES.small, 'All through 2019 the small pond holds about 24 fish. Yet every month about half of them leave, and others come in.'],
  [TIMES.marked, 'Follow the marked fish. These people lose or leave their jobs, look for work, and then find it.'],
  [TIMES.slump, 'In 2007, 28 in 100 people looking for work had a job a month later. In 2009 it was 17, and the small pond filled up.'],
  [TIMES.spring, 'April 2020: in one month, 17 million people went from a job to unemployment, by far the most in these records.'],
  [TIMES.drain, 'Then many swim back. By December the small pond has lost more than half of its fish.'],
  [TIMES.over, INVITE],
];
export const OPENING: [number, string][] = [STORY[0], STORY[STORY.length - 1]].map(([at, words], i) => [i ? at : 0.3, words]);

/** Said once each, the first time the reader lets go of the years or the gate */
export const YEARS = 'The ponds have moved to this date. From here the fish cross at the published rates, a month every four seconds.';
export const GATE = 'The gate is the chance of finding a job within a month. The small pond settles where as many fish come in as go out.';
export const BACK = 'The gate is back at the actual rate, and moves with the years.';
export const END = 'These are the last figures here, for November 2026. The record begins again in 1990.';

const POND = ['have work', 'are looking for work', 'neither work nor look for work, and may be retired, studying or caring for someone'];
/** `since` is left out when the fish was there before the picture began */
export function describeFish(pond: number, date: string, since?: string): string {
  return `${date}. These 250,000 people ${POND[pond]}${since === undefined ? '' : since === date ? ', since this month' : `, since ${since}`}.`;
}
export const crossed = (from: number, to: number, date: string): string => {
  const what = [
    ['', 'They lost or left their jobs, and are looking for work', 'They stopped working, and are not looking for a job'],
    ['They found work', '', 'They stopped looking for work'],
    ['They started work, without a month of looking in between', 'They started to look for work', ''],
  ][from][to];
  return `${date}. ${what}.`;
};
