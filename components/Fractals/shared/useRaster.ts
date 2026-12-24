'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FRACTAL_PALETTES, type ColorPalette, type Shading } from '@/lib/fractals/coloring';
import type { Family } from '@/lib/fractals/escape';
import { fixedPoint } from '@/lib/fractals/fixed';
import { makeView } from '@/lib/fractals/scene';
import { paintDeep } from './deepPainter';
import { blankImage } from './image';

export interface PlaneView {
  re: number;
  im: number;
  half: number;
}

/** Writes the colour of the point (re, im) at `at`. */
export type PixelPainter = (re: number, im: number, out: Uint8ClampedArray, at: number) => void;

const SLICE = 11;

/**
 * A picture of part of the plane, computed point by point in short slices so that the page stays
 * responsive: a coarse one straight away, then the sharp one. Keep `paint` the same function while
 * its settings are the same.
 */
export function useRaster(paint: PixelPainter, view: PlaneView, { aspect = 1, width = 480 }: { aspect?: number; width?: number } = {}): HTMLCanvasElement | null {
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const { re, im, half } = view;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pass = (w: number, then?: () => void) => {
      const h = Math.max(1, Math.round(w / aspect));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = blankImage(w, h);
      if (!img) return;
      const step = (2 * half) / w;
      let k = 0;
      const slice = () => {
        const start = performance.now();
        while (k < w * h) {
          paint(re - half + ((k % w) + 0.5) * step, im + (h / 2 - Math.floor(k / w) - 0.5) * step, img.data, 4 * k);
          if (++k % 64 === 0 && performance.now() - start > SLICE) break;
        }
        if (k < w * h) timer = setTimeout(slice, 0);
        else {
          ctx.putImageData(img, 0, 0);
          setPicture(canvas);
          then?.();
        }
      };
      slice();
    };
    pass(Math.ceil(width / 5), () => (timer = setTimeout(() => pass(width), 0)));
    return () => clearTimeout(timer);
  }, [paint, re, im, half, aspect, width]);
  return picture;
}

/**
 * An escape-time picture to lay under a diagram. `c` null gives the Mandelbrot set, otherwise the
 * Julia set of that number.
 */
export function useEscapePicture(
  c: { re: number; im: number } | null,
  view: PlaneView,
  { aspect = 1, width = 640, steps = 400, palette = FRACTAL_PALETTES[0], shading = 'smooth' }: { aspect?: number; width?: number; steps?: number; palette?: ColorPalette; shading?: Shading } = {},
): HTMLCanvasElement | null {
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const work = useRef<HTMLCanvasElement | null>(null);
  const [cr, ci] = [c?.re, c?.im];
  const family = useMemo<Family>(() => (cr === undefined || ci === undefined ? { kind: 'mandelbrot' } : { kind: 'julia', c: fixedPoint(cr, ci) }), [cr, ci]);
  const { re, im, half } = view;
  useEffect(() => {
    const canvas = (work.current ??= document.createElement('canvas'));
    canvas.width = width;
    canvas.height = Math.round(width / aspect);
    return paintDeep(canvas, { family, view: makeView(re, im, half), steps }, { palette, shading }, ({ done }) => {
      if (!done) return;
      // A new canvas each time, so that whoever draws it can tell that it changed.
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      copy.getContext('2d')?.drawImage(canvas, 0, 0);
      setPicture(copy);
    });
  }, [family, re, im, half, aspect, width, steps, palette, shading]);
  return picture;
}
