import { doublingWins, grainsOn, grainsUpTo, HANDFUL, heapHeight, lengthText, likeness, massOf, massText, SQUARES, yearsOfCrop, type RuleId } from '@/lib/functions/grains';

/** When each part of the opening begins, in seconds */
export const TIMES = { row: 6.5, out: 13.5, land: 20.5, high: 27, top: 33.5, home: 39, over: 46 };

export const INVITE = 'Slide along the squares to fly past the heaps. Tap a heap for its number, or choose another rule.';

export const OPENING: [number, string][] = [
  [0.4, 'A function is a rule that gives one answer for each thing you put in. Here a square’s number goes in, and grains of rice come out.'],
  [TIMES.row, 'This rule comes from an old legend. One grain goes on the first square, and every square after it holds twice as many.'],
  [TIMES.out, 'The tenth heap is too wide for the board. From there on, each heap has a square outside, as large as it needs.'],
  [TIMES.land, 'Every heap is drawn at its true size. Square 22 holds 52 kilograms, and the heap on square 35 is as high as a house.'],
  [TIMES.high, 'Each heap holds twice as much rice as the one before. Square 49 is about as high as the Great Pyramid.'],
  [TIMES.top, 'Square 64 is a mountain of rice 4,500 metres high, with more than nine million million million grains.'],
  [TIMES.home, 'Now add 1,000 grains each time instead of doubling. Square 64 is then only the small brown heap beside the board.'],
  [TIMES.over, INVITE],
];
/** For a picture that does not move */
export const STILL = 'Double the rice on every square of a chessboard. The first row is less than a tablespoon. The last square alone is a mountain 4,500 metres high.';

export const RULES: { id: RuleId; name: string; about: string }[] = [
  { id: 'double', name: '× 2', about: 'Doubling: the whole board would hold 18,446,744,073,709,551,615 grains. That is one less than one more square would.' },
  { id: 'half-more', name: '× 1.5', about: 'Half as much again each time, rounded down to whole grains. It is slower, but it still multiplies: square 64 is about twice as high as a house.' },
  { id: 'triple', name: '× 3', about: 'Three times as much each time. After square 40 the heaps are too large for this land. The last would reach 22,500 kilometres up.' },
  { id: 'add', name: '+ 1,000', about: `The same ${HANDFUL.toLocaleString('en-GB')} grains more each time. All 64 heaps stay small. Doubling passes this rule at square ${doublingWins('add')}.` },
  { id: 'square', name: 'n²', about: `The square’s number times itself. Square 64 holds ${grainsOn('square', 64).toLocaleString('en-GB')} grains. Doubling is ahead for good from square ${doublingWins('square')}.` },
  { id: 'fifth', name: 'n⁵', about: `The square’s number, multiplied five times over. It races ahead at first. Doubling passes it at square ${doublingWins('fifth')}, and stays ahead.` },
];

const count = (grains: bigint) => `${grains.toLocaleString('en-GB')} ${grains === BigInt(1) ? 'grain' : 'grains'}`;

/** Two lines about one heap. Beside another rule stands what doubling gives. */
export function readHeap(rule: RuleId, n: number): [string, string] {
  const grains = grainsOn(rule, n);
  const size = n > 2 || rule !== 'double' ? `${lengthText(heapHeight(grains))} high, ${massText(massOf(grains))}` : massText(massOf(grains));
  const second = rule === 'double' ? `${size}, ${likeness(grains)}` : `${size}. Doubling: ${count(grainsOn('double', n))}`;
  return [`Square ${n}: ${count(grains)}`, second];
}
export function tellHeap(rule: RuleId, n: number): string {
  const grains = grainsOn(rule, n);
  if (rule === 'double' && n === SQUARES) return `Square 64 holds ${count(grains)}. That is about ${Math.round(yearsOfCrop(grains) / 10) * 10} years of the world’s rice harvest. All the squares before it together hold one grain less.`;
  if (rule === 'double' && n > 3) return `Square ${n} holds ${count(grains)}, one more than all the squares before it together. The heap is ${lengthText(heapHeight(grains))} high, and the next is only 1.26 times as high.`;
  if (n === 1) return 'One grain of rice on the first square. Every rule here starts with this same grain.';
  return `Square ${n} holds ${count(grains)}. Squares 1 ${n === 2 ? 'and' : 'to'} ${n} together hold ${count(grainsUpTo(rule, n))}.`;
}
export const RIVAL = `This heap grew by adding. It started with one grain, and every square added 1,000. Square 64 holds ${count(grainsOn('add', 64))}, or ${massText(massOf(grainsOn('add', 64)))}.`;

export const EVEN: Record<RuleId, string> = {
  double: 'Now each column shows how many doublings its heap holds. Every square adds one, so the mountains turn into an even staircase. This number is the logarithm to base 2.',
  'half-more': 'Multiplying by 1.5 also gives an even staircase, but each step is only 0.58 of a doubling.',
  triple: 'Multiplying by three gives an even staircase too. Each step is 1.58 doublings.',
  add: 'Counted in doublings, adding climbs quickly at first and then hardly at all. Only rules that multiply make an even staircase.',
  square: 'Counted in doublings, n² climbs less and less. Only rules that multiply make an even staircase.',
  fifth: 'Counted in doublings, n⁵ starts steeply and then bends over. That is why doubling overtakes it.',
};

/** Goals for “First to pass”: 1, 2 and 5 with more and more noughts */
export const GOALS = Array.from({ length: 56 }, (_, i) => BigInt([1, 2, 5][i % 3]) * BigInt(10) ** BigInt(1 + Math.floor(i / 3)));
const SIZES: [bigint, string][] = [[BigInt(10) ** BigInt(18), 'quintillion'], [BigInt(10) ** BigInt(15), 'quadrillion'], [BigInt(10) ** BigInt(12), 'trillion'], [BigInt(10) ** BigInt(9), 'billion'], [BigInt(10) ** BigInt(6), 'million']];
export function goalText(goal: bigint): string {
  for (const [size, name] of SIZES) if (goal >= size) return `${goal / size} ${name}`;
  return goal.toLocaleString('en-GB');
}
export const tellPass = (rule: RuleId, goal: bigint, n: number | null) => n === null
  ? `With this rule, no square on the board holds more than ${goalText(goal)} grains.`
  : `Square ${n} is the first with more than ${goalText(goal)} grains. It holds ${count(grainsOn(rule, n))}.`;

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The function', 'The number of the square goes in, from 1 to 64. One whole number of grains comes out. All the counts are exact.'],
  ['The sizes', 'We assume that a grain weighs 25 milligrams, that loose rice weighs 800 kilograms to the cubic metre, and that heaps are cones with sides at 30 degrees. Measurements for rice lie around these figures. The heights and widths follow by arithmetic.'],
  ['Twice the rice is not twice as high', 'A heap grows in length, width and height together. So twice the rice makes a heap only 1.26 times as high, which is the cube root of 2. Three squares further on, the heap is twice as high and holds eight times as much.'],
  ['True to scale', 'Heaps, trees and houses share one scale from the first grain to the last mountain. The distances between heaps are our choice, and so is the land. The plain is drawn flat, without the curve of the Earth.'],
  ['Could it stand?', 'No. Rice at the bottom of such a mountain would be crushed long before, and its weight would press into the ground.'],
  ['The grains', 'On the board and just beyond it, every grain is drawn, up to about 2,000 in a heap. Larger heaps are surfaces covered with grains of the same size.'],
  ['The harvest', `The world’s rice crop was about 550 million tonnes, milled, in 2024/25 (FAO Food Outlook, November 2025). The whole board would take about ${Math.round(yearsOfCrop(grainsUpTo('double', 64)) / 10) * 10} such years.`],
  ['To compare', 'House 5.5 m and tree 20 m are typical sizes we chose. Great Pyramid 146.6 m when new, Eiffel Tower 330 m, Burj Khalifa 828 m. Ben Nevis 1,345 m, Mount Fuji 3,776 m and the Matterhorn 4,478 m are heights above the sea.'],
  ['The legend', 'The story of rice or wheat on a chessboard is old and is told in many versions. We do not know where it began.'],
];
