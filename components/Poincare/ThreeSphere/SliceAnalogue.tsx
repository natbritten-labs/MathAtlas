'use client';

import React from 'react';
import { makeBoard, type Board } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { INK, useCanvas } from '../shared/canvas';
import { FILL_HEIGHTS, sliceColour, sliceOf } from './sliceKit';
import { fmt } from './sliceShape';

/**
 * One dimension down: the sphere S² sliced by planes into circles, projected from its bottom point
 * onto the plane through its equator. The first picture is a side view (the sphere edge-on, height w
 * up the page), with rays from the projection point through the ends of the slice; the second is the
 * plane seen from above, where the slice lands as a circle. Same tilt and height as the 3D picture.
 */

const SIDE = { xMin: -2.6, xMax: 2.6, yMin: -1.35, yMax: 1.35 };
const TOP = { xMin: -2.6, xMax: 2.6, yMin: -1.9, yMax: 1.9 };
const S = vec(0, -1);

/** Where the ray from the projection point through p meets the line w = 0, or null if it runs parallel. */
function rayHit(p: Vec): Vec | null {
  const d = p.y + 1;
  if (d < 1e-6) return null;
  return vec(p.x / d, 0);
}

/** The two ends of the slice chord in the side view (x across, w up), or null if the slice misses. */
function chord(tilt: number, h: number): [Vec, Vec] | null {
  if (!(Math.abs(h) <= 1)) return null;
  const n = vec(Math.sin(tilt), Math.cos(tilt));
  const t = vec(Math.cos(tilt), -Math.sin(tilt));
  const r = Math.sqrt(1 - h * h);
  return [vec(h * n.x + r * t.x, h * n.y + r * t.y), vec(h * n.x - r * t.x, h * n.y - r * t.y)];
}

function drawSide(b: Board, tilt: number, h: number, fill: boolean) {
  b.circle(vec(0, 0), 1, { colour: INK.surface, width: 1.5, fill: INK.surfaceSoft });
  b.line(vec(-1, 0), vec(1, 0), { colour: INK.flat, width: 1, dash: [5, 5] });
  b.text(vec(SIDE.xMax, 0), 'plane w = 0', { colour: INK.muted, align: 'right', dy: -8 });
  const heights = fill ? FILL_HEIGHTS : [h];
  for (const hk of heights) {
    const c = chord(tilt, hk);
    if (!c) continue;
    const colour = fill ? sliceColour(hk) : INK.surface;
    const hits = c.map(rayHit);
    if (!fill) {
      c.forEach((p, i) => {
        const hit = hits[i];
        if (hit) b.segment(S, hit, { colour: INK.muted, width: 1, dash: [3, 4] });
        else b.ray(S, p, { colour: INK.muted, width: 1, dash: [3, 4] });
      });
    }
    b.segment(c[0], c[1], { colour, width: fill ? 2 : 3 });
    if (hits[0] && hits[1]) {
      b.segment(hits[0], hits[1], { colour, width: fill ? 3 : 4 });
      if (!fill) {
        b.point(hits[0], colour, 4);
        b.point(hits[1], colour, 4);
      }
    }
  }
  b.point(S, INK.accent, 5);
  b.text(S, 'projection point', { colour: INK.accent, dx: 8, dy: 10 });
  b.text(vec(SIDE.xMin, SIDE.yMax), 'side view', { colour: INK.muted, dx: 4, dy: 12 });
}

function drawTop(b: Board, tilt: number, h: number, fill: boolean) {
  b.axes(undefined, INK.grid);
  b.circle(vec(0, 0), 1, { colour: INK.flat, width: 1, dash: [5, 5] });
  const heights = fill ? FILL_HEIGHTS : [h];
  for (const hk of heights) {
    const img = sliceOf(tilt, hk, 3);
    if (!img) continue;
    const colour = fill ? sliceColour(hk) : INK.surface;
    if (img.kind === 'point') b.point(vec(img.at[0], img.at[1]), colour, 5);
    else if (img.kind === 'plane') {
      // sin α · x = −cos α: a vertical line.
      const x = img.offset / img.normal[0];
      if (Number.isFinite(x)) b.line(vec(x, 0), vec(x, 1), { colour, width: 3 });
    } else if (img.kind === 'sphere' && img.radius < 1e4) {
      b.circle(vec(img.centre[0], img.centre[1]), img.radius, { colour, width: fill ? 2 : 3, fill: fill ? undefined : 'rgba(56, 189, 248, 0.10)' });
    }
  }
  b.point(vec(0, 0), INK.text, 3);
  b.text(vec(TOP.xMin, TOP.yMax), 'the plane from above', { colour: INK.muted, dx: 4, dy: 12 });
  if (!fill) {
    const img = sliceOf(tilt, h, 3);
    let note = '';
    if (!img) note = '';
    else if (img.kind === 'sphere') note = `circle: radius ${fmt(img.radius)}`;
    else if (img.kind === 'plane') note = 'a straight line';
    else if (img.kind === 'point') note = 'a single point';
    else note = 'the point at infinity';
    if (note) b.text(vec(TOP.xMin, TOP.yMin), note, { colour: INK.surface, dx: 4, dy: -8 });
  }
}

export function SliceAnalogue({ tilt, h, fill }: { tilt: number; h: number; fill: boolean }) {
  const side = useCanvas(
    (ctx, w, hgt) => drawSide(makeBoard(ctx, w, hgt, SIDE), tilt, h, fill),
    [tilt, h, fill],
  );
  const top = useCanvas(
    (ctx, w, hgt) => drawTop(makeBoard(ctx, w, hgt, TOP), tilt, h, fill),
    [tilt, h, fill],
  );
  return (
    <div className="grid gap-px bg-border sm:grid-cols-2">
      <canvas ref={side} className="h-[200px] w-full" aria-label="Side view of a sphere sliced by a plane, with rays from the projection point" role="img" />
      <canvas ref={top} className="h-[200px] w-full" aria-label="The slice projected to a circle in the plane" role="img" />
    </div>
  );
}
