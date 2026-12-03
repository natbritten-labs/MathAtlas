'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import { type PeriodicPath, type Tri, orient, periodicFromWord, searchPeriodic, triangleFromAngles } from '@/lib/billiards/triangle';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, categorical, fitView, pointerPos, polyline, prepareCanvas } from '../shared/canvas';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Every triangle, once: a point (α, β) with α the smallest angle and β the
 * middle one. Acute triangles (upper right) all have Fagnano's orbit. The
 * rest are searched one by one and coloured by the shortest periodic path the
 * search finds. Schwartz proved every triangle left of the 100° line —
 * between it and the right-angle line — has one; past it, the question is
 * open.
 */

const HEIGHT = 440;
const DEG = Math.PI / 180;
const RES = 1; // degrees per cell
const A_MAX = 60;
const B_MAX = 90;

interface Cell {
  a: number;
  b: number;
  /** 3 for acute (Fagnano), period of shortest path found, or 0 for none found. */
  period: number;
  /** Width in degrees of the square this cell paints while finer cells are still missing. */
  size: number;
}

/** Cells in coarse-to-fine order, so the picture sharpens as it fills in. */
function cellOrder(): [number, number, number][] {
  const out: [number, number, number][] = [];
  const seen = new Set<string>();
  for (const step of [8, 4, 2, 1])
    for (let a = RES; a < A_MAX; a += step * RES)
      for (let b = a; b <= (180 - a) / 2; b += step * RES) {
        const k = `${a},${b}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push([a, b, step * RES]);
      }
  return out;
}

const ORDER = cellOrder();

function triangleAt(a: number, b: number): Tri {
  // α at vertex 0, β at vertex 1; γ = 180 − α − β is the largest
  return orient(triangleFromAngles(a * DEG, b * DEG));
}

function search(a: number, b: number, budget: number): PeriodicPath | null {
  if (a + b > 90) return null;
  const found = searchPeriodic(triangleAt(a, b), mulberry32(a * 1000 + b), budget, 36, 36);
  return found[0] ?? null;
}

export function TriangleAtlas() {
  const [cells, setCells] = useState<Map<string, Cell>>(new Map());
  const [running, setRunning] = useState(true);
  const [picked, setPicked] = useState<{ a: number; b: number; path: PeriodicPath | null } | null>(null);
  const indexRef = useRef(0);
  const cellsRef = useRef(new Map<string, Cell>());
  const mapRef = useRef<HTMLCanvasElement>(null);
  const triRef = useRef<HTMLCanvasElement>(null);

  // progressive search
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const tick = () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 14 && indexRef.current < ORDER.length) {
        const [a, b, size] = ORDER[indexRef.current++];
        const acute = a + b > 90;
        const path = acute ? null : search(a, b, 26);
        cellsRef.current.set(`${a},${b}`, { a, b, size, period: acute ? 3 : path ? path.word.length : 0 });
      }
      setCells(new Map(cellsRef.current));
      if (indexRef.current < ORDER.length) id = requestAnimationFrame(tick);
      else setRunning(false);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);

  const layout = (width: number, height: number) => {
    const pad = { l: 44, r: 14, t: 12, b: 34 };
    const W = width - pad.l - pad.r;
    const H = height - pad.t - pad.b;
    const sx = W / A_MAX;
    const sy = H / B_MAX;
    return {
      pad,
      W,
      H,
      x: (a: number) => pad.l + a * sx,
      y: (b: number) => pad.t + H - b * sy,
      inv: (px: number, py: number) => ({ a: (px - pad.l) / sx, b: (pad.t + H - py) / sy }),
      sx,
      sy,
    };
  };

  const drawMap = useCallback(() => {
    const prepared = mapRef.current && prepareCanvas(mapRef.current);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const L = layout(width, height);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    // larger cells first so finer ones paint over them
    const sorted = [...cells.values()].sort((p, q) => q.size - p.size);
    for (const c of sorted) {
      const colour = c.period === 3 ? 'rgba(16, 185, 129, 0.55)' : c.period ? categorical(Math.floor(c.period / 2), 0.9) : 'rgba(100, 116, 139, 0.35)';
      ctx.fillStyle = colour;
      ctx.save();
      ctx.beginPath();
      // clip to the region of genuine triangles: β ≥ α and β ≤ (180 − α)/2
      ctx.moveTo(L.x(0), L.y(0));
      ctx.lineTo(L.x(60), L.y(60));
      ctx.lineTo(L.x(0), L.y(90));
      ctx.closePath();
      ctx.clip();
      ctx.fillRect(L.x(c.a - c.size / 2), L.y(c.b + c.size / 2), L.sx * c.size + 0.5, L.sy * c.size + 0.5);
      ctx.restore();
    }
    // reference lines: right angle (α + β = 90) and 100° (α + β = 80)
    const line = (s: number, colour: string, label: string) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const a0 = 0;
      const a1 = s / 2;
      ctx.moveTo(L.x(a0), L.y(s - a0));
      ctx.lineTo(L.x(a1), L.y(s - a1));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colour;
      ctx.font = '11px ui-sans-serif, system-ui';
      fillMathText(ctx, label, L.x(2) + 2, L.y(s - 2) - 4);
    };
    line(90, '#ecfdf5', 'right triangles');
    line(80, INK.warm, 'largest angle 100°');
    // axes
    ctx.strokeStyle = INK.grid;
    ctx.strokeRect(L.pad.l, L.pad.t, L.W, L.H);
    ctx.fillStyle = INK.muted;
    ctx.font = '10px ui-sans-serif, system-ui';
    for (let a = 0; a <= A_MAX; a += 10) fillMathText(ctx, `${a}°`, L.x(a) - 6, height - 18);
    for (let b = 0; b <= B_MAX; b += 15) fillMathText(ctx, `${b}°`, 8, L.y(b) + 3);
    ctx.fillText('smallest angle α →', L.pad.l + L.W - 100, height - 4);
    ctx.save();
    ctx.translate(12, L.pad.t + 120);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('middle angle β →', 0, 0);
    ctx.restore();
    if (picked) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(L.x(picked.a - 1), L.y(picked.b + 1), L.sx * 2, L.sy * 2);
    }
  }, [cells, picked]);

  const drawTri = useCallback(() => {
    const prepared = triRef.current && prepareCanvas(triRef.current);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    if (!picked) {
      ctx.fillStyle = INK.muted;
      ctx.font = '12px ui-sans-serif, system-ui';
      ctx.fillText('Click the map to inspect a triangle', 16, height / 2);
      return;
    }
    const tri = triangleAt(picked.a, picked.b);
    const xs = tri.map((p) => p.x);
    const ys = tri.map((p) => p.y);
    const view = fitView({ xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }, width, height, 18);
    polyline(ctx, view, tri, true);
    ctx.fillStyle = INK.felt;
    ctx.fill();
    ctx.strokeStyle = INK.wall;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (picked.path) {
      ctx.strokeStyle = categorical(Math.floor(picked.path.word.length / 2));
      ctx.lineWidth = 1.5;
      polyline(ctx, view, picked.path.bounces, true);
      ctx.stroke();
    }
  }, [picked]);

  useEffect(() => {
    drawMap();
    drawTri();
    const ro = new ResizeObserver(() => {
      drawMap();
      drawTri();
    });
    if (mapRef.current) ro.observe(mapRef.current);
    if (triRef.current) ro.observe(triRef.current);
    return () => ro.disconnect();
  }, [drawMap, drawTri]);

  const done = cells.size;
  const obtuse = [...cells.values()].filter((c) => c.period !== 3);
  const unresolved = obtuse.filter((c) => c.period === 0).length;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <canvas
          ref={mapRef}
          className="block w-full cursor-crosshair bg-[#0a0a1a]"
          style={{ height: HEIGHT }}
          aria-label="Map of all triangles coloured by the shortest periodic path found"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const L = layout(r.width, r.height);
            const { a, b } = L.inv(...pointerPos(e));
            const ai = Math.round(a);
            const bi = Math.round(b);
            if (ai < 1 || bi < ai || bi > (180 - ai) / 2) return;
            const acute = ai + bi > 90;
            setPicked({ a: ai, b: bi, path: acute ? periodicFromWord(triangleAt(ai, bi), [0, 1, 2]) : search(ai, bi, 120) });
          }}
        />
        <div className="flex flex-col bg-[#0a0a1a]">
          <canvas ref={triRef} className="block w-full" style={{ height: HEIGHT - 70 }} aria-label="The selected triangle and its shortest periodic path" />
          <div className="px-4 pb-3 text-xs text-slate-300">
            <MathText>{picked
              ? `α = ${picked.a}°, β = ${picked.b}°, γ = ${180 - picked.a - picked.b}°. ${
                  picked.path ? `Shortest path found closes after ${picked.path.word.length} bounces.` : 'No periodic path found with a larger search either.'
                }`
              : ' '}</MathText>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round((100 * done) / ORDER.length)}%`} label="of triangles checked" />
          <DemoStat value={obtuse.length - unresolved} label="obtuse triangles with a path found" />
          <DemoStat value={unresolved} label="obtuse triangles with none found yet" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={indexRef.current >= ORDER.length}>
            {running ? 'Pause search' : indexRef.current >= ORDER.length ? 'Search complete' : 'Resume search'}
          </ActionButton>
        </div>
        <DemoNote>
          One cell per whole-degree triangle. Green: acute, so Fagnano’s three-bounce orbit. Other
          colours: the length of the shortest periodic path the quick search found. Grey: nothing found
          within 26 random shots of 36 bounces — click one to search harder. Grey cells cluster near the
          thin triangles on the left, where the shortest periodic paths get long.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
