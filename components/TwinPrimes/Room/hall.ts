import { FACING } from '@/lib/twin-primes/screens';

/**
 * The gallery, in tiles. Every arch is six tiles wide, with a multiple of 6 under its crown, so
 * all twin primes after 3 and 5 stand one on either side of the middle of an arch.
 */
export const HALL = {
  bay: 6, bays: 47,
  middle: 0.5, radius: 7, spring: 6.5,   // the vault
  thick: 0.9, aisle: 3.6,                // the arcade walls, and the walks behind them
  near: 24, far: -258,                   // how much of the gallery is built, before and behind the eye
};
export const LEFT = HALL.middle - HALL.radius;
export const RIGHT = HALL.middle + HALL.radius;

/** The long opening for the sun: half its width */
export const OPENING = 1.5;
/** Half the height and half the width of a window, and half the width of a whole screen */
export const PANE = { along: 0.35, across: 0.50, screen: 1.40 };
/** Numbers the pictures on the graphics card hold: `COUNT` of them, starting `BEFORE` the base */
export const BEFORE = 16;
export const COUNT = 256;

/** How far to the side of the sheet of sunlight a place is */
export const sideOf = (x: number, y: number) => FACING[1] * x - FACING[0] * y;
