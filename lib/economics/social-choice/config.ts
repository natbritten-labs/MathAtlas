import type { EconomicsLesson } from '../lessons';

export const SOCIAL_CHOICE_PAGES: EconomicsLesson[] = [
  {
    slug: 'condorcet-cycles',
    title: 'The Paradox of Voting',
    shortTitle: 'Condorcet',
    description: 'Three voters with sensible preferences can produce a group that prefers A to B, B to C, and C to A',
    demoCount: 3,
  },
  {
    slug: 'voting-maps',
    title: 'Voting Rules Drawn as Maps',
    shortTitle: 'Voting Maps',
    description: 'Colour every possible electorate by who wins, and see plurality, runoff, ranked choice, Borda and approval voting disagree',
    demoCount: 3,
  },
  {
    slug: 'arrows-theorem',
    title: 'Arrow’s Impossibility Theorem',
    shortTitle: 'Arrow',
    description: 'Try to build a fair way to combine rankings and watch every rule you invent break one of five reasonable conditions',
    demoCount: 3,
  },
  {
    slug: 'median-voter',
    title: 'The Median Voter',
    shortTitle: 'Median Voter',
    description: 'Candidates chasing votes along a left–right line converge on the middle, but in two dimensions any position can be beaten',
    demoCount: 3,
  },
  {
    slug: 'strategic-voting',
    title: 'Strategic Voting',
    shortTitle: 'Strategy',
    description: 'Find the ballots where lying about your preferences gets you a better result, and learn why no reasonable rule can prevent it',
    demoCount: 3,
  },
  {
    slug: 'apportionment',
    title: 'Apportionment Paradoxes',
    shortTitle: 'Apportionment',
    description: 'Divide a legislature’s seats among states and meet the Alabama paradox, where a bigger house costs a state a seat',
    demoCount: 3,
  },
  {
    slug: 'gerrymandering',
    title: 'Drawing the Districts',
    shortTitle: 'Districts',
    description: 'Redraw district lines on the same voters and swing the result by packing and cracking',
    demoCount: 3,
  },
];
