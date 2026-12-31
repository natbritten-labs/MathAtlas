import { ANTIHYDRA_CODE, CHAMPIONS } from '@/lib/collatz/turing';
import type { Pace } from '@/lib/computation/lamps';

/** When each part of the opening begins, in seconds */
export const TIMES = { rules: 7, trail: 15, ask: 21.5, turing: 29.5, stop: 37.5, over: 47 };
/** Steps we take with a machine that does not stop: as many as the five-rule champion takes */
export const LONG = 47_176_870;

export interface Machine {
  id: string; name: string; code: string; pace: Pace;
  /** Steps to work out ahead */
  most: number;
  about: string;
  /** The last journey along the row, in steps, which we follow at its own pace */
  coda?: number;
  /** It is back where it began after this many steps */
  period?: number;
}
const champion = (id: string) => CHAMPIONS.find((c) => c.id === id)!.code;

export const MACHINES: Machine[] = [
  { id: '2', name: '2 rules', code: champion('bb2'), pace: 'each', most: 1000, about: 'Two rules. It stops at step 6. No machine with two rules that stops runs longer.' },
  { id: '3', name: '3 rules', code: champion('bb3'), pace: 'each', most: 1000, about: 'Three rules. It stops at step 21, the most for three. Another machine leaves one more lamp lit, but stops sooner.' },
  { id: '4', name: '4 rules', code: champion('bb4'), pace: 'each', most: 1000, about: 'Four rules. It stops at step 107, the most for four, with 13 lamps lit.' },
  { id: '5', name: '5 rules', code: champion('bb5'), pace: 'turns', most: 5e7, coda: 11_988, about: 'Five rules. It stops at step 47,176,870. No machine with five rules that stops runs longer.' },
  { id: 'loop', name: 'A loop', code: '1RB1LB_0LC0RB_0RA0LD_1LA---', pace: 'each', most: 1000, period: 38, about: 'Every 38 steps this machine is back where it began, with every lamp dark. So it can never stop.' },
  { id: 'open', name: 'Unknown', code: ANTIHYDRA_CODE, pace: 'turns', most: LONG, about: 'Six rules. This machine is called Antihydra, and nobody knows whether it ever stops.' },
];
export const FIVE = MACHINES.findIndex((m) => m.id === '5');

export const INVITE = 'Drag left or right to move through its history. Tap a line of light to go to that moment.';

export const OPENING: [number, string][] = [
  [0.8, 'An endless row of lamps, all dark. A small machine stands at one of them, and can see only that one.'],
  [TIMES.rules, 'It has five rules. Each says, for a dark lamp and for a lit one: light it or put it out, step left or right, and which rule comes next.'],
  [TIMES.trail, 'Behind it, earlier moments of the row stay on the water as lines of light.'],
  [TIMES.ask, 'Whatever a computer can work out, a machine like this can too, given the right rules, time and lamps.'],
  [TIMES.turing, 'Will it ever stop? No method can answer that for every machine. Alan Turing proved this in 1936.'],
  [TIMES.stop, 'This one does stop, at step 47,176,870. In 2024 a proof was completed that no machine with five rules that stops runs longer.'],
  [TIMES.over, INVITE],
];

const many = (n: number) => Math.round(n).toLocaleString('en');
const lamps = (n: number) => (n === 1 ? '1 lamp lit' : `${many(n)} lamps lit`);
export const counted = (step: number, lit: number, stopped: boolean) => `Step ${many(step)}${stopped ? ': it has stopped.' : '.'} ${lamps(lit)}.`;
export const stillRunning = (step: number) => `Still running after ${many(step)} steps. That does not tell us whether it stops.`;
export const moment = (step: number, lit: number) => `This line is the row after ${many(step)} steps, with ${lamps(lit)}.`;
const LETTERS = 'ABCDEF';
export const doing = (rule: number, lit: number, write: number, move: number, next: number) =>
  `Rule ${LETTERS[rule]}, ${lit ? 'lit' : 'dark'} lamp: ${write === lit ? `leave it ${lit ? 'lit' : 'dark'}` : write ? 'light it' : 'put it out'}, step ${move < 0 ? 'left' : 'right'}, then ${next < 0 ? 'stop' : `use rule ${LETTERS[next]}`}.`;
export const ENDED = 'It has stopped, and will not move again. Drag right to go back through its history.';

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'Line n is the row when the machine first turned round after n × n steps. So line 100 is from soon after step 10,000. The pattern is 6,868 such lines, side by side.',
  'A lamp shines most when the machine has just passed it, and cools. So the edges where it turned round are bright. Older lines go from gold through rose to violet.',
  'Heiner Marxen and Jürgen Buntrock found this machine in 1989. It leaves 4,098 lamps lit. The step on which it stops is counted.',
  'The proof that no such machine runs longer was made by the bbchallenge collaboration, and was checked by the proof assistant Coq.',
  'This is a Turing machine. Each of its rules is usually called a state. That such machines can do every mechanical calculation is the Church–Turing thesis, which cannot be proved.',
  'Your own device has just worked out every step. The machine is drawn far too large, and at speed you see it in flashes, thousands of steps apart.',
];
