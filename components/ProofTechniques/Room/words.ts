import type { ClaimId } from '@/lib/proofs/dominoes';

/** When each part of the opening begins, in seconds */
export const TIMES = { lay: 2.6, check: 9.6, step: 17, stand: 25.5, push: 33, proof: 40.5, over: 48.5 };

export const INVITE = 'Tap a standing domino to push it. Take an L away or widen the gap, and see where the wave stops.';
export const OPENING: [number, string][] = [
  [0.4, 'Add up the odd numbers, starting from 1. With dominoes you can see it: the total always seems to be a square.'],
  [TIMES.check, '16 is a square, and so is 25. But some patterns hold forty times and then fail. Checking cases is not yet a proof.'],
  [TIMES.step, 'So look at one step. Round a 5 by 5 square goes an L of 5, and 5, and 1 for the corner. That is 11, the next odd number.'],
  [TIMES.stand, 'The same is true round every square. Now stand the Ls on end, each close enough to knock over the next.'],
  [TIMES.push, 'Push the first one. It falls, and every L that falls brings down the next.'],
  [TIMES.proof, 'This is a proof by induction. The first case is true, and each case makes the next one true. So they are all true.'],
  [TIMES.over, INVITE],
];
/** For a picture that does not move */
export const STILL = 'The first L falls, and each one brings down the next. So the odd numbers always add up to a square. That is a proof by induction.';

export const GAPS = [
  { name: 'Close', pitch: 1 },
  { name: 'Wider', pitch: 1.03 },
  { name: 'Too wide', pitch: 1.16 },
] as const;
export const CLAIM_NAMES: [ClaimId, string][] = [['odds', '1 + 3 + 5 + …'], ['naturals', '1 + 2 + 3 + …'], ['base-fails', 'A false claim']];

const many = (n: number) => n.toLocaleString('en');
export const rowName = (claim: ClaimId, n: number) => `${claim === 'odds' ? 'L' : 'Row'} ${many(n)}`;

/** The sum written out, as far as there is room */
function sumOf(terms: (n: number) => number, n: number): string {
  if (n <= 4) return Array.from({ length: n }, (_, i) => many(terms(i + 1))).join(' + ');
  return `${terms(1)} + ${terms(2)} + ${terms(3)} + … + ${many(terms(n))}`;
}

/** The figures for the first n rows: the sum as it was counted, and what the claim says it should be */
export function figures(claim: ClaimId, n: number, tally: { size(row: number): number; total(rows: number): number }): [string, string] {
  if (n < 1) return ['', ''];
  const total = tally.total(n);
  const sum = `${sumOf((k) => tally.size(k - 1), n)}${n > 1 ? ` = ${many(total)}` : ''}`;
  if (claim === 'odds') return [sum, `${many(total)} = ${many(n)} × ${many(n)}`];
  if (claim === 'naturals') return [sum, `${many(total)} = ${many(n)} × ${many(n + 1)} ÷ 2`];
  return [sum, `The claim says ${many(n)} × ${many(n + 1)} ÷ 2 + ½ = ${many(total)}½`];
}

export const pushedSay = (claim: ClaimId, from: number, to: number | null, missing: boolean): string => {
  const it = claim === 'odds' ? 'L' : 'row';
  if (to === null) {
    return from === 1
      ? `The first ${it} falls, and every one after it. Nothing is left out.`
      : `Everything from ${rowName(claim, from)} on falls. The ${from === 2 ? `first ${it} still stands` : `first ${many(from - 1)} still stand`}, so the proof holds only from ${many(from)} on.`;
  }
  if (!missing) return `${rowName(claim, from)} falls, but it does not reach the next one. The first case is true and the step fails, so nothing more is proved.`;
  // `to` counts from 0, and names the missing one
  return `The wave stops at ${rowName(claim, to + 1)}, which is not there to pass it on. One missing step, and nothing after it is proved.`;
};
export const AHEAD = (claim: ClaimId, n: number) => `${rowName(claim, n)} falls before the wave gets there. That alone would prove the cases from ${many(n)} on, and the wave behind it fills in the rest.`;
export const falseSay = (from: number) => (from === 1
  ? 'The claim says that the first row makes 1½. It makes 1, so the first domino does not fall. The step is sound, and nothing is proved.'
  : `If row ${many(from)} were right, row ${many(from + 1)} would be too. But it is half a domino out, like every row, so nothing falls.`);
export const TAKEN = (claim: ClaimId, n: number) => `${rowName(claim, n)} is gone. ${n > 1 ? 'Now push the first one.' : 'Now there is no first case to push.'}`;
export const TAKE = 'Tap the one you want to take away.';
export const ALREADY = (claim: ClaimId, n: number) => `${rowName(claim, n)} has already fallen. Set them up again to push somewhere else.`;
export const RISEN = 'All of them stand again. Tap one to push it.';
export const GAP_SAY = [
  'The gap is 45 millimetres and a domino is 49 tall, so each one reaches the next.',
  'A gap of 47 millimetres, and each domino still reaches the next, a little later. Push the first one.',
  'Now the gap is 53 millimetres, more than a domino is tall. Push the first one.',
] as const;
export const CLAIM_SAY: Record<ClaimId, string> = {
  odds: INVITE,
  naturals: 'Another claim: 1 + 2 + 3 and so on up to n is always half of n times n + 1. Row by row it makes a triangle. Push the first one.',
  'base-fails': 'A false claim: 1 + 2 + 3 and so on up to n is n times n + 1, halved, and then ½ more. Each case would give the next. Push the first one.',
};

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The proof', 'If the first n odd numbers add up to n × n, then one more L, with n dominoes along each side and 1 in the corner, makes (n + 1) × (n + 1). The first L is a single domino, and 1 is 1 × 1. Those two facts cover every whole number.'],
  ['The picture of it', 'A domino that falls is a case that is proved. The dominoes are an image of the proof: the real step is the counting, not the push. A floor can hold only so many, but the proof has no last case.'],
  ['The count', 'The sums are added up from the dominoes laid out on the floor, with whole numbers. The gold rows are every tenth one.'],
  ['The corner', 'A domino falls in one direction, and an L grows in two. So the corner piece is a square tile that stands on one point, with that point cut flat, and falls along the diagonal. Its own two neighbours push it, and its two wings push the ends of the next L.'],
  ['The fall', 'Each domino is a stiff slab, 49 millimetres tall and 5 thick, that turns about its lower edge. Blows do not bounce, and nothing rubs or slides. The wave then runs at 1.03 metres a second. The same calculation matches the speeds that J. M. J. van Leeuwen published for this model. Real dominoes rub, and are slower.'],
  ['Time', 'The wave sets off at about half of its real speed, and in the opening it reaches all of it while you look down from high up. Later the picture goes along with it in slow motion, at about a ninth.'],
  ['A false claim', 'The lesson on induction has one where the step is sound and the first case is false. Here the first domino rocks and stands still. With the wide gap it is the other way about: the first falls, and the step fails.'],
];
