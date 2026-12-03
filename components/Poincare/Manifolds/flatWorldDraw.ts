'use client';

import { cellFlips, imageInCell, type FlatWorld, type V2 } from '@/lib/poincare/charts';
import { GLUE, INK, arrow, label } from '../shared/canvas';

/**
 * Drawing for "Walk in a flat world". Everything in the room is drawn in the square's own
 * coordinates (x right, y up, 0 to 1) through a map `to` onto the screen, so the same code draws the
 * room itself and each of its copies in the unwrapped plane, mirrored copies included: a mirrored
 * copy's map simply reverses one coordinate.
 */

export type ToScreen = (p: V2) => [number, number];

/** Where the walker starts, in the square. */
export const START: V2 = [0.3, 0.35];

/** An L-shaped house: its shape is not the same as its mirror image, so mirrored copies show. */
const HOUSE: V2[] = [
  [0.1, 0.6],
  [0.36, 0.6],
  [0.36, 0.71],
  [0.21, 0.71],
  [0.21, 0.9],
  [0.1, 0.9],
];
const DOOR: [V2, V2] = [
  [0.27, 0.6],
  [0.33, 0.6],
];
const POND = { c: [0.72, 0.72] as V2, r: 0.1 };
const TREES: V2[] = [
  [0.78, 0.22],
  [0.66, 0.14],
];

function poly(ctx: CanvasRenderingContext2D, to: ToScreen, pts: readonly V2[], close = true) {
  ctx.beginPath();
  pts.forEach((p, k) => {
    const q = to(p);
    if (k === 0) ctx.moveTo(q[0], q[1]);
    else ctx.lineTo(q[0], q[1]);
  });
  if (close) ctx.closePath();
}

/** Screen length of a unit-square length, measured along x. */
const unitPx = (to: ToScreen) => Math.abs(to([1, 0])[0] - to([0, 0])[0]);

/** The room: floor, faint grid (flat everywhere), a house, a pond, trees and the start mark. */
export function drawRoom(ctx: CanvasRenderingContext2D, to: ToScreen, options: { home?: boolean; faded?: boolean } = {}) {
  const s = unitPx(to);
  ctx.save();
  ctx.globalAlpha = options.faded ? 0.75 : 1;
  ctx.fillStyle = INK.surfaceSoft;
  poly(ctx, to, [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let k = 1; k < 4; k++) {
    poly(ctx, to, [[k / 4, 0], [k / 4, 1]], false);
    ctx.stroke();
    poly(ctx, to, [[0, k / 4], [1, k / 4]], false);
    ctx.stroke();
  }
  // pond
  const c = to(POND.c);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.beginPath();
  ctx.arc(c[0], c[1], POND.r * s, 0, 2 * Math.PI);
  ctx.fill();
  // trees
  ctx.fillStyle = '#a3e635';
  for (const t of TREES) {
    const q = to(t);
    ctx.beginPath();
    ctx.arc(q[0], q[1], 0.045 * s, 0, 2 * Math.PI);
    ctx.fill();
  }
  // house with its door
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.2;
  poly(ctx, to, HOUSE);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK.cut;
  ctx.lineWidth = Math.max(2, 0.012 * s);
  poly(ctx, to, DOOR, false);
  ctx.stroke();
  // start mark
  const st = to(START);
  const m = Math.max(3, 0.025 * s);
  ctx.strokeStyle = INK.text;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(st[0] - m, st[1] - m);
  ctx.lineTo(st[0] + m, st[1] + m);
  ctx.moveTo(st[0] + m, st[1] - m);
  ctx.lineTo(st[0] - m, st[1] + m);
  ctx.stroke();
  // outline
  ctx.strokeStyle = options.home ? INK.accent : 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = options.home ? 2 : 1;
  poly(ctx, to, [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
  ctx.stroke();
  ctx.restore();
}

/**
 * The walker: a rose body with a nose pointing along h and a white pennant on its own left hand
 * (on its right once it is mirrored). Sizes are in pixels.
 */
export function drawWalker(ctx: CanvasRenderingContext2D, to: ToScreen, p: V2, h: V2, mirrored: boolean, sizePx = 9) {
  const s = unitPx(to);
  const r = sizePx / s;
  const side = mirrored ? -1 : 1;
  const left: V2 = [-h[1] * side, h[0] * side];
  const at = (a: number, b: number): [number, number] => to([p[0] + h[0] * a * r + left[0] * b * r, p[1] + h[1] * a * r + left[1] * b * r]);
  // pennant on the flag hand
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  const a0 = at(-0.2, 0.9);
  const a1 = at(-0.2, 2.1);
  const a2 = at(-1.3, 1.5);
  ctx.moveTo(a0[0], a0[1]);
  ctx.lineTo(a1[0], a1[1]);
  ctx.lineTo(a2[0], a2[1]);
  ctx.closePath();
  ctx.fill();
  // body and nose
  const c = to(p);
  const nose = at(2.4, 0);
  const n1 = at(0.6, 0.75);
  const n2 = at(0.6, -0.75);
  ctx.fillStyle = INK.accent;
  ctx.beginPath();
  ctx.moveTo(nose[0], nose[1]);
  ctx.lineTo(n1[0], n1[1]);
  ctx.lineTo(n2[0], n2[1]);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c[0], c[1], sizePx, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

/**
 * Gluing marks on the square's edges: matching colours and arrows say which edges are glued and
 * which way round; the cylinder's top and bottom are walls, and the plane has no gluing at all.
 */
export function drawEdgeMarks(ctx: CanvasRenderingContext2D, to: ToScreen, world: FlatWorld) {
  const s = unitPx(to);
  const len = Math.min(26, 0.12 * s);
  const mark = (from: V2, dir: V2, colour: string, double: boolean) => {
    const q = to(from);
    const dx = dir[0] * len;
    const dy = -dir[1] * len;
    arrow(ctx, q[0] - dx / 2, q[1] - dy / 2, dx, dy, colour, 3);
    if (double) arrow(ctx, q[0] - dx / 2 + dx * 0.45, q[1] - dy / 2 + dy * 0.45, dx * 0.55, dy * 0.55, colour, 3);
  };
  const edge = (a: V2, b: V2, colour: string, width = 3, dash: number[] = []) => {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    poly(ctx, to, [a, b], false);
    ctx.stroke();
    ctx.restore();
  };
  if (world === 'plane') {
    ctx.save();
    ctx.strokeStyle = INK.dim;
    ctx.setLineDash([5, 4]);
    poly(ctx, to, [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const flipOnX = cellFlips(world, 1, 0).flipY;
  const flipOnY = cellFlips(world, 0, 1).flipX;
  // left and right edges: letter a
  edge([0, 0], [0, 1], GLUE[0]);
  edge([1, 0], [1, 1], GLUE[0]);
  mark([0, 0.5], [0, 1], GLUE[0], false);
  mark([1, 0.5], [0, flipOnX ? -1 : 1], GLUE[0], false);
  if (world === 'cylinder') {
    edge([0, 0], [1, 0], INK.flat, 5);
    edge([0, 1], [1, 1], INK.flat, 5);
    const q = to([0.5, 1]);
    label(ctx, 'wall', q[0], q[1] - 10, INK.flat, 'center');
    const w = to([0.5, 0]);
    label(ctx, 'wall', w[0], w[1] + 10, INK.flat, 'center');
    return;
  }
  edge([0, 0], [1, 0], GLUE[1]);
  edge([0, 1], [1, 1], GLUE[1]);
  mark([0.5, 0], [1, 0], GLUE[1], true);
  mark([0.5, 1], [flipOnY ? -1 : 1, 0], GLUE[1], true);
}

/** A map from square coordinates to the screen for the copy in cell (i, j), given a map for the unwrapped plane. */
export function cellMap(world: FlatWorld, i: number, j: number, plane: ToScreen): ToScreen {
  return (p) => plane(imageInCell(world, i, j, p));
}
