'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';
import { bestEntry, pathAngles, positionOnRoute, rescueTime, type Beach } from '@/lib/calculus/optimization1d';
import { drawGaps, inPanel, stackPanels, type Panel } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * The lifeguard problem. Running on sand is fast, swimming is slow, so the
 * straight line to a swimmer is not the quickest route: it pays to run
 * further along the beach and swim less. The total time T(x) depends on the
 * entry point x; at its minimum T′(x) = 0, which says sin θ₁ / v₁ = sin θ₂ / v₂,
 * Snell’s law of refraction. Drag the lifeguard, the swimmer and the entry
 * point; the graph of T(x) underneath shares the beach’s x-axis.
 */

const HEIGHT = 480;
const BOX = { xMin: -32, xMax: 32, yMin: -17, yMax: 17 };

type Handle = 'guard' | 'swimmer' | 'entry';

const fmt = (v: number, d = 3) => formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−');
const deg = (r: number) => `${fmt((r * 180) / Math.PI, 3)}°`;

/** An arc between two directions given as world angles, the short way round. */
function angleArc(ctx: CanvasRenderingContext2D, view: PlotView, x: number, y: number, a1: number, a2: number, r: number, color: string) {
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  if (Math.abs(d) < 1e-3) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // screen angles run clockwise because the canvas y-axis points down
  ctx.arc(view.sx(x), view.sy(y), r, -a1, -(a1 + d), d > 0);
  ctx.stroke();
}

const ROUTES = [
  { id: 'straight', label: 'straight line', color: INK.violet },
  { id: 'out', label: 'run, then swim straight out', color: INK.ddf },
  { id: 'yours', label: 'your route', color: INK.white },
  { id: 'best', label: 'quickest route', color: INK.good },
] as const;

export function Lifeguard() {
  const [pos, setPos] = useState({ gx: -20, gy: -10, sx: 14, sy: 9 });
  const [v1, setV1] = useState(6);
  const [v2, setV2] = useState(1.5);
  const [entry, setEntry] = useState(-2);
  const [showBest, setShowBest] = useState(true);
  const [race, setRace] = useState<number | null>(null);
  const panelsRef = useRef<Panel[] | null>(null);
  const dragRef = useRef<Handle | 'graph' | null>(null);

  const beach: Beach = useMemo(() => ({ ...pos, v1, v2 }), [pos, v1, v2]);
  const best = useMemo(() => bestEntry(beach), [beach]);
  const straightX = pos.gx + (pos.sx - pos.gx) * (-pos.gy / (pos.sy - pos.gy));
  const T = rescueTime(beach, entry);
  const Tbest = rescueTime(beach, best);
  const angles = pathAngles(beach, entry);
  const r1 = Math.sin(angles.theta1) / v1;
  const r2 = Math.sin(angles.theta2) / v2;
  const routeX: Record<(typeof ROUTES)[number]['id'], number> = { straight: straightX, out: pos.sx, yours: entry, best };
  const routeT = Object.fromEntries(ROUTES.map((r) => [r.id, rescueTime(beach, routeX[r.id])])) as Record<string, number>;
  const raceEnd = Math.max(...Object.values(routeT));
  const atBest = Math.abs(entry - best) < 0.15;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels([BOX, BOX], [2.7, 1], width, height, 10);
      const beachView = makeView(BOX, width, panels[0].height, { equal: true });
      panels[0] = { ...panels[0], view: beachView };
      // the T graph shares the beach’s x range
      const xs: number[] = [];
      let tMax = 0;
      for (let i = 0; i <= 200; i++) {
        const t = rescueTime(beach, beachView.xMin + ((beachView.xMax - beachView.xMin) * i) / 200);
        xs.push(t);
        tMax = Math.max(tMax, t);
      }
      const top = Math.min(tMax, Tbest * 1.9);
      const span = top - Tbest;
      panels[1] = {
        ...panels[1],
        view: makeView({ xMin: beachView.xMin, xMax: beachView.xMax, yMin: Tbest - span * 0.12, yMax: top + span * 0.05 }, width, panels[1].height),
      };
      panelsRef.current = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      // ---- the beach
      inPanel(ctx, panels[0], () => {
        const v = panels[0].view;
        const shore = v.sy(0);
        ctx.fillStyle = '#0b1e3a';
        ctx.fillRect(0, 0, v.width, shore);
        ctx.fillStyle = '#2a2213';
        ctx.fillRect(0, shore, v.width, v.height - shore);
        // gentle wave lines and sand speckle
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.10)';
        ctx.lineWidth = 1;
        for (let wy = 3; wy < v.yMax; wy += 3) {
          ctx.beginPath();
          for (let px = 0; px <= v.width; px += 6) {
            const py = v.sy(wy) + 2 * Math.sin(px / 14 + wy);
            if (px) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
        drawSegment(ctx, v, v.xMin, 0, v.xMax, 0, { color: 'rgba(226, 232, 240, 0.6)', width: 1.5 });
        drawScreenText(ctx, `water: swim at ${fmt(v2)} m/s`, 10, 8, { color: '#7dd3fc' });
        drawScreenText(ctx, `sand: run at ${fmt(v1)} m/s`, 10, v.height - 22, { color: '#fcd34d' });

        // reference routes
        drawSegment(ctx, v, pos.gx, pos.gy, pos.sx, pos.sy, { color: 'rgba(167, 139, 250, 0.45)', width: 1.25, dash: [6, 5] });
        if (race !== null) {
          drawSegment(ctx, v, pos.gx, pos.gy, pos.sx, 0, { color: 'rgba(251, 191, 36, 0.45)', width: 1.25, dash: [2, 4] });
          drawSegment(ctx, v, pos.sx, 0, pos.sx, pos.sy, { color: 'rgba(251, 191, 36, 0.45)', width: 1.25, dash: [2, 4] });
        }
        if (showBest) {
          drawSegment(ctx, v, pos.gx, pos.gy, best, 0, { color: INK.good, width: 2, dash: [7, 4] });
          drawSegment(ctx, v, best, 0, pos.sx, pos.sy, { color: INK.good, width: 2, dash: [7, 4] });
        }
        // your route with its angles to the normal
        drawSegment(ctx, v, entry, v.yMin, entry, v.yMax, { color: 'rgba(226, 232, 240, 0.25)', width: 1, dash: [3, 4] });
        drawSegment(ctx, v, pos.gx, pos.gy, entry, 0, { color: INK.white, width: 2.5 });
        drawSegment(ctx, v, entry, 0, pos.sx, pos.sy, { color: INK.white, width: 2.5 });
        angleArc(ctx, v, entry, 0, -Math.PI / 2, Math.atan2(pos.gy, pos.gx - entry), 30, '#fcd34d');
        angleArc(ctx, v, entry, 0, Math.PI / 2, Math.atan2(pos.sy, pos.sx - entry), 30, '#7dd3fc');
        // label each angle just outside its arc, on the bisector
        const at = (ang: number, text: string, color: string) => {
          ctx.font = 'italic 13px ui-serif, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = color;
          ctx.fillText(text, v.sx(entry) + 44 * Math.cos(ang), v.sy(0) - 44 * Math.sin(ang));
        };
        // θ₁ is measured from the downward normal towards the lifeguard, θ₂ from the upward normal
        at(-Math.PI / 2 - angles.theta1 / 2, 'θ₁', '#fcd34d');
        at(Math.PI / 2 - angles.theta2 / 2, 'θ₂', '#7dd3fc');

        // the people
        ctx.save();
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        drawPoint(ctx, v, pos.gx, pos.gy, { color: '#f43f5e', r: 8 });
        ctx.restore();
        drawLabel(ctx, v, 'lifeguard', pos.gx, pos.gy, { dx: 0, dy: 12, align: 'center', baseline: 'top', color: '#fda4af' });
        ctx.save();
        ctx.shadowColor = INK.f;
        ctx.shadowBlur = 12;
        drawPoint(ctx, v, pos.sx, pos.sy, { color: INK.f, r: 8 });
        ctx.restore();
        drawLabel(ctx, v, 'swimmer', pos.sx, pos.sy, { dx: 0, dy: -12, align: 'center', color: '#bae6fd' });
        // entry handle: a diamond on the shoreline
        const ex = v.sx(entry);
        ctx.fillStyle = INK.white;
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ex, shore - 8);
        ctx.lineTo(ex + 7, shore);
        ctx.lineTo(ex, shore + 8);
        ctx.lineTo(ex - 7, shore);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // the race
        if (race !== null) {
          for (const r of ROUTES) {
            const [rx, ry] = positionOnRoute(beach, routeX[r.id], race);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.shadowColor = r.color;
            ctx.shadowBlur = 14;
            drawPoint(ctx, v, rx, ry, { color: r.color, r: 5, ring: false });
            ctx.restore();
            if (race >= routeT[r.id])
              drawScreenText(ctx, `${fmt(routeT[r.id], 4)} s`, v.sx(rx) + 8, v.sy(ry) + 6 + 13 * ROUTES.indexOf(r), {
                color: r.color,
                font: '11px ui-sans-serif, system-ui, sans-serif',
              });
          }
        }
      });

      // ---- T(x)
      inPanel(ctx, panels[1], () => {
        const v = panels[1].view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'entry point x (m)', yLabel: 'T(x) (s)', grid: true });
        drawFunction(ctx, v, (t) => rescueTime(beach, t), { color: INK.f, width: 2.25 });
        drawPoint(ctx, v, best, Tbest, { color: INK.good, r: 5 });
        drawLabel(ctx, v, `min ${fmt(Tbest, 4)} s`, best, Tbest, { color: INK.good, dx: 8, dy: 2, baseline: 'top' });
        // tangent at your entry point: slope T′(x)
        const h = (v.xMax - v.xMin) * 0.07;
        drawSegment(ctx, v, entry - h, T - angles.slope * h, entry + h, T + angles.slope * h, { color: INK.df, width: 2 });
        drawPoint(ctx, v, entry, T, { color: INK.white, r: 5 });
      });
    },
    [beach, best, entry, T, Tbest, showBest, race, angles]
  );

  useAnimationFrame((dt) => {
    if (race === null) return;
    const next = race + (dt * raceEnd) / 4.5;
    setRace(next >= raceEnd + 0.6 ? raceEnd + 0.6 : next);
  }, race !== null && race < raceEnd + 0.6);

  const pick = (px: number, py: number): Handle | 'graph' | null => {
    const panels = panelsRef.current;
    if (!panels) return null;
    if (py > panels[1].top) return 'graph';
    const v = panels[0].view;
    const near = (x: number, y: number) => Math.hypot(v.sx(x) - px, v.sy(y) - py) < 18;
    if (near(pos.gx, pos.gy)) return 'guard';
    if (near(pos.sx, pos.sy)) return 'swimmer';
    if (Math.abs(v.sx(entry) - px) < 16 && Math.abs(v.sy(0) - py) < 24) return 'entry';
    return null;
  };

  const drag = (handle: Handle | 'graph', px: number, py: number) => {
    const panels = panelsRef.current;
    if (!panels) return;
    const v = panels[0].view;
    const x = clamp(v.wx(px), v.xMin + 1, v.xMax - 1);
    const y = v.wy(py);
    if (handle === 'graph' || handle === 'entry') setEntry(x);
    else if (handle === 'guard') setPos((p) => ({ ...p, gx: x, gy: clamp(y, v.yMin + 1, -1) }));
    else setPos((p) => ({ ...p, sx: x, sy: clamp(y, 1, v.yMax - 1) }));
  };

  const ratiosAgree = Math.abs(r1 - r2) < 0.004 * Math.max(Math.abs(r1), Math.abs(r2), 0.05);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label="A beach seen from above: sand below the shoreline, water above. A lifeguard on the sand, a swimmer in the water, and a route through a chosen entry point on the shore. Beneath, the total time T as a function of the entry point."
        onPointerDown={(e) => {
          const [px, py] = pointerPos(e);
          const h = pick(px, py);
          if (!h) return;
          dragRef.current = h;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(h, px, py);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const [px, py] = pointerPos(e);
          drag(dragRef.current, px, py);
        }}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(T, 4)} s`} label="your time T(x)" />
          <DemoStat value={`${fmt(Tbest, 4)} s`} label="quickest time" tone="emerald" />
          <DemoStat value={`${fmt(r1, 3)}`} label={`sin θ₁ / v₁   (θ₁ = ${deg(angles.theta1)})`} tone="amber" />
          <DemoStat value={`${fmt(r2, 3)}`} label={`sin θ₂ / v₂   (θ₂ = ${deg(angles.theta2)})`} tone="cyan" />
        </div>
        <DemoCallout tone={atBest ? 'emerald' : undefined}>
          {atBest || ratiosAgree ? (
            <>
              Quickest route: the two ratios agree, sin θ₁ / v₁ = sin θ₂ / v₂ ≈ {fmt(r1, 3)}. That is Snell’s law, and it is
              exactly the equation T′(x) = 0. The straight line would take {fmt(routeT.straight, 4)} s.
            </>
          ) : (
            <>
              T′(x) = sin θ₁ / v₁ − sin θ₂ / v₂ = <strong>{fmt(angles.slope, 3)}</strong> s per metre.{' '}
              {angles.slope > 0
                ? 'Positive: entering the water a little further back would save time.'
                : 'Negative: running a little further along the beach before entering would save time.'}{' '}
              You are {fmt(T - Tbest, 3)} s slower than the best route.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Running speed v₁ (on sand)" value={v1} displayValue={`${fmt(v1)} m/s`} min={1} max={9} step={0.1} tone="amber" onValueChange={setV1} />
          <LabeledSlider label="Swimming speed v₂ (in water)" value={v2} displayValue={`${fmt(v2)} m/s`} min={0.5} max={9} step={0.1} tone="cyan" onValueChange={setV2} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRace(0)}>
            Race the routes
          </ActionButton>
          <ActionButton onClick={() => setEntry(best)}>Take the quickest route</ActionButton>
          <ToggleButton pressed={showBest} onPressedChange={setShowBest} tone="emerald">
            Show the quickest route
          </ToggleButton>
        </div>
        {race !== null && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {ROUTES.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                {r.label}: <span className="font-mono tabular-nums">{fmt(routeT[r.id], 4)} s</span>
              </span>
            ))}
          </div>
        )}
        <DemoNote>
          Drag the lifeguard, the swimmer, or the white diamond on the shoreline (or drag along the lower graph). Angles are
          measured from the normal to the shore. Set both speeds equal and the quickest route becomes the straight line.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
