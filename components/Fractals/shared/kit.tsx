'use client';

import { useEffect, useState } from 'react';
import { blankImage } from './image';

export { CanvasBox, Key, Legend, PlayButtons, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, makePlot, polyline, useCanvas, useRedraw } from '@/components/WavesAndOptics/shared/kit';
export { DemoCallout, drawArea, percent, sci, tick, ticks, useSimLoop, type Plot } from '@/components/QuantumMechanics/shared/kit';

/**
 * Shared pieces for the Fractals demos.
 *
 * Colour code, the same in every lesson:
 *  - the shape or orbit itself:                 INK.shape (teal, the module accent)
 *  - a second shape, start or orbit:            INK.other (sky)
 *  - a point being followed, a measured value:  INK.point (amber)
 *  - what has gone wrong or parted:             INK.warn (rose)
 *  - an exact value, for comparison:            INK.exact (pale slate), dashed
 * Pieces, roots and clusters that need telling apart use PIECES, chosen to stay distinct without
 * red–green vision.
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.6)',
  shape: '#2dd4bf',
  shapeSoft: 'rgba(45, 212, 191, 0.28)',
  other: '#38bdf8',
  otherSoft: 'rgba(56, 189, 248, 0.25)',
  point: '#fbbf24',
  pointSoft: 'rgba(251, 191, 36, 0.3)',
  warn: '#fb7185',
  exact: '#e2e8f0',
};

/** Teal, amber, sky, rose, violet, white, and two more. */
export const PIECES = ['#2dd4bf', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#e2e8f0', '#fb923c', '#a3e635'] as const;

export const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** Whether the reader has asked for less motion. Demos then start paused and move only when told to. */
export function useStill(): boolean {
  const [still, setStill] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query?.addEventListener) return;
    const read = () => setStill(query.matches);
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  return still;
}

export const count = (n: number) => n.toLocaleString('en-US');

/** "3 pieces", "1 piece". */
export const several = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Fit a box, y upwards, into a canvas with a margin: maps from its coordinates to pixels. */
export function fitBox({ x0, y0, x1, y1 }: Box, width: number, height: number, margin = 12) {
  const unit = Math.min((width - 2 * margin) / (x1 - x0 || 1), (height - 2 * margin) / (y1 - y0 || 1));
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return {
    unit,
    x: (v: number) => width / 2 + (v - cx) * unit,
    y: (v: number) => height / 2 - (v - cy) * unit,
    xInv: (px: number) => cx + (px - width / 2) / unit,
    yInv: (py: number) => cy - (py - height / 2) / unit,
  };
}

/** Colours each pixel of a picture of the given size; `paint` writes red, green, blue and opacity at `at`. */
export function pixels(width: number, height: number, paint: (i: number, j: number, data: Uint8ClampedArray, at: number) => void): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = blankImage(width, height);
  if (!img) return null;
  for (let j = 0, at = 0; j < height; j++) for (let i = 0; i < width; i++, at += 4) paint(i, j, img.data, at);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
