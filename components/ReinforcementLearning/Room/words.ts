import { DISCOUNT, LEVEL_SINK, LONGEST, SITUATIONS, SPEED } from '@/lib/rl/soaring';

/** When each part of the opening begins, in seconds */
export const TIMES = { rise: 6.8, blind: 13, practise: 19.8, learned: 27.8, climb: 34.5, rule: 41, over: 49 };
/** How many practice flights each button stands for */
export const LESSONS = [0, 20, 30, 3000];
const many = (n: number) => n.toLocaleString('en');
const ALL = LESSONS[LESSONS.length - 1];

export const INVITE = 'Tap to start a new column of rising air. Drag to look around.';

export const OPENING: [number, string][] = [
  [0.8, `Dawn, and the air is still. A glider has no engine, so it sinks: one metre for every ${Math.floor(SPEED / LEVEL_SINK)} it flies.`],
  [TIMES.rise, 'The sun warms the ground, and here and there columns of air begin to rise. The glider cannot see them.'],
  [TIMES.blind, 'It can feel whether the lift is growing, and which wing is lifted more. At first it turns at random, and sinks.'],
  [TIMES.practise, `It learns after every second in the air. Each ribbon is one of its practice flights. It makes ${many(ALL)} of them, and a few are drawn.`],
  [TIMES.learned, `The same glider after ${many(ALL)} flights. When it feels more lift under one wing, it turns that way.`],
  [TIMES.climb, 'It circles in the lift and climbs out of the shadow. Nobody told it to circle. Its only reward was height gained.'],
  [TIMES.rule, 'The rule: after each choice, move its value a little towards the reward plus the value of the next choice, slightly reduced.'],
  [TIMES.over, INVITE],
];

export const scored = (flights: number, gained: number) =>
  `After ${many(flights)} practice flights, ${gained} of 100 test flights gain height.`;

export const picked = (flights: number) => (flights
  ? `These gliders all use what was learned in ${many(flights)} practice flights.`
  : 'These gliders have not practised at all. Every choice is a guess.');

export const MADE = 'New rising air, and golden specks to show it to you. The gliders cannot see it. They will only find it by flying into it.';
export const FOUND = 'A glider has flown into the air you started, and feels the lift.';
export const KEPT = 'A glider has stayed in your column and gained 150 metres there.';
export const LEFT = 'A glider flew through your column without staying.';

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'This learner was chosen from 48, because it improves step by step. Most of the others learned to climb as well, but about a quarter of them circled poorly.',
  `The learner is a table: ${SITUATIONS} situations, 3 choices in each, and one number for every choice. That number is the height it expects to gain from then on.`,
  'It learns by SARSA, which updates a choice from the one actually made next. Its step size begins at 0.1 and shrinks with practice.',
  `Height gained later counts for less: ${Math.round(100 * (1 - DISCOUNT))}% less for every second of waiting.`,
  'A team led by Gautam Reddy taught simulated gliders to soar this way in 2016, and in 2018 a real one with a two-metre wingspan. Their air was turbulent. This model is much simpler.',
  `The gliders are drawn several times too large, and time runs fast. A flight ends on the ground, at the top of the rising air, or after ${LONGEST / 60} minutes.`,
];
