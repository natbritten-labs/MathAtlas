import { blackbodyColour } from '@/lib/black-holes/disk';
import { gamma } from './minkowski';
import { brightStars, type SkyStar } from './seeing';

/**
 * What the module's opening scene needs: a flight through an endless hall close to the speed of
 * light. The rays themselves are turned into the hall's frame in the shader, as in `restDirection`.
 */

/** The speeds you can fly at, as parts of the speed of light. The first is a slow drift. */
export const SPEEDS = [0, 0.5, 0.9, 0.99, 0.999] as const;

/** Temperatures in the table of light, evenly spaced in log T. Cooler or hotter bodies get the end values. */
export const LIGHT_MIN_T = 150;
export const LIGHT_MAX_T = 400_000;
export const LIGHT_SIZE = 256;

/** hc/k in nanometre kelvin */
const HC_K = 14_387_769;
const lobe = (x: number, mid: number, below: number, above: number) => Math.exp(-0.5 * ((x - mid) / (x < mid ? below : above)) ** 2);
/** How sensitive the eye is to a wavelength in nm (Wyman, Sloan and Shirley's fit of the CIE 1931 curve) */
const eye = (nm: number) => 0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1);

/** Natural log of how bright a black body at this temperature looks, up to a constant */
export function logBrightness(kelvin: number): number {
  let sum = 0;
  for (let nm = 380; nm <= 780; nm += 5) sum += (eye(nm) * (560 / nm) ** 5) / Math.expm1(HC_K / (nm * kelvin));
  return Math.log(sum);
}

/**
 * Colour and brightness of black bodies, four numbers each: linear red, green and blue with the
 * strongest at 1, then `logBrightness`. Light from a black body arrives as that of a black body at
 * D times the temperature, so this table is all that is needed to shift every colour in the scene.
 */
export function lightTable(): Float32Array {
  const out = new Float32Array(LIGHT_SIZE * 4);
  for (let i = 0; i < LIGHT_SIZE; i++) {
    const kelvin = LIGHT_MIN_T * (LIGHT_MAX_T / LIGHT_MIN_T) ** (i / (LIGHT_SIZE - 1));
    // Outside the range of a screen, take the nearest colour it has
    const rgb = blackbodyColour(kelvin).map((v) => Math.max(0, v));
    const most = Math.max(...rgb);
    out.set([...rgb.map((v) => v / most), logBrightness(kelvin)], 4 * i);
  }
  return out;
}

/** Years to cross so many light years, by the clocks of the hall and by your own */
export function crossing(lightYears: number, beta: number): { theirs: number; yours: number } {
  const theirs = lightYears / beta;
  return { theirs, yours: theirs / gamma(beta) };
}

/** The real bright stars, and `faint` invented ones below them, as evenly over the sky and as much more numerous as they fade */
export function roomStars(faint: number): SkyStar[] {
  const stars = brightStars();
  let seed = 7;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = 0; i < faint; i++) {
    const z = 2 * random() - 1;
    const turn = 2 * Math.PI * random();
    const r = Math.sqrt(1 - z * z);
    // Counts grow about threefold with each magnitude
    const mag = 4.6 + Math.log(1 + random() * (3 ** 2 - 1)) / Math.log(3);
    stars.push({ hr: 0, dir: [r * Math.cos(turn), r * Math.sin(turn), z], mag, kelvin: 3200 * 4 ** random() });
  }
  return stars;
}
