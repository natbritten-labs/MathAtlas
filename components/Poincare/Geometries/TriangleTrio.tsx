'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import { placeTriangle, triangleFromVertices, type Model, type TriangleMeasure } from '@/lib/poincare/geometries';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MODEL_COLOUR, MODEL_SOFT, PICTURE_LIMIT, geodesicPicture, tangentPoint, toModel, toPicture } from './modelPicture';

/**
 * Demo 2, first tab: a geodesic triangle in each of the three geometries, with corners to drag. With
 * "Same side lengths" on, dragging a corner in one picture rebuilds the triangles in the other two
 * with the same three side lengths, so only the curvature differs.
 */

type Corner = 'A' | 'B' | 'C';
const MODELS: Model[] = ['spherical', 'flat', 'hyperbolic'];
const TITLE: Record<Model, string> = { spherical: 'On a sphere (curvature +1)', flat: 'In the flat plane (curvature 0)', hyperbolic: 'In the hyperbolic plane (curvature −1)' };
const VIEW = { xMin: -1.1, xMax: 1.1, yMin: -1.1, yMax: 1.1 };
const DEG = 180 / Math.PI;

type Sides = [number, number, number];

interface Sync {
  /** The picture the reader dragged in (the others follow it), or null to rebuild all three. */
  source: Model | null;
  sides: Sides;
  key: number;
}

function placedCorners(model: Model, sides: Sides): Record<Corner, Vec> | null {
  const pts = placeTriangle(model, sides[0], sides[1], sides[2]);
  if (!pts) return null;
  const pics = pts.map((q) => toPicture(model, q));
  if (pics.some((p) => p === null)) return null;
  return { A: pics[0]!, B: pics[1]!, C: pics[2]! };
}

function measure(model: Model, pts: Record<Corner, Vec>): TriangleMeasure | null {
  return triangleFromVertices(model, toModel(model, pts.A), toModel(model, pts.B), toModel(model, pts.C));
}

const fallbackCorners = (): Record<Corner, Vec> => ({ A: { x: -0.4, y: -0.25 }, B: { x: 0.4, y: -0.25 }, C: { x: 0, y: 0.45 } });

function drawBackdrop(b: Board, model: Model) {
  const { ctx } = b;
  const [cx, cy] = b.toScreen({ x: 0, y: 0 });
  if (model === 'flat') {
    b.grid(0.25, 'rgba(148, 163, 184, 0.12)');
    return;
  }
  const r1 = b.scale;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r1);
  glow.addColorStop(0, model === 'spherical' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.10)');
  glow.addColorStop(1, model === 'spherical' ? 'rgba(56, 189, 248, 0.05)' : 'rgba(56, 189, 248, 0.16)');
  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r1, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
  // Circles at fixed distances from the centre, and lines through it (geodesics in both pictures).
  const radii = model === 'spherical' ? [30, 60, 90, 120].map((deg) => Math.tan((deg * Math.PI) / 360)) : [1, 2, 3].map((d) => Math.tanh(d / 2));
  for (const r of radii) b.circle({ x: 0, y: 0 }, r, { colour: r > 0.999 && r < 1.001 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(148, 163, 184, 0.16)', width: 1 });
  const reach = model === 'spherical' ? 2 : 1;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 6;
    b.segment({ x: -reach * Math.cos(a), y: -reach * Math.sin(a) }, { x: reach * Math.cos(a), y: reach * Math.sin(a) }, { colour: 'rgba(148, 163, 184, 0.12)', width: 1 });
  }
  if (model === 'hyperbolic') b.circle({ x: 0, y: 0 }, 1, { colour: 'rgba(148, 163, 184, 0.55)', width: 1.5 });
}

function TrianglePanel({ model, sync, onMoved }: { model: Model; sync: Sync; onMoved: (model: Model, pts: Record<Corner, Vec>) => void }) {
  const [impossible, setImpossible] = useState(false);
  const onMovedRef = useRef(onMoved);
  onMovedRef.current = onMoved;
  const [initial] = useState(() => placedCorners(model, sync.sides) ?? fallbackCorners());

  const { ref, points, setPoints, bind } = useBoard<Corner>({
    view: VIEW,
    initial,
    constrain: (id, p, all) => {
      const limit = PICTURE_LIMIT[model];
      const r = Math.hypot(p.x, p.y);
      const q = model === 'flat' ? { x: Math.max(-limit, Math.min(limit, p.x)), y: Math.max(-limit, Math.min(limit, p.y)) } : r > limit ? { x: (p.x / r) * limit, y: (p.y / r) * limit } : p;
      setImpossible(false);
      onMovedRef.current(model, { ...all, [id]: q });
      return q;
    },
    draw: (b, pts) => {
      drawBackdrop(b, model);
      if (impossible) {
        b.text({ x: 0, y: 0.1 }, 'No triangle with these sides', { colour: INK.bad, align: 'center' });
        b.text({ x: 0, y: -0.08 }, model === 'spherical' ? 'fits on the unit sphere' : 'exists here', { colour: INK.bad, align: 'center' });
        return;
      }
      const q = { A: toModel(model, pts.A), B: toModel(model, pts.B), C: toModel(model, pts.C) };
      const edges: [Corner, Corner][] = [
        ['A', 'B'],
        ['B', 'C'],
        ['C', 'A'],
      ];
      const outline = edges.flatMap(([s, t]) => geodesicPicture(model, q[s], q[t]));
      const colour = MODEL_COLOUR[model];
      b.polygon(outline, { colour: 'none', fill: MODEL_SOFT[model] });
      for (const [s, t] of edges) b.path(geodesicPicture(model, q[s], q[t]), { colour, width: 2.5 });
      const m = measure(model, pts);
      // Angle marks only when the triangle is big enough on screen for them not to pile up.
      const px = Math.min(...edges.map(([s, t]) => Math.hypot(pts[s].x - pts[t].x, pts[s].y - pts[t].y))) * b.scale;
      if (m && px > 46) {
        const at: Record<Corner, [Corner, Corner, number]> = { A: ['B', 'C', m.angles[0]], B: ['C', 'A', m.angles[1]], C: ['A', 'B', m.angles[2]] };
        for (const v of ['A', 'B', 'C'] as Corner[]) {
          const [s, t, angle] = at[v];
          const ts = tangentPoint(model, q[v], q[s]);
          const tt = tangentPoint(model, q[v], q[t]);
          if (ts && tt) b.angle(pts[v], ts, tt, { colour: INK.loop, radiusPx: 20, text: `${(angle * DEG).toFixed(0)}°`, fill: true });
        }
      }
      for (const v of ['A', 'B', 'C'] as Corner[]) b.handle(pts[v], v, INK.handle);
    },
    deps: [impossible, model],
  });

  // Follow the triangle dragged in another picture.
  useEffect(() => {
    if (sync.source === model) return;
    const placed = placedCorners(model, sync.sides);
    if (placed) {
      setPoints(placed);
      setImpossible(false);
    } else setImpossible(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync.key]);

  const m = impossible ? null : measure(model, points);
  const sum = m ? m.angleSum * DEG : NaN;
  const excess = m ? m.excess : NaN;
  const tone = model === 'spherical' ? 'rose' : model === 'hyperbolic' ? 'teal' : undefined;

  return (
    <div className="space-y-2">
      <div className="px-1 text-xs font-semibold" style={{ color: MODEL_COLOUR[model] }}>
        {TITLE[model]}
      </div>
      <canvas ref={ref} {...bind} className="block h-[260px] w-full touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={`${TITLE[model]}: drag the corners A, B and C`} />
      <div className="grid grid-cols-3 gap-2 px-1">
        <DemoStat value={m ? `${sum.toFixed(1)}°` : '—'} label="angle sum" tone={tone} />
        <DemoStat value={m ? `${excess >= 0 ? '+' : '−'}${Math.abs(excess).toFixed(3)}` : '—'} label="sum − π (radians)" />
        <DemoStat value={m ? m.area.toFixed(3) : '—'} label="area" />
      </div>
      <p className="px-1 text-xs text-muted-foreground">
        {!m
          ? impossible
            ? model === 'spherical'
              ? 'On the unit sphere the three sides must add up to less than 2π.'
              : 'These sides break the triangle inequality.'
            : 'The corners are in a line: no triangle.'
          : model === 'flat'
            ? 'Sum exactly 180°, whatever the size.'
            : `Gauss–Bonnet: area ${m.area.toFixed(3)} = |sum − π| = ${Math.abs(excess).toFixed(3)}.`}
      </p>
    </div>
  );
}

const PRESETS: { label: string; sides: Sides }[] = [
  { label: 'Equilateral, side 2', sides: [2, 2, 2] },
  { label: 'Small, side 0.6', sides: [0.6, 0.6, 0.6] },
  { label: 'Large, side 2.8', sides: [2.8, 2.8, 2.8] },
  { label: 'Sides 1.2, 1.6, 2', sides: [1.2, 1.6, 2] },
];

export function TriangleTrio() {
  const [match, setMatch] = useState(true);
  const [sync, setSync] = useState<Sync>({ source: null, sides: PRESETS[0].sides, key: 0 });
  const [shared, setShared] = useState<Sides | null>(PRESETS[0].sides);
  const latest = useRef<Partial<Record<Model, Sides>>>({});
  const lastMoved = useRef<Model>('flat');
  const matchRef = useRef(match);
  matchRef.current = match;

  const onMoved = useCallback((model: Model, pts: Record<Corner, Vec>) => {
    const m = measure(model, pts);
    lastMoved.current = model;
    if (!m) {
      if (matchRef.current) setShared(null);
      return;
    }
    latest.current[model] = m.sides;
    if (!matchRef.current) return;
    setShared(m.sides);
    setSync((s) => ({ source: model, sides: m.sides, key: s.key + 1 }));
  }, []);

  const toggleMatch = (on: boolean) => {
    setMatch(on);
    if (!on) return;
    const sides = latest.current[lastMoved.current] ?? shared ?? PRESETS[0].sides;
    setShared(sides);
    setSync((s) => ({ source: lastMoved.current, sides, key: s.key + 1 }));
  };

  const preset = (sides: Sides) => {
    setShared(sides);
    for (const model of MODELS) latest.current[model] = sides;
    setSync((s) => ({ source: null, sides, key: s.key + 1 }));
  };

  return (
    <div className="space-y-4 p-4">
      <div className="grid gap-5 md:grid-cols-3">
        {MODELS.map((model) => (
          <TrianglePanel key={model} model={model} sync={sync} onMoved={onMoved} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ToggleButton pressed={match} onPressedChange={toggleMatch}>
          Same side lengths in all three
        </ToggleButton>
        {PRESETS.map((p) => (
          <ActionButton key={p.label} onClick={() => preset(p.sides)}>
            {p.label}
          </ActionButton>
        ))}
      </div>
      <DemoCallout>
        {match ? (
          shared ? (
            <>
              All three triangles have sides {shared.map((s) => s.toFixed(2)).join(', ')}. Same lengths, different angles: on the sphere the corners open wider than in the
              plane, in the hyperbolic plane they close up. The difference from 180° is exactly the area, in radians, for curvature ±1.
            </>
          ) : (
            <>The dragged corners are in a line, so there is no triangle to copy.</>
          )
        ) : (
          <>Each picture is on its own now. Make a big triangle in each and compare: the sphere’s angle sum grows with size, the hyperbolic one shrinks towards 0.</>
        )}
      </DemoCallout>
      <Legend>
        <Key colour={INK.spherical}>spherical triangle</Key>
        <Key colour={INK.flat}>flat triangle</Key>
        <Key colour={INK.hyperbolic}>hyperbolic triangle</Key>
        <Key colour={INK.loop}>the angles</Key>
        <Key colour={INK.handle}>corners to drag</Key>
      </Legend>
      <DemoNote>
        Every side is a geodesic, the shortest path in its geometry. The sphere is drawn by stereographic projection (the bright circle is the equator) and the hyperbolic
        plane as the Poincaré disc; both keep angles true, so the angles you see are the real ones. Near the centre all three pictures use the same scale. Areas come from
        l’Huilier’s formulas, which use only the side lengths, so the Gauss–Bonnet line is a genuine check.
      </DemoNote>
    </div>
  );
}
