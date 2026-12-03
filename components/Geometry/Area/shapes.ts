/**
 * The five shapes of the cut-and-rearrange demo: where their corners start,
 * how far each corner may be dragged (so that the dissection always works
 * and every piece stays on the canvas), and the window each is drawn in.
 */
import { type Vec, vec } from '@/lib/geometry/core';
import type { ShapeCorners, ShapeKind } from '@/lib/geometry/area';
import type { View } from '../shared/board';
import { clamp } from '../shared/ui';

export type Corner = keyof ShapeCorners;

/** Corner positions are kept to tenths of a unit, so readouts stay tidy. */
const tenth = (x: number) => Math.round(x * 10) / 10;

interface ShapeSetup {
  label: string;
  initial: ShapeCorners;
  corners: Corner[];
  view: View;
  constrain: (id: Corner, p: Vec, all: ShapeCorners) => Vec;
}

export const SHAPES: Record<ShapeKind, ShapeSetup> = {
  parallelogram: {
    label: 'Parallelogram',
    initial: { B: vec(3.5, 0), C: vec(0, 0), D: vec(1.2, 2) },
    corners: ['B', 'D'],
    view: { xMin: -2.6, xMax: 7.1, yMin: -0.9, yMax: 4.4 },
    constrain: (id, p, all) => {
      if (id === 'B') return vec(tenth(clamp(p.x, Math.max(1.5, Math.abs(all.D.x)), 4.5)), 0);
      const lim = Math.min(all.B.x, 2);
      return vec(tenth(clamp(p.x, -lim, lim)), tenth(clamp(p.y, 1, 2.6)));
    },
  },
  'triangle-cut': {
    label: 'Triangle: cut and swing',
    initial: { B: vec(4, 0), C: vec(1.4, 2.6), D: vec(0, 0) },
    corners: ['B', 'C'],
    view: { xMin: -2.2, xMax: 7.2, yMin: -0.9, yMax: 5.3 },
    constrain: (id, p, all) => {
      if (id === 'B') return vec(tenth(clamp(p.x, Math.max(1.5, all.C.x), 5)), 0);
      return vec(tenth(clamp(p.x, 0, all.B.x)), tenth(clamp(p.y, 1, 3.5)));
    },
  },
  'triangle-copies': {
    label: 'Triangle: two copies',
    initial: { B: vec(3.2, 0), C: vec(1, 2), D: vec(0, 0) },
    corners: ['B', 'C'],
    view: { xMin: -1.6, xMax: 8.7, yMin: -3.9, yMax: 4.2 },
    constrain: (id, p, all) => {
      if (id === 'B') return vec(tenth(clamp(p.x, Math.max(1.5, all.C.x), 4)), 0);
      return vec(tenth(clamp(p.x, -0.5, all.B.x)), tenth(clamp(p.y, 1, 2.5)));
    },
  },
  trapezium: {
    label: 'Trapezium',
    initial: { B: vec(3.4, 0), C: vec(2.4, 2), D: vec(0.6, 2) },
    corners: ['B', 'C', 'D'],
    view: { xMin: -1.8, xMax: 8, yMin: -3.6, yMax: 3.4 },
    constrain: (id, p, all) => {
      if (id === 'B') return vec(tenth(clamp(p.x, 1.5, 3.5)), 0);
      if (id === 'D') return vec(tenth(clamp(p.x, Math.max(-1, all.C.x - 3), Math.min(1.5, all.C.x - 0.6))), tenth(clamp(p.y, 1, 2.5)));
      return vec(tenth(clamp(p.x, all.D.x + 0.6, all.D.x + 3)), all.D.y);
    },
  },
  'triangle-square': {
    label: 'Triangle to square',
    initial: { B: vec(3.6, 0), C: vec(1.2, 3), D: vec(0, 0) },
    corners: ['B', 'C'],
    view: { xMin: -2.4, xMax: 6.9, yMin: -0.9, yMax: 5.5 },
    constrain: (id, p, all) => {
      if (id === 'B') return vec(tenth(clamp(p.x, Math.max(1.5, all.C.x, all.C.y / 2), Math.min(4.5, 2 * all.C.y))), 0);
      return vec(tenth(clamp(p.x, 0, all.B.x)), tenth(clamp(p.y, Math.max(1, all.B.x / 2), Math.min(4, 2 * all.B.x))));
    },
  },
};

export const SHAPE_ORDER: ShapeKind[] = ['parallelogram', 'triangle-cut', 'triangle-copies', 'trapezium', 'triangle-square'];
