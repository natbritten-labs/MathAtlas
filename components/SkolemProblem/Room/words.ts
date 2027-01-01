import { NEAR_MISS } from '@/lib/skolem/leaps';
import type { RuleId } from '@/lib/skolem/school';
import { STATEMENTS_ARCHIVE, STATUS_DATE, TIMELINE } from '@/lib/skolem/status';

const monthOf = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
/** When the theorem that zeros come as strays and chains was first proved */
const SKOLEM = TIMELINE.find((e) => e.who === 'Skolem')!.year;

export const whole = (x: number) => x.toLocaleString('en-GB');
const signed = (x: number) => (x < 0 ? `−${-x}` : `${x}`);

/** When each part of the opening begins, in seconds */
export const TIMES = { school: 6.6, rule: 13.4, run: 20.6, past: 26.6, rise: 33.2, chain: 33.8, state: 41.2, over: 47.6 };

export const INVITE = 'Tap a dolphin for its number. Drag to run along the line, and up or down to rise or dive.';

/** On a phone, a finger that moves up or down scrolls the page */
export const INVITE_SMALL = 'Tap a dolphin for its number. Drag sideways to run along the line, or choose another rule below.';

/** For a picture that does not move, which opens on the finished line */
export const STILL = 'Each dolphin is a number made by one fixed rule. Above zero it leaps, below zero it swims under water, and a ring of light marks an exact zero. Tap one.';

export const opening: [number, string][] = [
  [0.5, 'Here is a way to make numbers without end. Start with a few, then always make the next one by the same simple rule. Will one of them ever be zero?'],
  [TIMES.school, 'Give each number a dolphin. Above zero, it is in the air. Below zero, it is under water. The surface is zero.'],
  [TIMES.rule, 'Start with 0, 0, 1. Next comes twice the last, minus four times the one before, plus four times the one before that. A ring of light marks each exact zero.'],
  [TIMES.run, 'The numbers soon grow enormous, so each height shows how big a number is for its place in the line. Many come close to the surface. Place 52 is exactly zero.'],
  [TIMES.past, 'After that, no more. For this rule it is proved. But a search alone could never tell you, because the very next number might be the one.'],
  [TIMES.chain, `Another rule, with a zero at every fourth place for ever. In ${SKOLEM} Skolem proved that zeros only come as regular chains like this, and a limited number of strays.`],
  [TIMES.state, `For rules that look back five numbers or more, no published method always finds the strays. In ${monthOf(STATEMENTS_ARCHIVE.announced)} came a proof that it can be done for every rule. A computer has checked it, and it is not yet refereed.`],
  [TIMES.over, INVITE],
];

export const NAMES: Record<RuleId, string> = { berstel: 'Six zeros', fourth: 'Every fourth', both: 'Strays and a chain', lucas: 'No zero', five: 'Five back' };

export const ABOUT: Record<RuleId, string> = {
  berstel: 'Berstel’s sequence. It has zeros at places 0, 1, 4, 6, 13 and 52, and it is proved that there are no others. No rule that looks back three numbers has more, unless it has a whole chain.',
  fourth: 'Twice the last number, minus twice the one before. Four places on, every number is −4 times what it was, so the zeros come back at every fourth place for ever.',
  both: 'Every second dolphin is exactly zero for ever. Between them swims Berstel’s sequence, with six more zeros: the strays.',
  lucas: 'The Lucas numbers, 2, 1, 3, 4, 7, 11, each the sum of the two before. Divide them by 5 and the remainders go round 2, 1, 3, 4 and never reach 0. So none of them is zero.',
  five: `This rule looks back five numbers. It has eight zeros, the last at place 21, and for this one it is proved that there are no more. As of ${monthOf(STATUS_DATE)}, no published method is sure to work for every rule of this length.`,
};

/** The rule, spelled out */
export function ruleText(coeffs: readonly number[]): string {
  const parts = coeffs.flatMap((a, i) => (a === 0 ? [] : [[a, `${Math.abs(a)} × (${i + 1} back)`] as const]));
  if (!parts.length) return 'Next = 0';
  return `Next = ${parts.map(([a, t], i) => (i ? `${a < 0 ? ' − ' : ' + '}${t}` : `${a < 0 ? '−' : ''}${t}`)).join('')}`;
}
export const startText = (init: readonly number[]) => `Start ${init.map(signed).join(', ')}`;

export function zerosText(strays: readonly number[], chain: { from: number; step: number }[], checked: number, known: boolean): string {
  const few = strays.length > 9 ? `${strays.slice(0, 9).map(whole).join(', ')}, …` : strays.map(whole).join(', ');
  const chains = chain.length === 1
    ? (chain[0].step === 1 ? `every place from ${whole(chain[0].from)} on` : `every ${{ 2: 'second', 3: 'third', 4: 'fourth' }[chain[0].step] ?? `${chain[0].step}th`} place from ${whole(chain[0].from)}`)
    : chain.length ? `${chain.length} regular chains` : '';
  const found = [few, chains].filter(Boolean).join(', and ');
  const reach = known ? 'No others, and that is proved' : `Checked to place ${whole(checked)}`;
  return `${found ? `Zeros: ${found}` : known ? 'No zeros' : 'No zero yet'}. ${reach}.`;
}

/** What tapping a dolphin says */
export function met(n: number, sign: -1 | 0 | 1, value: string, share: number, chained: boolean): string {
  const where = `Place ${whole(n)}`;
  if (sign === 0) return chained ? `${where} is exactly zero, one of a chain that never ends.` : `${where} is exactly zero. It lies at the surface, in a ring of light.`;
  const side = sign > 0 ? 'above zero, so this dolphin is in the air' : 'below zero, so this dolphin is under water';
  const size = share < NEAR_MISS ? ' For its place that is very small, a near miss, but it is not zero.' : '';
  return `${where} holds ${value}. It is ${side}.${size}`;
}

export const placed = (n: number, value: string, sign: number) => `place ${whole(n)}: ${sign === 0 ? 'zero' : value}`;
export const NO_MORE = (known: boolean, after: number | undefined, checked: number) => (known
  ? after === undefined ? 'This rule gives no zero at all, and that is proved.' : `There is no zero after place ${whole(after)}. For this rule that is proved.`
  : `No other zero up to place ${whole(checked)}. That does not prove there is none further on.`);
export const MISSED = (n: number, share: number) => `Place ${whole(n)} comes close. Its number is only about ${percent(share)} of the largest usual size here, but it is not zero, so there is daylight between it and the surface.`;
const percent = (share: number) => (share >= 0.001 ? `${(share * 100).toPrecision(2)}%` : `one part in ${whole(Number((1 / share).toPrecision(1)))}`);
export const CHANGED = 'You changed the rule, and every dolphin after the start has a new number. Sign and zeros are worked out exactly in whole numbers.';
export const DIVED = 'Under the surface swim the numbers below zero, and the deepest are the largest for their place.';
export const SURFACED = 'Back at the surface. The line goes on without end, far past the horizon.';
export const TOO_FAR = (last: number) => `Type a whole number from 0 to ${whole(last)}.`;
