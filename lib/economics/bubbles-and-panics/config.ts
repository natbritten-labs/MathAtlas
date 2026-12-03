import type { EconomicsLesson } from '../lessons';

export const BUBBLES_AND_PANICS_PAGES: EconomicsLesson[] = [
  {
    slug: 'beauty-contest',
    title: 'Keynes’s Beauty Contest',
    shortTitle: 'Beauty Contest',
    description: 'Guess two thirds of the average guess, and watch reasoning about other people’s reasoning drive the answer toward zero',
    demoCount: 3,
  },
  {
    slug: 'information-cascades',
    title: 'Information Cascades',
    shortTitle: 'Cascades',
    description: 'Each person sees a private clue and everyone before them, and a whole crowd can confidently follow the first few into a mistake',
    demoCount: 3,
  },
  {
    slug: 'bank-runs',
    title: 'Bank Runs',
    shortTitle: 'Bank Runs',
    description: 'A sound bank can fail if enough depositors fear that others will withdraw; see how deposit insurance removes the fear',
    demoCount: 3,
  },
  {
    slug: 'speculative-bubbles',
    title: 'Speculative Bubbles',
    shortTitle: 'Bubbles',
    description: 'Traders who chase trends and traders who bet on fundamentals push prices into booms and crashes',
    demoCount: 3,
  },
  {
    slug: 'contagion',
    title: 'Financial Contagion',
    shortTitle: 'Contagion',
    description: 'Banks that owe each other money can pass one failure through the whole network, and more links can help or hurt',
    demoCount: 3,
  },
];
