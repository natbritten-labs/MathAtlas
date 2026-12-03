'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import {
  type PeriodicPath,
  type Tri,
  angles,
  orient,
  periodicFromWord,
  searchPeriodic,
  triangleFromAngles,
} from '@/lib/billiards/triangle';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, View, categorical, dot, fitView, pointerPos, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Drag the corners of a triangle and the demo hunts for closed billiard
 * paths by shooting balls at random and testing what they do exactly. Each
 * path found comes with a band of parallel neighbours that close too.
 */

const HEIGHT = 420;
const deg = (r: number) => (r * 180) / Math.PI;

const PRESETS: { label: string; tri: () => Tri }[] = [
  { label: 'Acute', tri: () => triangleFromAngles((52 * Math.PI) / 180, (61 * Math.PI) / 180) },
  { label: 'Right', tri: () => triangleFromAngles(Math.PI / 2, (34 * Math.PI) / 180) },
  { label: '100° obtuse', tri: () => triangleFromAngles((100 * Math.PI) / 180, (47 * Math.PI) / 180) },
  { label: '120° obtuse', tri: () => triangleFromAngles((120 * Math.PI) / 180, (23 * Math.PI) / 180) },
];

function centred(tri: Tri): Tri {
  const cx = (tri[0].x + tri[1].x + tri[2].x) / 3;
  const cy = (tri[0].y + tri[1].y + tri[2].y) / 3;
  return tri.map((p) => ({ x: p.x - cx, y: p.y - cy })) as Tri;
}

/** Position along a closed polyline at fraction f of its length. */
function along(pts: Vec[], f: number): Vec {
  const lens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    lens.push(l);
    total += l;
  }
  let d = (((f % 1) + 1) % 1) * total;
  for (let i = 0; i < pts.length; i++) {
    if (d <= lens[i]) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const t = lens[i] ? d / lens[i] : 0;
      return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    }
    d -= lens[i];
  }
  return pts[0];
}

export function TriangleLab() {
  const [tri, setTri] = useState<Tri>(() => centred(PRESETS[0].tri()));
  const [found, setFound] = useState<PeriodicPath[]>([]);
  const [selected, setSelected] = useState(0);
  const [searching, setSearching] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);
  const dragRef = useRef<number | null>(null);
  const phaseRef = useRef(0);

  const angs = angles(tri);
  const largest = Math.max(...angs);

  useEffect(() => {
    setSearching(true);
    const id = window.setTimeout(() => {
      const t = orient(tri);
      const paths = searchPeriodic(t, mulberry32(1), 90, 44, 44).slice(0, 10);
      setFound(paths);
      setSelected(0);
      setSearching(false);
    }, 120);
    return () => window.clearTimeout(id);
  }, [tri]);

  const current = found[selected];
  const band = useMemo(() => {
    if (!current) return [];
    const t = orient(tri);
    return [0.06, 0.2, 0.35, 0.65, 0.8, 0.94]
      .map((at) => periodicFromWord(t, current.word, at))
      .filter((p): p is PeriodicPath => !!p);
  }, [current, tri]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const view = fitView({ xMin: -1.6, xMax: 1.6, yMin: -1.1, yMax: 1.1 }, width, height, 12);
    viewRef.current = view;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    polyline(ctx, view, tri, true);
    ctx.fillStyle = INK.felt;
    ctx.fill();
    ctx.strokeStyle = INK.wall;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (current) {
      const colour = categorical(selected);
      ctx.lineWidth = 1;
      ctx.strokeStyle = categorical(selected, 0.25);
      for (const p of band) {
        polyline(ctx, view, p.bounces, true);
        ctx.stroke();
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      polyline(ctx, view, current.bounces, true);
      ctx.stroke();
      dot(ctx, view, along(current.bounces, phaseRef.current), 5.5, '#ecfdf5');
    }

    tri.forEach((p, i) => {
      dot(ctx, view, p, 7, INK.warm);
      const [x, y] = view.toScreen(p);
      ctx.fillStyle = INK.text;
      ctx.font = '12px ui-sans-serif, system-ui';
      fillMathText(ctx, `${deg(angs[i]).toFixed(1)}°`, x + 10, y - 8);
    });
  };

  useAnimationLoop((dt) => {
    if (current) {
      const perimeter = current.bounces.reduce((s, p, i, arr) => {
        const q = arr[(i + 1) % arr.length];
        return s + Math.hypot(q.x - p.x, q.y - p.y);
      }, 0);
      phaseRef.current += (dt * 0.8) / Math.max(perimeter, 0.5);
    }
    draw();
  }, true);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        aria-label="A triangle with a closed billiard path; drag the corners"
        onPointerDown={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const [x, y] = pointerPos(e);
          const i = tri.findIndex((p) => {
            const [px, py] = view.toScreen(p);
            return Math.hypot(px - x, py - y) < 16;
          });
          if (i >= 0) {
            dragRef.current = i;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          const view = viewRef.current;
          const i = dragRef.current;
          if (!view || i === null) return;
          const p = view.toWorld(...pointerPos(e));
          const next = tri.map((q, k) => (k === i ? { x: Math.max(-1.55, Math.min(1.55, p.x)), y: Math.max(-1.05, Math.min(1.05, p.y)) } : q)) as Tri;
          const area = Math.abs((next[1].x - next[0].x) * (next[2].y - next[0].y) - (next[2].x - next[0].x) * (next[1].y - next[0].y));
          if (area > 0.05 && Math.min(...angles(next)) > (4 * Math.PI) / 180) setTri(next);
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${deg(largest).toFixed(1)}°`} label="largest angle" alarming={largest > Math.PI / 2 + 1e-9} />
          <DemoStat value={searching ? '…' : found.length} label="periodic families found" />
          <DemoStat value={current ? current.word.length : '—'} label="bounces before it closes" />
        </div>
        <DemoCallout>
          {largest < Math.PI / 2 - 1e-6
            ? 'Acute: Fagnano’s orbit, joining the feet of the three altitudes, always closes after three bounces.'
            : largest < Math.PI / 2 + 1e-6
              ? 'Right-angled: periodic paths are guaranteed — every right triangle has them (proved in the 1990s).'
              : largest <= (100 * Math.PI) / 180 + 1e-9
                ? 'Obtuse up to 100°: Schwartz proved, with a computer-assisted case analysis, that a periodic path exists.'
                : 'Obtuse beyond 100°: nobody knows whether every such triangle has a periodic path.'}
        </DemoCallout>
        {found.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {found.map((p, i) => (
              <button
                key={p.word.join('')}
                type="button"
                onClick={() => setSelected(i)}
                className={`rounded-md border px-2 py-1 font-mono text-xs ${i === selected ? 'border-primary bg-primary/15' : 'opacity-70 hover:opacity-100'}`}
                style={{ color: categorical(i) }}
                title={`Sides hit, in order: ${p.word.join(' ')}`}
              >
                {p.word.length}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setTri(centred(p.tri()))}>
              <MathText>{p.label}</MathText>
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Drag a corner to reshape the triangle. The search fires 90 balls in random directions; whenever
          one starts to repeat a pattern of sides, the pattern is checked exactly by unfolding (next demo).
          The faint lines are other members of the same parallel family. Finding nothing is not a proof
          that nothing exists.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
