'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { type Vec, firstHit, reflect } from '@/lib/billiards/table';
import {
  DARK_ROOM_CANDLE,
  DARK_ROOM_DARK_POINT,
  DARK_ROOM_TILES,
  latticeClass,
  tileRoomTable,
} from '@/lib/billiards/illumination';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, View, dot, drawTable, fitView, pointerPos, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';
import { type LightGrid, makeGrid, paintGrid, shine } from './lightMap';

/**
 * A 24-sided room built from right isosceles triangles by Tokarsky's recipe.
 * The candle at P lights the whole room — except the single point Q. Fire a
 * laser from P along any lattice direction and it runs into a corner, where
 * reflection is undefined, before it can reach Q.
 */

const HEIGHT = 400;
const RAYS_PER_FRAME = 100;
const MAX_RAYS = 20000;
const CLASS_COLOUR = { A: INK.accent, B: INK.cool, C: INK.violet };

function insidePolygon(p: Vec, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Follow a laser from p in direction d until it hits a corner or runs out of bounces. */
function laser(table: ReturnType<typeof tileRoomTable>['table'], corners: Vec[], p: Vec, d: Vec, max = 80) {
  const pts = [p];
  let pos = p;
  let dir = d;
  for (let k = 0; k < max; k++) {
    const h = firstHit(table, pos, dir);
    if (!h) break;
    pts.push(h.point);
    const corner = corners.find((c) => Math.hypot(c.x - h.point.x, c.y - h.point.y) < 1e-7);
    if (corner) return { pts, corner, bounces: k };
    pos = h.point;
    const r = reflect(dir, h.normal);
    const l = Math.hypot(r.x, r.y);
    dir = { x: r.x / l, y: r.y / l };
  }
  return { pts, corner: null, bounces: max };
}

export function DarkRoom() {
  const room = useMemo(() => tileRoomTable(DARK_ROOM_TILES), []);
  const box = useMemo(() => ({ xMin: -1.1, xMax: 7.1, yMin: -2.1, yMax: 2.1 }), []);
  const [candle, setCandle] = useState<Vec>(DARK_ROOM_CANDLE);
  const [showTiles, setShowTiles] = useState(false);
  const [laserOn, setLaserOn] = useState(false);
  const [la, setLa] = useState(3);
  const [lb, setLb] = useState(1);
  const [rays, setRays] = useState(0);
  const gridRef = useRef<LightGrid>(makeGrid(box, 330));
  const randRef = useRef(mulberry32(9));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);
  const dragging = useRef(false);

  const inside = useCallback((p: Vec) => insidePolygon(p, room.corners), [room]);
  const atP = Math.hypot(candle.x - DARK_ROOM_CANDLE.x, candle.y - DARK_ROOM_CANDLE.y) < 1e-9;

  useEffect(() => {
    gridRef.current = makeGrid(box, 330);
    setRays(0);
  }, [box, candle]);

  const beam = useMemo(() => {
    if (!laserOn) return null;
    const l = Math.hypot(la, lb) || 1;
    return laser(room.table, room.corners, candle, { x: la / l, y: lb / l });
  }, [candle, la, lb, laserOn, room]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const view = fitView(box, width, height, 10);
    viewRef.current = view;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const [x0, y0] = view.toScreen({ x: box.xMin, y: box.yMax });
    paintGrid(ctx, gridRef.current, x0, y0, (box.xMax - box.xMin) * view.scale, (box.yMax - box.yMin) * view.scale, inside);
    if (showTiles) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1;
      for (const t of DARK_ROOM_TILES) {
        polyline(ctx, view, t.map(([x, y]) => ({ x, y })), true);
        ctx.stroke();
      }
      const seen = new Set<string>();
      for (const t of DARK_ROOM_TILES)
        for (const [x, y] of t) {
          const k = `${x},${y}`;
          if (seen.has(k)) continue;
          seen.add(k);
          dot(ctx, view, { x, y }, 3.2, CLASS_COLOUR[latticeClass(x, y)]);
        }
    }
    drawTable(ctx, view, room.table.walls, [], { closed: false, width: 2 });
    if (beam) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.lineWidth = 1.6;
      polyline(ctx, view, beam.pts);
      ctx.stroke();
      if (beam.corner) {
        dot(ctx, view, beam.corner, 7, 'rgba(244, 63, 94, 0.35)');
        dot(ctx, view, beam.corner, 3.5, INK.rose);
      }
    }
    // Q: the point the candle at P can never light
    const [qx, qy] = view.toScreen(DARK_ROOM_DARK_POINT);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(qx, qy, 7, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px ui-sans-serif, system-ui';
    ctx.fillText('Q', qx + 9, qy - 8);
    dot(ctx, view, candle, 7, '#fff7ed');
    dot(ctx, view, candle, 3.5, INK.warm);
    const [px, py] = view.toScreen(DARK_ROOM_CANDLE);
    ctx.fillText('P', px - 18, py - 8);
  }, [beam, box, candle, inside, room, showTiles]);

  useAnimationLoop(() => {
    if (gridRef.current.rays < MAX_RAYS) {
      shine(gridRef.current, room.table, candle, RAYS_PER_FRAME, 50, randRef.current, room.corners);
      setRays(gridRef.current.rays);
    }
    draw();
  }, true);

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const p = view.toWorld(...pointerPos(e));
    if (!inside(p)) return;
    // snap to P when close, so the exact point is easy to get back to
    setCandle(Math.hypot(p.x - DARK_ROOM_CANDLE.x, p.y - DARK_ROOM_CANDLE.y) < 0.12 ? DARK_ROOM_CANDLE : p);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-pointer"
        style={{ height: HEIGHT }}
        aria-label="A polygonal room lit by a candle at P; the point Q stays dark"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => dragging.current && moveTo(e)}
        onPointerUp={() => {
          dragging.current = false;
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value="24" label="walls" />
          <DemoStat value={rays.toLocaleString()} label="rays fired" />
          <DemoStat
            value={beam ? (beam.corner ? `corner, ${beam.bounces} bounces` : 'still going') : '—'}
            label="where the laser ends"
          />
        </div>
        <DemoCallout>
          {atP
            ? 'The candle is at P. Light floods the room, Q’s neighbourhood included — but not Q itself. Every ray that would arrive exactly at Q runs into a corner first.'
            : 'The candle has left P. Lelièvre, Monteil and Weiss proved that from any point of a room like this, at most finitely many points stay dark; P and Q are a rare pair.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={laserOn} onPressedChange={setLaserOn}>
            Fire a laser along a lattice direction
          </ToggleButton>
          <ToggleButton pressed={showTiles} onPressedChange={setShowTiles}>
            Show the triangles
          </ToggleButton>
          <ActionButton onClick={() => setCandle(DARK_ROOM_CANDLE)}>Candle back to P</ActionButton>
        </div>
        {laserOn && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Laser direction: across" value={la} min={-6} max={6} step={1} onValueChange={(v) => setLa(v || (lb ? 0 : 1))} />
            <LabeledSlider label="Laser direction: up" value={lb} min={-6} max={6} step={1} onValueChange={(v) => setLb(v || (la ? 0 : 1))} />
          </div>
        )}
        <DemoNote>
          Shown with the triangles on: green dots are 45° corners of type A, like P and Q; blue are the
          other 45° corners (B); violet are the right angles (C). Every B and C point of the room is a
          corner of the wall. A laser from P toward any lattice point, ({la}, {lb}) here, ends in a
          corner, which is the whole argument. This particular room was found for this module by a
          computer search following Tokarsky’s recipe; Tokarsky’s own 1995 room has 26 walls.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
