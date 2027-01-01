import { FORCED, type Goal } from '@/lib/ramsey/loom';

/** When each part of the opening begins, in seconds */
export const TIMES = { rule: 5.4, five: 10.8, six: 16.2, why: 21, weave: 28.2, check: 34.4, last: 39.2, over: 46.4 };

export const INVITE = 'Tap a cord to change its colour. Drag a peg along the ring, or drag anywhere else to turn the loom.';

/** For visitors who prefer no motion */
export const FINISHED = 'This weave joins seventeen people. No four of them are joined by one colour. Tap a cord to change it, or drag to turn the loom.';

export const OPENING: [number, string][] = [
  [0.5, 'Six people come to a party. Every two of them are either friends or strangers. Each peg on this loom is one person.'],
  [TIMES.rule, 'A red cord joins two friends, and a blue cord two strangers. Can we avoid a triangle of one colour?'],
  [TIMES.five, 'With five people we can. Red goes round the outside, blue makes a star, and no triangle has one colour.'],
  [TIMES.six, 'With six we never can. Whatever colours we choose, some triangle is all red or all blue.'],
  [TIMES.why, 'Of five cords from one peg, three share a colour, here red. If a red cord joins two of their ends, we have a red triangle. If not, a blue one.'],
  [TIMES.weave, 'Now ask for four people instead of three. This weave joins seventeen people, and no four are joined by one colour.'],
  [TIMES.check, 'We can check every group of four. There are 2,380 of them, and none is all red or all blue.'],
  [TIMES.last, 'With eighteen it is impossible, as was proved in 1955. For groups of five the number is still unknown. It lies between 43 and 46.'],
  [TIMES.over, INVITE],
];

const NAME = ['red', 'blue'];
const shape = (goal: Goal, many: boolean) => (goal === 3 ? (many ? 'triangles' : 'triangle') : (many ? 'groups of four' : 'group of four'));
const count = (k: number) => k.toLocaleString('en-GB');

/** The two lines at the foot: how many people, and what was found */
export function figures(n: number, goal: Goal, red: number, blue: number): [string, string] {
  const cords = (n * (n - 1)) / 2, all = red + blue;
  return [
    `${n} people, ${cords} cords`,
    all === 0 ? `No ${goal === 3 ? 'triangle' : 'four'} of one colour` : `One-coloured ${shape(goal, all > 1)}: ${count(red)} red, ${count(blue)} blue`,
  ];
}
export const checking = (done: number, all: number): [string, string] => [`${count(done)} of ${count(all)} groups of four`, done === all ? 'None of them has one colour' : 'None of one colour so far'];

export const closes = (goal: Goal, colour: number) => (goal === 3 ? `That closes a ${NAME[colour]} triangle.` : `That joins four people by ${NAME[colour]} cords.`);
export const hidden = (goal: Goal, left: number) => (left === 0
  ? `Now there is no ${goal === 3 ? 'triangle' : 'group of four'} of one colour anywhere.`
  : `That cord closes nothing, but ${left === 1 ? `one ${shape(goal, false)} of one colour is` : `${count(left)} ${shape(goal, true)} of one colour are`} still hidden. “Find one” shows ${left === 1 ? 'it' : 'you one'}.`);
export const shown = (goal: Goal, colour: number, which: number, all: number) => `${goal === 3 ? 'These three' : 'These four'} are joined by ${NAME[colour]} cords only.${all > 1 ? ` It is group ${count(which)} of ${count(all)}.` : ''}`;
export const none = (goal: Goal) => `There is nothing to find. No ${goal === 3 ? 'three' : 'four'} people here are joined by one colour.`;

export const way = (n: number, goal: Goal) => (goal === 3
  ? (n === 5 ? 'Five people can do it. Each colour makes one ring through all five pegs, and there is no other kind of way.' : `${n} people can do it, as part of the ring and star for five.`)
  : n === 17
    ? 'This is the Paley weave. Number the pegs round the ring: a cord is red when its two numbers differ by 1, 2, 4, 8, 9, 13, 15 or 16.'
    : `${n} people can do it. Take ${n} pegs of the weave for seventeen.`);
export const NO_WAY = `There is no way with ${FORCED[4]} people. Robert Greenwood and Andrew Gleason proved it in 1955. Here are four of one colour.`;
export const KIND = 'You have tried well, but nobody can do it with six. Let your own cords show why.';
export const why = {
  five: 'Five cords leave each peg. With only two colours, at least three must share one.',
  more: (n: number) => `${n - 1} cords leave each peg. With only two colours, at least three must share one.`,
  three: (colour: number) => `Here are three ${NAME[colour]} ones. Now look at the cords between their far ends.`,
  closed: (colour: number) => `One of those is ${NAME[colour]} too, so it closes a ${NAME[colour]} triangle.`,
  other: (colour: number) => `None of those is ${NAME[colour]}, so all three are ${NAME[1 - colour]}, and they make a ${NAME[1 - colour]} triangle.`,
};
export const seat = (red: number, blue: number) => `This person has ${red} ${red === 1 ? 'friend' : 'friends'} and ${blue} ${blue === 1 ? 'stranger' : 'strangers'} here.`;
export const aim = (n: number, goal: Goal) => (n >= FORCED[goal]
  ? `With ${n} people, ${goal === 3 ? 'three' : 'four'} of one colour can never be avoided.`
  : `With ${n} people, ${goal === 3 ? 'three' : 'four'} of one colour can be avoided. Try to find a way.`);
export const TURNED = 'Moving a peg changes the picture but not who knows whom, so the same groups are there.';

/** What it tells when nobody has touched it for a while, and what it shows */
export const ABOUT = {
  star: 'Cords that join pegs equally far apart make one unbroken line here, which visits all seventeen pegs.',
  swap: 'Swap red and blue, and the weave is still the same pattern, with the people seated in another order.',
  back: 'Every person in this weave has eight friends and eight strangers.',
  check: 'Look at the groups of four one after another. Each has both colours in it.',
};
