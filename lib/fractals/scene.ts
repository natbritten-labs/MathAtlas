/** A view of an escape-time picture: what to draw, how deep, and with which arithmetic. */
import { escapeDouble, followPixel, inBigBulbs, referenceOrbit, type Family, type Orbit } from './escape';
import { fixedPoint, fromFixed, toFixed, type FixedPoint } from './fixed';

export interface DeepView {
  centre: FixedPoint;
  /** Half the width of the picture, in the plane. */
  half: number;
}

/** The narrowest view allowed. Direct iteration has been compared with perturbation at half-width 1e−100, so this keeps a wide margin. */
export const MIN_HALF = 1e-80;
export const MAX_HALF = 8;
export const MAX_STEPS = 50000;

/** Below this pixel width the 32-bit numbers of a graphics card are close to their smallest. */
const GPU_PIXEL = 1e-30;

export type Arithmetic = 'gpu' | 'cpu' | 'double';

export interface Scene {
  family: Family;
  view: DeepView;
  steps: number;
  /** Use ordinary doubles for everything, to show where they give out. */
  plain?: boolean;
}

export const makeView = (re: number, im: number, half: number): DeepView => ({ centre: fixedPoint(re, im), half });

/** The point at an offset from the centre. */
export const offsetPoint = (view: DeepView, dx: number, dy: number): FixedPoint => ({ re: view.centre.re + toFixed(dx), im: view.centre.im + toFixed(dy) });

const LIMIT = toFixed(4);
const hold = (v: bigint) => (v > LIMIT ? LIMIT : v < -LIMIT ? -LIMIT : v);

export function moveView(view: DeepView, dx: number, dy: number): DeepView {
  const p = offsetPoint(view, dx, dy);
  return { centre: { re: hold(p.re), im: hold(p.im) }, half: view.half };
}

/** Zoom by `factor` keeping the point at offset (dx, dy) from the centre where it is. */
export function zoomView(view: DeepView, factor: number, dx = 0, dy = 0): DeepView {
  const half = Math.max(MIN_HALF, Math.min(MAX_HALF, view.half / factor));
  const k = 1 - half / view.half;
  return { ...moveView(view, dx * k, dy * k), half };
}

/** Decimal places that tell neighbouring pixels apart. */
export const placesFor = (view: DeepView) => Math.max(3, Math.ceil(-Math.log10(view.half / 1000)));

/** Enough steps for most pictures at this depth. Near a small copy of the set more may be needed. */
export function suggestedSteps(half: number): number {
  const doublings = Math.max(0, Math.log2(1.5 / half));
  return Math.min(MAX_STEPS, Math.round((250 + 60 * doublings) / 50) * 50);
}

export const gpuCanHold = (view: DeepView, width: number) => (2 * view.half) / width > GPU_PIXEL;

/** A pixel's escape time and distance as a function of its offset from the centre. */
export function pixelFollower(scene: Scene, pixel: number, known?: Orbit): (dx: number, dy: number, out: Float64Array) => void {
  const { family, view, steps } = scene;
  const julia = family.kind === 'julia';
  if (scene.plain) {
    const [x, y] = [fromFixed(view.centre.re), fromFixed(view.centre.im)];
    const [cx, cy] = julia ? [fromFixed(family.c.re), fromFixed(family.c.im)] : [0, 0];
    return (dx, dy, out) => {
      out[0] = julia ? escapeDouble(x + dx, y + dy, cx, cy, steps) : escapeDouble(0, 0, x + dx, y + dy, steps);
      out[1] = 1;
    };
  }
  const orbit = known ?? referenceOrbit(family, view.centre, steps);
  const shallow = !julia && view.half > 1e-6;
  const [x, y] = [fromFixed(view.centre.re), fromFixed(view.centre.im)];
  return (dx, dy, out) => {
    if (shallow && inBigBulbs(x + dx, y + dy)) {
      out[0] = -1;
      out[1] = 0;
    } else followPixel(orbit, julia, dx, dy, steps, pixel, out);
  };
}

/** An escape time just below the quickest in view, from a sprinkling of pixels; and the share that never escaped. */
export function sampleView(scene: Scene, aspect: number, known?: Orbit): { base: number; stuck: number } {
  const across = 15;
  const down = 11;
  const at = pixelFollower(scene, scene.view.half / 300, known);
  const out = new Float64Array(2);
  let base = Infinity;
  let stuck = 0;
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      at(((2 * i) / (across - 1) - 1) * scene.view.half, (((2 * j) / (down - 1) - 1) * scene.view.half) / aspect, out);
      if (out[0] < 0) stuck++;
      else if (out[0] < base) base = out[0];
    }
  }
  return { base: Number.isFinite(base) ? Math.max(0, base - 1) : 0, stuck: stuck / (across * down) };
}
