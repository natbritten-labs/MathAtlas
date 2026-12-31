import { type Vec2, vec2 } from '@/lib/mechanics/vec';

/** Length of the wire, m, and the time of one swing, s */
export const LENGTH = 25;
export const PERIOD = 2 * Math.PI * Math.sqrt(LENGTH / 9.80665);
const RATE = (2 * Math.PI) / PERIOD;

/** Swings along the Y for each swing across it: exactly 1, 2 or 3/2 would draw one closed curve, so two are a little off */
export const WIRES = [
  { ratio: 1, name: 'Single wire' },
  { ratio: 2.008, name: 'Y-shaped, 2 to 1' },
  { ratio: 1.504, name: 'Y-shaped, 3 to 2' },
] as const;

/** Degrees the floor turns in one swing. When it turns fast, you ride on it, or you would only see a blur. */
export const FLOORS = [
  { degrees: 0, ride: false, name: 'Floor still' },
  { degrees: 8, ride: false, name: 'Floor turning' },
  { degrees: 33, ride: true, name: 'Floor turning fast' },
] as const;

export interface Figure {
  wire: number;
  floor: number;
  from: Vec2;
  /** The push, m/s */
  push: Vec2;
  words: string;
}

/** What the room draws when it is left alone, and when the floor is tapped */
export const FIGURES: Figure[] = [
  {
    wire: 0, floor: 1, from: vec2(-1, 0), push: vec2(0, 0.24 * RATE),
    words: 'One wire, and the floor turns 8° in every swing. The bob keeps swinging the same way, so its lines fan out into a rosette.',
  },
  {
    wire: 0, floor: 2, from: vec2(-1, 0), push: vec2(0, 0.3 * RATE),
    words: 'The floor turns faster now, 33° in every swing, and you ride round with it. Eleven petals come out.',
  },
  {
    wire: 1, floor: 0, from: vec2(0.62, 0.72), push: vec2(0.62 * 2 * RATE * 0.72, -0.3 * RATE),
    words: 'The floor is still. The wire is now a Y, so the bob swings twice along it for each swing across. These are Lissajous figures.',
  },
  {
    wire: 0, floor: 1, from: vec2(0, 1), push: vec2(0.52 * RATE, 0),
    words: 'A single wire again, and a harder push sideways. The ellipses are wider, and leave an open eye in the middle.',
  },
  {
    wire: 2, floor: 0, from: vec2(0.78, 0.78), push: vec2(0.4 * 1.5 * RATE, -0.3 * RATE),
    words: 'With a longer tail on the Y, the bob makes three swings along it for every two across.',
  },
];
