'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Small pieces shared by the Fourier demos: an on-screen check, an animation
 * loop that sleeps while its demo is scrolled away, colour maps, and a way
 * to put a grid of numbers on a canvas.
 */

/** True while the element is on screen (with a margin), so loops can pause offscreen. */
function useInView(ref: RefObject<Element | null>, rootMargin = '120px'): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

/**
 * Call `frame(dt)` on every animation frame while `running` and the element
 * is on screen. dt is in seconds, capped at 50 ms. The latest callback is
 * always used, so it can read fresh state without restarting the loop.
 */
export function useLoop(ref: RefObject<Element | null>, running: boolean, frame: (dt: number) => void): void {
  const visible = useInView(ref);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => {
    if (!running || !visible) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      frameRef.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, visible]);
}

export type ColorMap = Uint8ClampedArray; // 256 × RGB

function buildMap(stops: [number, number, number, number][]): ColorMap {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let j = 0;
    while (j < stops.length - 2 && t > stops[j + 1][0]) j++;
    const [t0, r0, g0, b0] = stops[j];
    const [t1, r1, g1, b1] = stops[j + 1];
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    lut[i * 3] = r0 + (r1 - r0) * u;
    lut[i * 3 + 1] = g0 + (g1 - g0) * u;
    lut[i * 3 + 2] = b0 + (b1 - b0) * u;
  }
  return lut;
}

/** Black body: cold steel → dull red → orange → yellow → white hot. */
export const THERMAL = buildMap([
  [0, 22, 24, 38],
  [0.2, 70, 18, 30],
  [0.42, 170, 28, 20],
  [0.62, 236, 96, 18],
  [0.82, 252, 196, 64],
  [1, 255, 252, 230],
]);

/** Dark purple → magenta → orange → pale yellow, for spectra. */
export const MAGMA = buildMap([
  [0, 6, 4, 18],
  [0.25, 60, 15, 110],
  [0.5, 168, 40, 128],
  [0.72, 245, 100, 80],
  [0.88, 252, 180, 100],
  [1, 252, 250, 200],
]);

export const GRAY = buildMap([
  [0, 0, 0, 0],
  [1, 255, 255, 255],
]);

/** CSS colour for value t ∈ [0, 1] on a map. */
export function mapColor(lut: ColorMap, t: number, alpha = 1): string {
  const i = Math.round(Math.min(1, Math.max(0, t)) * 255) * 3;
  return `rgba(${lut[i]}, ${lut[i + 1]}, ${lut[i + 2]}, ${alpha})`;
}

/**
 * Draw a w × h grid of values onto a canvas at its native resolution (CSS
 * scales it). Values map linearly from [lo, hi] onto the colour map.
 */
export function paintGrid(
  canvas: HTMLCanvasElement | null,
  values: ArrayLike<number>,
  w: number,
  h: number,
  { lut = GRAY, lo = 0, hi = 1, tint }: { lut?: ColorMap; lo?: number; hi?: number; tint?: (i: number, rgb: [number, number, number]) => void } = {},
): void {
  if (!canvas) return;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(w, h);
  const span = hi - lo || 1;
  const rgb: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < w * h; i++) {
    const t = Math.min(255, Math.max(0, Math.round(((values[i] - lo) / span) * 255))) * 3;
    rgb[0] = lut[t];
    rgb[1] = lut[t + 1];
    rgb[2] = lut[t + 2];
    if (tint) tint(i, rgb);
    img.data[i * 4] = rgb[0];
    img.data[i * 4 + 1] = rgb[1];
    img.data[i * 4 + 2] = rgb[2];
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Min and max of an array. */
export function extent(values: ArrayLike<number>): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < values.length; i++) {
    if (values[i] < lo) lo = values[i];
    if (values[i] > hi) hi = values[i];
  }
  return [lo, hi];
}

/** Pointer position as fractions (0–1) of the element's box. */
export function pointerFraction(e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] {
  const r = e.currentTarget.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
}
