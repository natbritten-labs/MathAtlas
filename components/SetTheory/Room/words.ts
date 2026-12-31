import { nameOf, numberOf, type Gate } from '@/lib/set-theory/gates';
import { ROW } from './path';

/** When each part of the opening begins, in seconds */
export const TIMES = { crowd: 6.8, fits: 11.6, omega: 17, back: 22.4, on: 28.6, rise: 34, pairs: 41, over: 48 };

export const INVITE = 'Tap a gate for its number. Drag to look round. Go closer to ω² for as long as you like.';

export const OPENING: [number, string][] = [
  [0.5, 'This path has a gate for every whole number: 0, 1, 2, 3 and so on. There is no last one.'],
  [TIMES.crowd, 'But each gap is nine tenths of the one before, so the gates crowd together.'],
  [TIMES.fits, `The gaps add up to only ${Math.round(ROW)} metres. The row has no last gate, yet you can walk past all of it.`],
  [TIMES.omega, 'Now every whole number is behind you. The black gate that follows is ω, or omega, the first infinite number.'],
  [TIMES.back, 'No gate stands just before ω. Pick any gate you passed: there are still endlessly many between it and ω.'],
  [TIMES.on, 'In 1883 Georg Cantor described how to keep counting: ω + 1, ω + 2, and after another endless row, ω·2.'],
  [TIMES.rise, 'Every endless row leads to a great gate: ω, ω·2, ω·3. These crowd together too, towards ω² at the summit.'],
  [TIMES.pairs, 'Yet there are no more gates here than whole numbers. Each gate can be given its own: 0, 1, 2, 3 and so on.'],
  [TIMES.over, INVITE],
];

export const NOTE = 'Gates too close together to see are left out.';
export const ON_PATH = 'Tap a gate for its number. Drag to look round, or up and down to walk.';
export const ON_PATH_TOUCH = 'Tap a gate for its number, and drag to look round. Walk on to pass the rest of this endless row.';

export function tellGate(gate: Gate): string {
  const name = nameOf(gate);
  const { row, step } = gate;
  if (row === 0 && step === 0) return 'This is gate 0, the first of all. Nothing comes before it.';
  if (step === 0) return `This is ${name}. No gate comes just before it. An endless row leads up to it, and that row has no last gate.`;
  if (row === 1 && step === 1) return 'This is ω + 1, straight after ω. One extra gate at the front of the first row, 1 + ω, would still leave just ω.';
  return `This is ${name}. The gate just before it is ${nameOf({ row, step: step - 1 })}.`;
}
export const SUMMIT = 'This is ω². Every gate on the path comes before it, and no great gate is the last one before it.';
export const PAIRING = 'Each gate gets one whole number and each whole number gets one gate. So in size the two collections are equal.';
export const CLOSER = 'However close you come, the path ahead looks the same. Endlessly many rows are still to come.';

export const tellPairs = (count: number, latest: Gate) => ({ main: `${count.toLocaleString('en-GB')} gate${count === 1 ? '' : 's'} numbered`, below: `Gate ${nameOf(latest)} gets the number ${numberOf(latest).toLocaleString('en-GB')}` });
