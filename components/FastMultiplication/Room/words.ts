import { answerOf, costOf, formulaOf, routeOf, RULES, type Rule } from '@/lib/fast-multiplication/bursts';
import { FLOOR, RECORDS } from '@/lib/fast-multiplication/records';

/** When each part of the opening begins, in seconds */
export const TIMES = { sum: 6.2, eight: 12.2, seven: 18, again: 24.2, five: 31, since: 37.4, over: 46 };

export const many = (n: number) => n.toLocaleString('en');
const percent = (x: number) => `${(100 * x).toFixed(x < 0.995 && x > 0.1 ? 0 : 1)}%`;

/** How many times the work grows when the number of rows is doubled, for the exponent that is claimed as the last word */
const claimed = (2 ** RECORDS[RECORDS.length - 1].omega).toFixed(2);

export const INVITE = 'Tap the sky to send up a shell. Tap a spark to see which multiplication it is. Drag to turn the flowers.';
export const STILL = 'Each spark is one multiplication of two numbers. Both flowers multiply the same two tables, and the blue one needs about half as many. Tap a spark to see which one it is.';

const five = [RULES.ordinary, RULES.strassen].map((r) => many(costOf(r, 5).mul));

export const OPENING: [number, string][] = [
  [0.6, 'Computers multiply tables of numbers all day long, to draw pictures, to simulate physics and to run language models.'],
  [TIMES.sum, 'To multiply two tables, take each row of the first with each column of the second. Here, 1 × 5 + 2 × 7 = 19.'],
  [TIMES.eight, 'Cut two large tables into quarters, and the ordinary way takes eight multiplications of quarters. Each star is one of them.'],
  [TIMES.seven, 'In 1969 Volker Strassen found a way that takes only seven. It needs some extra adding and subtracting.'],
  [TIMES.again, 'The quarters can be cut into quarters too. So every star bursts into eight more, or seven more, and again, and again.'],
  [TIMES.five, `After five bursts there are ${five[0]} sparks on the left and ${five[1]} on the right, about half. After ten it would be about a quarter.`],
  [TIMES.since, `Newer ways need fewer still. Double the rows, and the work grows 8 times, or 7 with Strassen. In ${FLOOR.date.split(' ').slice(1).join(' ')} OpenAI claimed that about ${claimed} is the limit for huge tables. Its Lean proofs are re-checked, but not yet refereed.`],
  [TIMES.over, INVITE],
];

export const NAMES: Record<Rule['id'], string> = { ordinary: 'The ordinary way', strassen: 'Strassen’s way', laderman: 'Three by three' };
export const ABOUT: Record<Rule['id'], string> = {
  ordinary: 'The ordinary way: eight multiplications of quarters at every burst.',
  strassen: 'Strassen’s way: seven multiplications of quarters at every burst, one of them in the middle.',
  laderman: 'Cut into three by three blocks, the ordinary way takes 27 multiplications. Julian Laderman found a way with 23 in 1976. This is a scheme with 23 from a later catalogue.',
};
export const BOTH = 'The same two tables, multiplied in both ways. Each spark is one multiplication.';

const word = (depth: number) => (depth === 1 ? 'one burst' : `${['', '', 'two', 'three', 'four', 'five'][depth]} bursts`);
export const sizeWords = (rule: Rule, depth: number) => `Tables with ${many(costOf(rule, depth).rows)} rows, ${word(depth)}`;
export function shareWords(rule: Rule, depth: number): string {
  const { mul, plain } = costOf(rule, depth);
  return rule.id === 'ordinary' ? `${many(mul)} multiplications` : `${many(mul)} multiplications in place of ${many(plain.mul)}, or ${percent(mul / plain.mul)}`;
}
export function additionWords(rule: Rule, depth: number): string {
  const { mul, add, plain } = costOf(rule, depth);
  const all = many(plain.mul + plain.add);
  return rule.id === 'ordinary' ? `With additions: ${all} steps` : `With additions: ${many(mul + add)} steps against ${all}`;
}
export const ADDITIONS: Record<Rule['id'], string> = {
  ordinary: 'The ordinary way needs few additions: four of quarters at every burst.',
  strassen: 'Strassen’s way adds quarters 18 times at every burst, the ordinary way 4 times. Cut down to single numbers, it saves steps only from 1,024 rows on. Real programs stop cutting sooner.',
  laderman: `This scheme adds or subtracts blocks ${RULES.laderman.additions} times at every burst, where the ordinary way needs 18. On small tables that costs more than it saves.`,
};

/** About a spark that was tapped */
export const sparkWords = (rule: Rule, depth: number, spark: number): string =>
  `This is spark ${many(spark + 1)} of ${many(costOf(rule, depth).mul)}. It is one multiplication of two numbers. Below is the product it took at each burst.`;
export const routeWords = (rule: Rule, depth: number, spark: number): string[] => routeOf(rule, depth, spark).map((k, j) => `Burst ${j + 1}, product ${k + 1}:  ${formulaOf(rule, k)}`);
export const ROUTE_NOTE = 'A and B are the two tables that this burst was given.';

const WHERE = [['top left', 'top right', 'bottom left', 'bottom right'], ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right']];
export const quarterWords = (rule: Rule, c: number): string => `${WHERE[rule.side - 2][c][0].toUpperCase()}${WHERE[rule.side - 2][c].slice(1)} = ${answerOf(rule, c)}`;
export const GATHER = 'Now backwards. Each burst folds into one star again, and its products are added up with plus and minus signs.';
export const PARTS = (rule: Rule) => `${rule.side === 2 ? (rule.id === 'ordinary' ? 'Eight' : 'Seven') : 'Twenty-three'} products are left. Adding and subtracting them gives the ${rule.side === 2 ? 'four quarters' : 'nine blocks'} of the answer.`;
export const checkWords = (agree: number, all: number, first: number) =>
  `${agree === all ? 'All' : 'Only'} ${many(agree === all ? all : agree)} numbers of the answer agree with the ordinary sum of rows and columns. The first one is ${many(first).replace('-', '−')} both ways.`;
