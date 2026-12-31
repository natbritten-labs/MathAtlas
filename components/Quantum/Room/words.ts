import { ANSWERS, BEST_ROUNDS, bits } from '@/lib/quantum/register';
import { ICE_KELVIN, PLATES, SPACE_KELVIN } from '@/lib/quantum/refrigerator';

/** When each part of the opening begins, in seconds */
export const TIMES = { down: 5, space: 10.2, chip: 15.4, crystals: 21.4, first: 27.6, more: 34, read: 39.4, over: 44.8 };

export const INVITE = 'Tap a crystal to hide the answer there. Tap a gold plate to see how cold it is. Drag to turn it all.';
/** Guessing one at a time: the average place of the right answer among all of them */
const TRIES = (ANSWERS + 1) / 2;

export const OPENING: [number, string][] = [
  [0.5, 'This is the inside of one kind of quantum computer. Most of it is a refrigerator.'],
  [TIMES.down, 'Each gold plate is colder than the one above. Thin steel cables carry signals down to a chip at the bottom.'],
  [TIMES.space, `Empty space is at about ${SPACE_KELVIN} K, just above absolute zero. The last three plates are colder than that.`],
  [TIMES.chip, 'This is the chip. Its six qubits can each be a mixture of 0 and 1, but reading them gives just one answer.'],
  [TIMES.crystals, `There are ${ANSWERS} possible answers, drawn here as crystals. They picture the calculation and are in no real machine. The longer, the likelier.`],
  [TIMES.first, 'Now a search. The marked crystal is turned over. Then all 64 swing through their average, the ring of light.'],
  [TIMES.more, 'Round after round, the wrong answers shrink and the marked one grows. After six rounds it is 99.7% likely.'],
  [TIMES.read, `Reading the qubits gives one answer. That took six rounds. Guessing one at a time takes about ${Math.floor(TRIES)} tries on average.`],
  [TIMES.over, INVITE],
];

/** Stays in the corner, for those who come after the opening */
export const NOTE = 'The crystals are a picture. No real machine has them.';

export const cold = (kelvin: number) => ({ kelvin: `about ${kelvin} K`, celsius: `−${(ICE_KELVIN - kelvin).toFixed(kelvin < 0.05 ? 2 : kelvin < 0.5 ? 1 : 0)} °C` });
export const percent = (chance: number) => (chance > 0 && chance < 0.001 ? 'under 0.1%' : `${(100 * chance).toFixed(1)}%`);
export const rounds = (n: number) => `${n} round${n === 1 ? '' : 's'}`;

export const tellPlate = (i: number) => {
  const { name, kelvin, purpose } = PLATES[i];
  return `The ${name} is at ${cold(kelvin).kelvin}, or ${cold(kelvin).celsius}. ${purpose}`;
};
export const CABLES = 'These cables carry signals to the qubits. They bend so that the cold, which shrinks them, does not strain their ends.';
export const CHIP = 'The chip holds six qubits, the small crosses. They must be this cold, because warmth would disturb them.';

export const tellHidden = (answer: number) => `The answer is now ${bits(answer)}. The machine can check an answer, but it is not told where the right one is.`;
export const tellReady = (answer: number, chance: number) => `After ${rounds(BEST_ROUNDS)}, reading would give ${bits(answer)} with a chance of ${percent(chance)}. You can read it, or go on too long.`;
export const tellRound = (n: number, before: number, after: number) => (after < before
  ? `Round ${n} is ${n === BEST_ROUNDS + 1 ? 'one too many' : 'too many'}. The chance falls from ${percent(before)} to ${percent(after)}.`
  : `Round ${n}. The chance of the marked answer rises from ${percent(before)} to ${percent(after)}.`);
export const tellRead = (got: number, answer: number, chance: number) => (got === answer
  ? `The reading is ${bits(got)}, the marked answer. The mixture is gone, and reading again would give the same.`
  : `The reading is ${bits(got)}, a wrong answer. It had a chance of ${percent(chance)}. The mixture is gone.`);
export const AGAIN = 'All 64 answers are equally likely again.';
