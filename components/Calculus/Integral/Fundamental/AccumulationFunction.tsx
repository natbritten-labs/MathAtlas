'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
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
  pointerPos,
  shadeArea,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { zerosOf } from '@/lib/calculus/graphShape';
import { accumulationTable, interpolate } from '@/lib/calculus/accumulation';
import { drawGaps, inPanel, panelAt, stackPanels, withZero, type Panel } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * The accumulation function A(x) = ∫ₐˣ f(t) dt. Above, the area under f from
 * the base point a to a moving x is shaded; below, A(x) is traced as x
 * sweeps. A climbs while f is positive and falls while f is negative, peaks
 * where f crosses zero going down, and its slope at every x is f(x) itself —
 * the first half of the fundamental theorem, seen as it happens. Moving a
 * only shifts A up or down.
 */

const HEIGHT = 470;
const SWEEP_SECONDS = 8;
const TABLE_N = 800;

interface Preset {
  label: string;
  value: string;
  range: [number, number];
  a: number;
}

const PRESETS: Preset[] = [
  { label: 'sin t', value: 'sin(t)', range: [-0.5, 2 * Math.PI + 0.5], a: 0 },
  { label: 't² − 2', value: 't^2 - 2', range: [-2.5, 2.5], a: -2.5 },
  { label: 'e^(−t²)', value: 'e^(-t^2)', range: [-3, 3], a: 0 },
  { label: '1/t', value: '1/t', range: [0.15, 6], a: 1 },
  { label: 'cos 2t + 0.3', value: 'cos(2t) + 0.3', range: [-0.5, 6], a: 0 },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−') : '—');

export function AccumulationFunction() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value, ['t']));
  const [range, setRange] = useState<[number, number]>(PRESETS[0].range);
  const [a, setA] = useState(PRESETS[0].a);
  const [x, setX] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const panelsRef = useRef<Panel[] | null>(null);
  const dragRef = useRef<'a' | 'x' | null>(null);

  const m = useMemo(() => {
    const f = compile1(expr, 't');
    const [y0, y1] = withZero(autoRange(f, range[0], range[1]));
    const zeros = zerosOf(f, range[0], range[1], 600)
      .filter((z) => z.crossing)
      .map((z) => {
        const h = (range[1] - range[0]) * 1e-3;
        return { x: z.x, peak: f(z.x - h) > 0 && f(z.x + h) < 0 };
      });
    return { f, fBox: { xMin: range[0], xMax: range[1], yMin: y0, yMax: y1 }, zeros };
  }, [expr, range]);

  const table = useMemo(() => accumulationTable(m.f, a, range[0], range[1], TABLE_N), [m, a, range]);
  const aBox = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of table.A) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const [y0, y1] = withZero([lo, hi]);
    const pad = (y1 - y0) * 0.08;
    return { xMin: range[0], xMax: range[1], yMin: y0 - pad, yMax: y1 + pad };
  }, [table, range]);

  const A = (t: number) => interpolate(table.xs, table.A, t);
  const fx = m.f(x);
  const Ax = A(x);

  useAnimationFrame((dt) => {
    const next = x + ((range[1] - range[0]) * dt) / SWEEP_SECONDS;
    if (next >= range[1]) {
      setX(range[1]);
      setPlaying(false);
    } else setX(next);
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels([m.fBox, aBox], [1, 1], width, height, 10);
      panelsRef.current = panels;
      const [top, bottom] = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      inPanel(ctx, top, () => {
        const v = top.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 't', piTicks: source === 'sin(t)' });
        shadeArea(ctx, v, m.f, a, x, { n: 500 });
        drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
        drawSegment(ctx, v, x, 0, x, fx, { color: INK.white, width: 1.5 });
        drawPoint(ctx, v, x, fx, { color: INK.f, r: 5 });
        // base point a: an amber diamond on the axis
        const ax = v.sx(a);
        const ay = v.sy(0);
        ctx.fillStyle = INK.ddf;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 8);
        ctx.lineTo(ax + 7, ay);
        ctx.lineTo(ax, ay + 8);
        ctx.lineTo(ax - 7, ay);
        ctx.closePath();
        ctx.fill();
        drawLabel(ctx, v, 'a', a, 0, { color: INK.ddf, dx: 8, dy: 10, baseline: 'top', font: 'italic 14px ui-serif, Georgia, serif' });
        drawLabel(ctx, v, 'x', x, 0, { color: INK.white, dx: 6, dy: 10, baseline: 'top', font: 'italic 14px ui-serif, Georgia, serif' });
        drawScreenText(ctx, `f(t) = ${toText(expr)}`, 10, 8, { color: INK.f });
        drawScreenText(ctx, 'shaded: area from a to x', 10, 26, { color: INK.areaStrong });
      });

      inPanel(ctx, bottom, () => {
        const v = bottom.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'x', piTicks: source === 'sin(t)' });
        if (showAll) drawFunction(ctx, v, A, { color: 'rgba(129, 140, 248, 0.45)', width: 1.5, dash: [5, 5] });
        // the part traced so far, from a to x
        ctx.save();
        ctx.shadowColor = INK.areaStrong;
        ctx.shadowBlur = 8;
        drawFunction(ctx, v, A, { color: INK.areaStrong, width: 2.75, from: Math.min(a, x), to: Math.max(a, x) });
        ctx.restore();
        for (const z of m.zeros) {
          const shown = showAll || (z.x - a) * (z.x - x) <= 0;
          if (!shown) continue;
          const py = v.sy(A(z.x));
          // labels go above a peak and below a valley, unless that would leave the panel
          const above = py > v.height - 24 ? true : py < 24 ? false : z.peak;
          drawPoint(ctx, v, z.x, A(z.x), { color: z.peak ? INK.good : INK.bad, r: 5, hollow: true });
          drawLabel(ctx, v, z.peak ? 'peak: f crosses 0 going down' : 'valley: f crosses 0 going up', z.x, A(z.x), {
            color: z.peak ? INK.good : '#fda4af', dx: 0, dy: above ? -10 : 12, baseline: above ? 'bottom' : 'top',
            align: v.sx(z.x) < 90 ? 'left' : v.sx(z.x) > v.width - 90 ? 'right' : 'center',
            font: '10px ui-sans-serif, system-ui, sans-serif',
          });
        }
        // A’s tangent at x has slope f(x)
        if (Number.isFinite(fx)) {
          const h = (v.xMax - v.xMin) * 0.1;
          drawSegment(ctx, v, x - h, Ax - fx * h, x + h, Ax + fx * h, { color: INK.f, width: 2 });
        }
        drawPoint(ctx, v, a, 0, { color: INK.ddf, r: 4.5 });
        ctx.save();
        ctx.shadowColor = INK.white;
        ctx.shadowBlur = 10;
        drawPoint(ctx, v, x, Ax, { color: INK.white, r: 5.5 });
        ctx.restore();
        drawScreenText(ctx, `A(x) = ∫ₐˣ f(t) dt`, 10, 8, { color: INK.areaStrong });
        drawScreenText(ctx, `tangent slope = f(x) = ${fmt(fx)}`, 10, 26, { color: INK.f });
      });

      // a guide from f(x) down to A(x)
      const px = top.view.sx(x);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.18)';
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(px, top.view.sy(0));
      ctx.lineTo(px, bottom.top + clamp(bottom.view.sy(Ax), 0, bottom.height));
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [m, aBox, table, a, x, fx, Ax, showAll, expr, source]
  );

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const p = PRESETS.find((q) => q.value === src);
    const r: [number, number] = p ? p.range : [-4, 4];
    setRange(r);
    setA(p ? p.a : 0);
    setX(r[0] + (r[1] - r[0]) * 0.6);
    setPlaying(false);
  };

  const drag = (px: number) => {
    const panels = panelsRef.current;
    if (!panels || !dragRef.current) return;
    const t = clamp(panels[0].view.wx(px), range[0], range[1]);
    if (dragRef.current === 'a') setA(t);
    else setX(t);
  };

  const rising = Number.isFinite(fx) && fx > 1e-9;
  const falling = Number.isFinite(fx) && fx < -1e-9;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Upper panel: f(t) = ${toText(expr)} with the area from a = ${fmt(a, 3)} to x = ${fmt(x, 3)} shaded. Lower panel: the accumulated area A(x) traced as x moves, with its tangent of slope f(x).`}
        onPointerDown={(e) => {
          const panels = panelsRef.current;
          if (!panels) return;
          const [px, py] = pointerPos(e);
          const top = panels[0];
          const nearA = panelAt(panels, py) === 0 && Math.hypot(px - top.view.sx(a), py - top.top - top.view.sy(0)) < 16;
          dragRef.current = nearA ? 'a' : 'x';
          setPlaying(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(px);
        }}
        onPointerMove={(e) => drag(pointerPos(e)[0])}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        <FunctionInput
          label="f(t) ="
          vars={['t']}
          value={source}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))}
          onChange={choose}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(x, 3)} label="x" />
          <DemoStat value={fmt(fx)} label="f(x)" tone="cyan" />
          <DemoStat value={fmt(Ax)} label="A(x), area so far" tone="indigo" />
          <DemoStat value={fmt((A(x + 1e-3) - A(x - 1e-3)) / 2e-3)} label="slope of A at x (measured)" tone="cyan" />
        </div>
        <DemoCallout>
          {rising ? (
            <>
              f(x) = {fmt(fx)} is positive, so each step to the right adds area: A is <strong>rising</strong>, with slope exactly
              f(x).
            </>
          ) : falling ? (
            <>
              f(x) = {fmt(fx)} is negative, so area below the axis counts against the total: A is <strong>falling</strong>,
              with slope f(x).
            </>
          ) : (
            <>f(x) = 0 here: A has a level tangent. A crossing from + to − is a peak of A; from − to + a valley.</>
          )}{' '}
          {x < a && 'Left of a the integral runs backwards, so the signs flip: A(x) = −∫ₓᵃ f(t) dt.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (x >= range[1] - 1e-9) setX(range[0]);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Sweep x'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setX(a);
              setPlaying(true);
            }}
          >
            Start from a
          </ActionButton>
          <ToggleButton pressed={showAll} onPressedChange={setShowAll} tone="indigo">
            Show all of A
          </ToggleButton>
        </div>
        <DemoNote>
          Drag in either panel to move x; drag the amber diamond to move the base point a. Moving a changes A by a constant
          (the area between the old and new base points), so the shape of A, and its slope, never change.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
