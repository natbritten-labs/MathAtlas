import { apart, FLASHES, flash, type Way } from '@/lib/codes/photograph';
import { MARS } from '@/lib/codes/mars';

/** The share of flashes that come out wrong in the opening */
export const FIRST_NOISE = 0.12;
/** When the camera leaves the craft, when the bare picture is sent, and when the coded one is, in seconds */
export const LEAVE = 5.6, BARE = 13.6, CODED = 24;
/** When the opening is over */
export const DONE = 39.5;
export const INVITE = 'Drag to turn the noise up or down. Tap a lamp to see the flashes that set it.';
export const OPENING: [number, string][] = [
  [0.6, 'A small spacecraft circles Mars. It sends its photographs home as flashes, and each flash is one bit.'],
  [6.8, 'Home is far away, and the flashes arrive faint. Noise turns some of them into the wrong kind, shown in red.'],
  [BARE + 0.4, 'On the ground, 6,912 lamps wait, one for each dot. Six flashes set each lamp, and about one flash in eight is wrong.'],
  [CODED - 0.4, 'Now each dot goes as 32 flashes, in one of 64 patterns. Any two of the patterns differ in at least 16 places.'],
  [CODED + 7.6, 'The noise is as strong as before. The nearest pattern is still nearly always the right one, and a volcano on Mars appears.'],
  [DONE, INVITE],
];

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const count = (n: number) => NUMBERS[n] ?? String(n);
const whole = (n: number) => n.toLocaleString('en-GB');

export const NAMES: Record<Way, string> = { plain: 'No code', repeat: 'Repeat five times', code: '64 patterns' };

/** What a choice of sending costs */
export const COSTS: Record<Way, string> = {
  plain: 'Six flashes for each lamp, one for each bit of its brightness. A single wrong flash makes the lamp wrong.',
  repeat: 'The same six bits sent five times over, so 30 flashes for each lamp. For each bit, the majority decides.',
  code: '32 flashes for each lamp, as bright as before, so over five times the energy. Repeating costs nearly as much and repairs less.',
};

export const BROKEN = 'With this much noise, the nearest pattern is often not the one that was sent. The picture breaks up, code and all.';

/** How to read the noise, and how many lamps it spoils */
export const noiseLine = (p: number) => `${Math.round(p * 100)} in 100 flashes wrong`;
export const wrongLine = (way: Way, wrong: Record<Way, number>) =>
  way === 'plain' ? `${whole(wrong.plain)} of 6,912 lamps wrong` : `${whole(wrong[way])} of 6,912 lamps wrong, against ${whole(wrong.plain)} with no code`;

/** The story of one lamp */
export function story(dot: number, way: Way, received: ArrayLike<number>, grey: number): string {
  const sent = MARS[dot];
  const n = FLASHES[way];
  const wrong = apart(received, sent, way);
  const right = grey === sent;
  const start = `${count(wrong)} of its ${n === 6 ? 'six' : n} flashes ${wrong < 2 ? 'was' : 'were'} read wrongly.`;
  if (way === 'plain') return `${start} ${right ? 'The lamp is right, though nothing in the six flashes could tell you so.' : 'Nothing in the flashes shows it, so the lamp is wrong.'}`;
  if (way === 'repeat') return `${start} Each bit came five times, and ${right ? 'every majority is right, so the lamp is too.' : 'at least one majority is wrong, so the lamp is too.'}`;
  if (!wrong) return 'All 32 of its flashes were read rightly, so what arrived is exactly one of the 64 patterns.';
  const places = (k: number) => `${k} ${k === 1 ? 'place' : 'places'}`;
  const away = apart(received, grey, way);
  let next = 32;
  for (let g = 0; g < 64; g++) if (g !== grey) next = Math.min(next, apart(received, g, way));
  if (right && next === away) return `${start} Two patterns are now equally near, ${places(away)} away. The receiver had to pick one, and was lucky.`;
  if (right) return `${start} What arrived differs from the right pattern in ${places(away)}, and from every other in at least ${next}.`;
  if (next === away) return `${start} Two patterns are now equally near, ${places(away)} away. The receiver had to pick one, and it picked wrongly.`;
  return `${start} The right pattern is ${places(wrong)} away, and a wrong one only ${away}, so the lamp is wrong.`;
}

/** The three little pictures of a lamp's flashes */
export const rowsOf = (dot: number, way: Way, received: ArrayLike<number>, grey: number) => {
  const all = Array.from({ length: FLASHES[way] }, (_, j) => j);
  return {
    sent: all.map((j) => flash(MARS[dot], way, j)),
    received: all.map((j) => received[j]),
    read: all.map((j) => flash(grey, way, j)),
  };
};
