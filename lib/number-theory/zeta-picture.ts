/** Pictures of the zeta function: colour stands for direction, brightness for size. */
import type { Complex } from '@/lib/rh/complex';
import { zeta } from '@/lib/rh/zeta';

export interface ZetaView { re: number; im: number; /** height of the picture in units */ tall: number }

/** Colour of a complex value: hue once round the circle from red at 1, with a dark or light step each time the size doubles. */
export function colourOf({ re, im }: Complex): [number, number, number] {
  const size = Math.hypot(re, im);
  if (!Number.isFinite(size)) return [255, 255, 255];
  if (size === 0) return [0, 0, 0];
  const hue = (Math.atan2(im, re) / (2 * Math.PI) + 1) % 1;
  const rung = Math.log2(size);
  // Black at a zero, white at a pole, and a gentle step at each doubling between.
  const light = 0.5 + 0.42 * (Math.atan(rung * 0.55) / (Math.PI / 2)) + 0.07 * (rung - Math.floor(rung) - 0.5);
  const chroma = (1 - Math.abs(2 * light - 1)) * 0.92;
  const at = (k: number) => {
    const t = (hue * 6 + k) % 6;
    return light - chroma / 2 + chroma * Math.max(0, Math.min(1, t < 1 ? t : t < 3 ? 1 : 4 - t));
  };
  return [Math.round(255 * at(2)), Math.round(255 * at(0)), Math.round(255 * at(4))];
}

/** Paint rows `from` to `to` of ζ over the view into `out`, one sample for each block of `grain` pixels. `from` must be a multiple of `grain`. */
export function paintZeta(out: Uint8ClampedArray, w: number, h: number, view: ZetaView, grain: number, from = 0, to = h): void {
  const unit = view.tall / h;
  for (let y = from; y < to; y += grain) {
    for (let x = 0; x < w; x += grain) {
      const [r, g, b] = colourOf(zeta({ re: view.re + (x + grain / 2 - w / 2) * unit, im: view.im - (y + grain / 2 - h / 2) * unit }));
      for (let j = y; j < Math.min(h, y + grain); j++) for (let i = x; i < Math.min(w, x + grain); i++) {
        const k = 4 * (j * w + i);
        out[k] = r;
        out[k + 1] = g;
        out[k + 2] = b;
        out[k + 3] = 255;
      }
    }
  }
}

/** The sum of −2cos(γ ln x)·taper over the first zeros, at each x: it spikes at primes and their powers. */
export function primeSignal(xs: ArrayLike<number>, zeros: readonly number[], many: number): Float64Array {
  const out = new Float64Array(xs.length);
  const last = zeros[Math.min(many, zeros.length) - 1] ?? 1;
  for (let i = 0; i < xs.length; i++) {
    const u = Math.log(xs[i]);
    let s = 0;
    // The taper trims the ripples that a sudden stop would leave.
    for (let k = 0; k < many && k < zeros.length; k++) s -= 2 * Math.cos(zeros[k] * u) * (1 - (zeros[k] / last) ** 2 * 0.95);
    out[i] = s;
  }
  return out;
}
