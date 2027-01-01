import { GEV_PER_FM_IN_NEWTONS, pairEnergy, STRING_TENSION } from '@/lib/yang-mills/strings';
import { spacingFm } from '@/lib/yang-mills/status';
import { FLOW_TIMES, flowReach, type Lump } from '@/lib/yang-mills/lamp';

/** When each part of the opening begins, in seconds */
export const TIMES = { on: 5.6, smooth: 12, see: 18.6, riddle: 27, why: 32.8, stand: 38.4, over: 45.5 };

const INVITE = 'Drag to turn the lamp. Tap a lump to learn its twist and its size. The slider smooths the field.';
export const OPENING: [number, string][] = [
  [0.4, 'Take everything out of a box: the air, the light, every last atom. Is it empty now?'],
  [TIMES.on, 'In the theory of Yang and Mills, a field is still there, and it seethes. A field of this kind holds every atomic nucleus together.'],
  [TIMES.smooth, 'A computer worked this one out, point by point. Smooth away the finest ripples, step by step, and large shapes come out.'],
  [TIMES.see, 'Lumps of energy swell, merge, split and vanish. Amber lumps twist to the left and blue ones to the right. All this is in empty space.'],
  [TIMES.riddle, 'Waves in this field have no mass by themselves. Yet in every calculation its particles have one, and there is a least mass.'],
  [TIMES.why, 'Nobody has proved that it must be so. It is one of the seven Millennium problems, with a prize of a million dollars.'],
  [TIMES.stand, 'In October 2026 a proof was announced that the theory exists. One group of experts accepts it. It leaves the least mass open.'],
  [TIMES.over, INVITE],
];
export const REPLIES = [INVITE];
export const LABEL = 'A room at dusk with rain on the window. On a wooden table stands a tall lamp of blown glass, and in it float glowing lumps, amber and blue, which slowly rise, merge and part. '
  + 'They are lumps in the field of empty space, from a calculation of Yang and Mills’s theory. '
  + 'Arrow keys turn the lamp and tilt the view. Enter describes the lump in the middle of the lamp. Plus and minus smooth the field more or less. '
  + 'Buttons show twist or energy, put two quarks in the lamp, scramble every frame, change the coupling and make a new lamp.';

/** For a picture that does not move */
export const STILL = 'This is empty space, calculated from the theory of Yang and Mills. Amber lumps of the field twist to the left, blue ones to the right. Tap one.';

export const COUPLINGS = [{ beta: 2.3, name: 'strong' }, { beta: 2.4, name: 'middle' }, { beta: 2.5, name: 'weak' }] as const;
const fm = (v: number) => `${v.toFixed(v < 0.095 ? 2 : 1)} fm`;
const spacing = (beta: number) => spacingFm(2, beta).fm;

export const boxWords = (beta: number, dims: readonly number[]) => `Box ${fm(spacing(beta) * dims[0])} wide and ${fm(spacing(beta) * dims[2])} high. An fm is a millionth of a billionth of a metre`;
export const smoothName = (stage: number, beta: number) => (stage === 0 ? 'Raw' : `Smoothed over ${fm(flowReach(FLOW_TIMES[stage]) * spacing(beta))}`);
const signed = (v: number, digits = 1) => `${v < 0 && +v.toFixed(digits) !== 0 ? '−' : '+'}${Math.abs(v).toFixed(digits)}`;
export const totals = (action: number, charge: number) => `Energy ${action.toFixed(action < 100 ? 0 : 0)}, left minus right twist ${signed(charge)}`;
export const smoothSay = (stage: number) => [
  'The raw field, with ripples of every size down to the spacing of the grid.',
  'The finest ripples have gone, and most of the energy went with them.',
  'Lumps begin to stand out from the glitter.',
  'Each step lowers the energy. What is left is smoother.',
  'Larger lumps, each of them twisting one way.',
  'Only a few calm lumps are left. Their twist is hard to smooth away.',
][stage];

export function lumpSay({ charge, radius }: Lump, beta: number, stage: number): string {
  const across = 2 * radius * spacing(beta);
  const way = charge > 0 ? 'Amber, so it twists to the left' : 'Blue, so it twists to the right';
  if (stage < 2) return `A grain of the raw field. ${way}. Smooth the field, and lumps come out.`;
  const proton = across / 1.68;
  const part = proton < 0.11 ? 'about a tenth' : proton < 0.145 ? 'about an eighth' : proton < 0.18 ? 'about a sixth' : proton < 0.22 ? 'about a fifth' : proton < 0.29 ? 'about a quarter' : proton < 0.42 ? 'about a third' : proton < 0.6 ? 'about half' : proton < 0.85 ? 'about three quarters' : 'about as wide';
  const sum = Math.abs(charge) < 0.1 ? 'Its twist is less than a tenth of a turn' : `Its twist adds up to ${signed(charge)}`;
  return `${way}. ${sum}, and it is some ${fm(across)} across, ${part}${part.endsWith('wide') ? ' as' : ' of'} a proton.`;
}
export const MISSED = 'The field is weak here. Tap one of the glowing lumps.';
export const ENERGY_SAY = 'Now the glow shows energy, whichever way it twists. Most of the strong lumps are in the same places.';
export const TWIST_SAY = 'Amber twists to the left and blue to the right. In a mirror the two would change places.';
export const QUARK_SAY = 'Two quarks, drawn in. Between them the field holds a tube. Pull them apart, and far out it pulls just as hard.';
export const QUARK_RANGE = [0.4, 2] as const;
export function quarkWords(r: number): [string, string] {
  const tonnes = (STRING_TENSION * GEV_PER_FM_IN_NEWTONS) / 9806.65;
  return [`Quarks ${r.toFixed(1)} fm apart`, `Far apart, the pull is about ${Math.round(tonnes)} tonnes. Energy since ${QUARK_RANGE[0]} fm: ${(pairEnergy('heavy', r) - pairEnergy('heavy', QUARK_RANGE[0])).toFixed(1)} GeV`];
}
export const SCRAMBLING = 'At every point of the grid the frame is being turned at random…';
export function scrambledSay(links: number, most: number): string {
  const power = Math.floor(Math.log10(Math.max(most, 1e-17)));
  const few = power <= -12 ? 'a million millionth' : 'a thousand millionth';
  return `All ${links.toLocaleString('en')} arrows of the field have changed. Its energy and twist have not, to within less than ${few}.`;
}
export const WORKING = (done: number) => `Working out a new field: ${Math.round(done * 100)}%`;
export const madeSay = (beta: number, dims: readonly number[]) => `A new field, from a new random start. Its box is ${fm(spacing(beta) * dims[0])} wide.`;
export const coupleSay = (beta: number) => (beta > 2.45 ? 'A weaker coupling makes a finer grid, so the lamp holds a smaller piece of space.' : beta < 2.35 ? 'A stronger coupling makes a coarser grid, so the lamp holds a larger piece of space.' : 'Back to the middle coupling.');
export const FAILED = 'This browser could not work out a new field. The one in the lamp stays.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'One field of Yang and Mills’s theory in empty space. It lives on a grid of 12 by 12 by 24 points, with 24 steps of time, after Kenneth Wilson’s method of 1974. It was drawn at random with the weight that the theory gives it, and picked from 32 such fields because the lamp is never empty. When you turn the frames, your device works the field out again, and its rounding can lead to another field of the same kind.'],
  ['Time in the lamp', 'The lamp runs through the fourth direction of the grid. This is imaginary time, which physicists use for calculating. It is one sample of a history, and nobody could watch it happen. The slow rise is added for the lamp. The grid closes on itself in every direction, so the lamp never ends.'],
  ['Smoothing', 'The field slides down the slope of its energy, by what is called the gradient flow. Every position of the slider is a stage that was calculated. Energy is counted in units of one instanton, the smoothest lump with one whole twist.'],
  ['Two colours', 'Amber is positive topological charge, here called left, and blue is negative. Which one is called left is a convention. The glow is drawn where the twist is strongest, at about one point in eight. That measure is taken afresh at each stage of smoothing. The lumps are rounded off where they would meet the glass.'],
  ['Between the points', 'A smooth curve is laid through the calculated values. In the raw field each speck is one point of the grid. A lump is as wide as the part of it with more than a quarter of its greatest twist, in all four directions.'],
  ['What is simpler here', 'This theory has two kinds of charge, called colours, and the strong force has three. There are no quarks in the calculation. The box is about as wide as a proton. The two quarks and their tube are a drawing, to the scale of the box. Their energy is the formula from the lesson on confinement.'],
  ['The mass gap', 'Waves of this field have no mass in the equations, and a mass may not be written in. In simulations the lightest particle made of the field, a glueball, always has one. For three colours it is about 1.7 GeV, more than a proton. This lamp does not measure it, and a lump is not a glueball.'],
  ['Where it stands', 'As of 18 December 2026 the Clay Institute lists the problem as unsolved. OpenAI announced a machine-checked proof on 26 October that the theory exists. On 10 November a group chaired by David Gross judged that it constructs such a theory, and that it proves neither a mass gap nor that the limit is unique. No journal had reported refereeing it.'],
];
