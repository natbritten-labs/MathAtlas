import { compareChains, isPrime, nameOf, type Chain, type Place } from '@/lib/model-theory/beyond';

/** When each part of the opening begins, in seconds */
export const TIMES = { run: 7, jump: 16.6, ten: 19.2, thousand: 21.6, there: 23.6, leave: 25.2, c: 30, near: 31.6, double: 35.2, between: 37.2, back: 40.5, end: 45.5 };

const INVITE = 'Tap a lantern to read its number. Drag to look around, or to walk along a chain.';
export const OPENING: [number, string][] = [
  [0.5, 'Model theory studies the worlds in which a list of statements is true. The best known world is the whole numbers. Here each has a lantern.'],
  [TIMES.run, 'Every number has a next one, so the row never ends. After every prime number comes a larger prime. Both statements are true in this world.'],
  [13, 'Now list every true statement about these numbers that can be made with plus, times, “there is a number” and “for every number”. Is this row the only world that fits?'],
  [19.3, 'Ask for one more number, c, larger than 0, larger than 1, and so on without end. For the first ten demands, take 10. For the first thousand, take 1,000.'],
  [25.2, 'Any finite part of these demands can be met. Then, says the compactness theorem, there is a world that meets all of them at once.'],
  [TIMES.c + 0.4, 'This is c, larger than every ordinary number. It has a next one, c\u00a0+\u00a01, and one before it, c\u00a0−\u00a01, and so on for ever in both directions.'],
  [TIMES.double + 0.6, 'Far beyond it is 2c, with an endless chain of its own. Between any two chains there is always another.'],
  [TIMES.back + 0.6, 'Every statement of that language that is true in the first row is true in this larger world too. So no list of them can describe the first row alone. Thoralf Skolem showed this in 1934.'],
  [48.5, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'The row on the snow is 0, 1, 2, 3 and on without end. Beyond all of it hang numbers larger than every one of these, and the same statements are true there. Tap a lantern.';
export const WHOLE = INVITE;

export const count = (n: number) => n.toLocaleString('en-GB');
const ORDINALS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const figure = (n: number) => ORDINALS[n] || String(n);

/** Where a chain comes from, in words */
function origin({ power, top, bottom }: Chain): string {
  const what = power === 2 ? 'c × c' : 'c';
  const times = top === 1 ? what : `${figure(top)} times ${what}`;
  if (bottom > 1) return `${times}, divided by ${figure(bottom)} and rounded down`;
  return top === 1 ? what : times;
}

/** What a tapped lantern tells */
export function placeSaid(place: Place): string {
  const { chain, step } = place;
  if (!chain) {
    if (step === 0) return 'The first number. It is the only one with none before it, in this row and in the larger world.';
    const kind = step < 1e12 ? (isPrime(step) ? 'It is prime here, and prime in the larger world too.' : step === 1 ? 'One times any number is that number, in both worlds.' : `It is ${step % 2 ? 'odd' : 'even'} here, and ${step % 2 ? 'odd' : 'even'} in the larger world too.`) : '';
    return `An ordinary number, reached from 0 in ${step === 1 ? 'one step' : `${count(step)} steps`}. ${kind}`;
  }
  const far = 'It is larger than every ordinary number.';
  if (step) {
    const from = nameOf({ chain, step: 0 }), steps = Math.abs(step);
    if (steps === 1) return `The number ${step > 0 ? 'after' : 'before'} ${from}. It too is larger than every ordinary number.`;
    return `${count(steps)} steps ${step > 0 ? 'after' : 'before'} ${from}. It too is larger than every ordinary number. Steps of one never lead from here down to the first row.`;
  }
  if (chain.power === 1 && chain.top === 1 && chain.bottom === 1) return 'The number that was asked for, larger than 0, than 1, than 2 and so on. Its chain runs on for ever both ways and never reaches the first row.';
  if (chain.power === 1 && chain.top === 1 && chain.bottom === 2) return 'Half of c, rounded down. Twice this number is c or c − 1. Which of the two depends on the world you are in, because c may be even or odd.';
  if (chain.power === 2 && chain.top === 1 && chain.bottom === 1) return 'This is c × c. It is larger than 2c, 3c, 4c and every other ordinary multiple of c.';
  return `This is ${origin(chain)}. ${far} Its chain never meets the chain of c.`;
}

export const betweenSaid = (one: Chain | null, mid: Chain, other: Chain | null) => {
  const [low, high] = compareChains(one, other) < 0 ? [one, other] : [other, one];
  const name = (c: Chain | null) => (c ? nameOf({ chain: c, step: 0 }) : 'the first row');
  return `Between ${name(low)} and ${name(high)} there is ${name(mid)}, endlessly far from both${mid.bottom > 1 ? ' (rounded down)' : ''}. Press Between again to go on, or tap two chains of your own.`;
};
export const BETWEEN_ONE = (c: Chain | null) => `${c ? `The chain of ${nameOf({ chain: c, step: 0 })}` : 'The first row'}. Now tap another chain to see one between them.`;
export const BETWEEN_SAME = 'These two are on the same chain. Tap a lantern on a different one.';
export const BETWEEN_DEEP = 'It goes on like this without end, and there is always another chain between. Let us start again from c and 2c.';

export const CHAIN_END = 'The chain goes on for ever, but only this much of it is drawn.';

/** What the slider shows */
export function demandsSaid(n: number): string {
  if (n === 1) return 'One demand: c is larger than 0. The number 1 meets it.';
  return `Here are ${count(n)} demands: c is larger than 0, than 1, and so on up to ${count(n - 1)}. The number ${count(n)} meets them all. However many you ask for, some lantern in this row will do.`;
}

export interface Question {
  said: string;
  /** What it says in the first row and in the larger world */
  row: string;
  beyond: string;
  light: { row: number; beyond: Place };
}
const at = (step: number, top = 1): Place => ({ chain: { power: 1, top, bottom: 1 }, step });
/** Statements of the language with plus and times that are true of the ordinary numbers, and one that the language cannot make */
export const QUESTIONS: Question[] = [
  { said: 'Every number has a next one', row: 'After 4 comes 5.', beyond: 'After c comes c + 1.', light: { row: 5, beyond: at(1) } },
  { said: 'Every number except 0 has one before it', row: 'Before 1 comes 0.', beyond: 'Before c comes c − 1. So the chain of c has no beginning.', light: { row: 0, beyond: at(-1) } },
  { said: 'Every number is even, or one more than an even number', row: '7 is one more than 2 × 3.', beyond: 'c is one or the other too. Which one depends on the world.', light: { row: 7, beyond: at(0) } },
  { said: 'Between a number above 1 and its double there is a prime', row: 'Between 4 and 8 there are 5 and 7.', beyond: 'Between c and 2c there is a prime as well, somewhere.', light: { row: 5, beyond: at(0, 2) } },
  { said: 'Every number is a sum of four squares', row: '7 = 4 + 1 + 1 + 1.', beyond: 'c is a sum of four squares too.', light: { row: 7, beyond: at(0) } },
  { said: 'Steps of one lead from 0 to every number', row: 'This is true: 6 steps lead to 6, and so on.', beyond: 'This is false: no number of steps leads to c. But the language has only plus, times and “for every number”, and it has no sentence that says this. That is why the two worlds can differ.', light: { row: 6, beyond: at(0) } },
];

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The statements', 'They may use whole numbers, plus, times, equals, “and”, “or”, “not”, “there is a number” and “for every number”. They may not speak of all sets of numbers, or of how many steps something takes. Logicians call this a first-order language.'],
  ['Why such a world exists', 'Add a new name c and the demands that c is larger than 0, than 1, than 2 and so on. Any finite number of these can be met by an ordinary number. The compactness theorem then gives a world in which all of them are met, and every true statement about the ordinary numbers is still true.'],
  ['The order', 'There are many such worlds. If its numbers can be listed one after another, its order is always the one shown: the ordinary numbers first, then chains that are endless both ways, arranged like the fractions. Between any two there is another, none is the first and none is the last.'],
  ['The names', 'Each chain is named after a multiple of c, or of c × c, with any division rounded down. Which of two such numbers is larger is the same in all these worlds. Many chains have no such name and are left out, and only the nearest part of each chain is drawn.'],
  ['What cannot be known from here', 'Whether c is even depends on the world. And in no such world that can be listed is there a method for adding any two numbers. Stanley Tennenbaum proved this in 1959. So the picture shows the order, and never works out sums of any two distant numbers.'],
  ['Who found them', 'Thoralf Skolem described such worlds in 1934. He showed that no list of statements of this kind, even an endless one, can describe the ordinary numbers alone.'],
  ['What is scenery', 'Order is exact. Seen from the resting place, lower chains come before higher ones, and numbers grow from left to right. Distances, sizes, colours, the snow and the light are made up. In truth no road leads over the horizon from the first row to the others.'],
];
