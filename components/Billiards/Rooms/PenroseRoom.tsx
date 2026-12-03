'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { type PenroseRegion, penroseRegion, penroseRoom } from '@/lib/billiards/illumination';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, View, dot, drawTable, fitView, pointerPos, prepareCanvas, useAnimationLoop } from '../shared/canvas';
import { type LightGrid, makeGrid, paintGrid, shine } from './lightMap';
import { MathText } from '@/components/shared/MathText';

/**
 * Penrose's room. Drag the candle. From the central corridor, light enters
 * both halves through the gap between the foci and always comes back through
 * it, so the four pockets stay black. Move the candle into a pocket and the
 * corridor goes dark instead.
 */

const HEIGHT = 440;
const RAYS_PER_FRAME = 120;
const MAX_RAYS = 24000;

const REGION_LABEL: Record<PenroseRegion, string> = {
  corridor: 'the corridor',
  upper: 'the upper half',
  lower: 'the lower half',
  pocket: 'a pocket',
  outside: 'outside',
};

export function PenroseRoom() {
  const room = useMemo(() => penroseRoom(), []);
  const box = useMemo(
    () => ({ xMin: -room.a - 0.05, xMax: room.a + 0.05, yMin: -room.h - room.b - 0.05, yMax: room.h + room.b + 0.05 }),
    [room]
  );
  const [candle, setCandle] = useState<Vec>({ x: 0.3, y: 0.1 });
  const [rays, setRays] = useState(0);
  const [lit, setLit] = useState<Record<string, number>>({});
  const gridRef = useRef<LightGrid>(makeGrid(box, 260));
  const randRef = useRef(mulberry32(5));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);
  const dragging = useRef(false);

  const inside = useCallback((p: Vec) => penroseRegion(room, p) !== 'outside', [room]);

  const restart = useCallback(() => {
    gridRef.current = makeGrid(box, 260);
    setRays(0);
  }, [box]);

  useEffect(() => {
    restart();
  }, [candle, restart]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const view = fitView(box, width, height, 12);
    viewRef.current = view;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const [x0, y0] = view.toScreen({ x: box.xMin, y: box.yMax });
    paintGrid(ctx, gridRef.current, x0, y0, (box.xMax - box.xMin) * view.scale, (box.yMax - box.yMin) * view.scale, inside);
    drawTable(ctx, view, room.table.walls, [], { closed: false, width: 2 });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) dot(ctx, view, { x: sx * room.c, y: sy * room.h }, 3, INK.cool);
    dot(ctx, view, candle, 7, '#fff7ed');
    dot(ctx, view, candle, 3.5, INK.warm);
  }, [box, candle, inside, room]);

  useAnimationLoop(() => {
    if (gridRef.current.rays < MAX_RAYS) {
      shine(gridRef.current, room.table, candle, RAYS_PER_FRAME, 60, randRef.current);
      setRays(gridRef.current.rays);
      if (gridRef.current.rays % 2400 === 0) {
        // measure which regions have any light, from the grid
        const g = gridRef.current;
        const counts: Record<string, number> = {};
        const totals: Record<string, number> = {};
        for (let j = 0; j < g.ny; j += 2)
          for (let i = 0; i < g.nx; i += 2) {
            const p = { x: g.box.xMin + ((i + 0.5) / g.nx) * (g.box.xMax - g.box.xMin), y: g.box.yMax - ((j + 0.5) / g.ny) * (g.box.yMax - g.box.yMin) };
            const r = penroseRegion(room, p);
            if (r === 'outside') continue;
            // skip cells that straddle a wall: light on one side would count for the other
            const hx = (g.box.xMax - g.box.xMin) / g.nx;
            const hy = (g.box.yMax - g.box.yMin) / g.ny;
            if ([[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([sx, sy]) => penroseRegion(room, { x: p.x + sx * hx, y: p.y + sy * hy }) !== r)) continue;
            totals[r] = (totals[r] ?? 0) + 1;
            if (g.data[j * g.nx + i] > 0) counts[r] = (counts[r] ?? 0) + 1;
          }
        const frac: Record<string, number> = {};
        for (const k of Object.keys(totals)) frac[k] = (counts[k] ?? 0) / totals[k];
        setLit(frac);
      }
    }
    draw();
  }, true);

  const region = penroseRegion(room, candle);
  const pct = (k: string) => `${Math.round(100 * (lit[k] ?? 0))}%`;

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const p = view.toWorld(...pointerPos(e));
    if (penroseRegion(room, p) !== 'outside') setCandle(p);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-pointer"
        style={{ height: HEIGHT }}
        aria-label="Penrose's room lit by a candle; drag the candle"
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
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={pct('corridor')} label="of the corridor lit" />
          <DemoStat value={pct('upper')} label="of the upper half lit" />
          <DemoStat value={pct('lower')} label="of the lower half lit" />
          <DemoStat value={pct('pocket')} label="of the pockets lit" />
        </div>
        <DemoCallout>
          The candle is in <MathText>{REGION_LABEL[region]}</MathText>.{' '}
          <MathText>{region === 'corridor'
            ? 'Light leaves through the gap between the foci (blue dots), bounces off the elliptical ceiling, and is sent straight back through the same gap. It never reaches the four pockets.'
            : region === 'pocket'
              ? 'Light from a pocket rises past the outside of the foci, and an ellipse sends such rays back outside the foci too. It lights its own half and both of that half’s pockets, but never the corridor or the other half.'
              : `From inside the ${region === 'upper' ? 'upper' : 'lower'} half, rays cross its line of foci both between and outside them, so this half, its own pockets, the corridor and the far half all light up. Light reaching the far half arrives through the gap between its foci, so the far half’s two pockets stay dark.`}</MathText>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setCandle({ x: 0.3, y: 0.1 })}>Candle in the corridor</ActionButton>
          <ActionButton onClick={() => setCandle({ x: -(room.a + room.c) / 2, y: room.h - room.pocket / 2 })}>Candle in a pocket</ActionButton>
          <ActionButton onClick={restart}>Relight</ActionButton>
        </div>
        <DemoNote>
          {rays.toLocaleString()} rays, each followed for 60 reflections, painted by how much light
          crosses each spot. Black purple means no ray has ever been there. Each curved half is half an
          ellipse, with its foci (blue dots) at the two ends of the corridor’s opening. This is a
          simplified version of the room Lionel and Roger Penrose described in 1958.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
