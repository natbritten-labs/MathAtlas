import { describe, expect, it } from 'vitest';
import { getCanvasPoint } from '@/lib/canvas-pointer';

// A canvas with a given backing store whose box CSS has laid out at `rect`.
function canvasAt(width: number, height: number, rect: { left: number; top: number; width: number; height: number }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getBoundingClientRect = () => ({ ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top, toJSON: () => ({}) }) as DOMRect;
  return canvas;
}

describe('getCanvasPoint', () => {
  it('passes offsets through when the canvas is shown at its natural size', () => {
    const canvas = canvasAt(400, 300, { left: 10, top: 20, width: 400, height: 300 });
    expect(getCanvasPoint({ clientX: 210, clientY: 170 }, canvas)).toEqual({ x: 200, y: 150 });
  });

  it('scales down when CSS stretches the canvas wider than its backing store', () => {
    // A 400 × 270 canvas filling an 800 px column: its centre is drawn at (200, 135).
    const canvas = canvasAt(400, 270, { left: 100, top: 50, width: 800, height: 540 });
    expect(getCanvasPoint({ clientX: 500, clientY: 320 }, canvas)).toEqual({ x: 200, y: 135 });
    expect(getCanvasPoint({ clientX: 900, clientY: 590 }, canvas)).toEqual({ x: 400, y: 270 });
  });

  it('scales up when CSS shrinks the canvas on a narrow screen', () => {
    // An 800 px canvas squeezed into 352 px: the visual midpoint is drawing x = 400.
    const canvas = canvasAt(800, 500, { left: 24, top: 0, width: 352, height: 220 });
    const p = getCanvasPoint({ clientX: 24 + 176, clientY: 110 }, canvas);
    expect(p.x).toBeCloseTo(400, 9);
    expect(p.y).toBeCloseTo(250, 9);
  });

  it('maps to logical units for a devicePixelRatio-scaled canvas when given the drawing size', () => {
    // A demo draws in a 300 × 200 logical space on a 2× backing store (600 × 400).
    const canvas = canvasAt(600, 400, { left: 0, top: 0, width: 300, height: 200 });
    expect(getCanvasPoint({ clientX: 150, clientY: 100 }, canvas, 300, 200)).toEqual({ x: 150, y: 100 });
    // Without the logical size it returns backing-store pixels.
    expect(getCanvasPoint({ clientX: 150, clientY: 100 }, canvas)).toEqual({ x: 300, y: 200 });
  });

  it('handles a DPR canvas that CSS also resizes', () => {
    // Logical 300 × 200 on a 2× store, displayed at 450 × 300.
    const canvas = canvasAt(600, 400, { left: 0, top: 0, width: 450, height: 300 });
    expect(getCanvasPoint({ clientX: 225, clientY: 150 }, canvas, 300, 200)).toEqual({ x: 150, y: 100 });
  });

  it('falls back to unscaled offsets when the canvas has no layout box', () => {
    const canvas = canvasAt(400, 300, { left: 0, top: 0, width: 0, height: 0 });
    expect(getCanvasPoint({ clientX: 12, clientY: 34 }, canvas)).toEqual({ x: 12, y: 34 });
  });
});
