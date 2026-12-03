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
  clear,
  drawArrow,
  drawAxes,
  drawLabel,
  drawLine,
  drawPoint,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile2, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { implicitSlope, nearestOnSegments, projectOntoCurve, zeroSet, type Segment } from '@/lib/calculus/implicit';
import { MathText } from '@/components/shared/MathText';

/**
 * Tangents to curves that are not graphs. A curve F(x, y) = 0 is drawn by
 * marching squares; the reader drags a point that is snapped onto it by
 * Newton’s method along the gradient. Differentiating F(x, y(x)) = 0 with
 * the chain rule gives F_x + F_y·dy/dx = 0, so the tangent slope is
 * −F_x/F_y, computed here from the symbolic partials. The gradient ∇F is
 * drawn too: it is always perpendicular to the curve.
 */

const HEIGHT = 440;
const GRID = 240;
const WALK_SPEED = 0.9; // world units per second along the curve

interface CurvePreset {
  label: string;
  value: string;
  box: PlotBox;
  start: [number, number];
}

const PRESETS: CurvePreset[] = [
  { label: 'circle', value: 'x^2 + y^2 - 4', box: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, start: [1.2, 1.6] },
  { label: 'ellipse', value: 'x^2/6 + y^2/2 - 1', box: { xMin: -3.2, xMax: 3.2, yMin: -2.4, yMax: 2.4 }, start: [1.5, 1.22] },
  { label: 'folium', value: 'x^3 + y^3 - 3x y', box: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, start: [1.2, 1.46] },
  { label: 'lemniscate', value: '(x^2 + y^2)^2 - 2(x^2 - y^2)', box: { xMin: -2, xMax: 2, yMin: -1.5, yMax: 1.5 }, start: [1.2, 0.35] },
  { label: 'heart', value: '(x^2 + y^2 - 1)^3 - x^2 y^3', box: { xMin: -1.8, xMax: 1.8, yMin: -1.5, yMax: 1.6 }, start: [0.9, 0.9] },
  { label: 'elliptic curve', value: 'y^2 - x^3 + x - 1', box: { xMin: -2.5, xMax: 3, yMin: -4, yMax: 4 }, start: [1, 1] },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '∞' : '−∞');

/** Snap (x, y) onto the curve: start from the nearest drawn segment, then polish with Newton. */
function snap(
  F: (x: number, y: number) => number,
  grad: (x: number, y: number) => [number, number],
  segments: Segment[],
  x: number,
  y: number
): [number, number] | null {
  const seed = nearestOnSegments(segments, x, y);
  if (!seed) return null;
  return projectOntoCurve(F, grad, seed[0], seed[1]) ?? seed;
}

export function ImplicitTangents() {
  const [source, setSource] = useState(PRESETS[2].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[2].value, ['x', 'y']));
  const [box, setBox] = useState<PlotBox>(PRESETS[2].box);
  const [point, setPoint] = useState<[number, number]>(PRESETS[2].start);
  const [walking, setWalking] = useState(false);
  const [showGrad, setShowGrad] = useState(true);
  const viewRef = useRef<PlotView | null>(null);
  const segRef = useRef<{ key: string; segments: Segment[] }>({ key: '', segments: [] });
  const dragRef = useRef(false);
  const dirRef = useRef(1);

  const m = useMemo(() => {
    const Fx = diff(expr, 'x');
    const Fy = diff(expr, 'y');
    const F = compile2(expr);
    const fx = compile2(Fx);
    const fy = compile2(Fy);
    const grad = (x: number, y: number): [number, number] => [fx(x, y), fy(x, y)];
    return { F, grad, FxText: toText(Fx), FyText: toText(Fy), text: toText(expr) };
  }, [expr]);

  /** the curve’s segments for the current view, recomputed only when the formula or the view changes */
  const segmentsFor = (v: PlotView): Segment[] => {
    const key = `${m.text}|${v.xMin.toFixed(4)}|${v.xMax.toFixed(4)}|${v.yMin.toFixed(4)}|${v.yMax.toFixed(4)}`;
    if (segRef.current.key !== key) {
      segRef.current = { key, segments: zeroSet(m.F, v.xMin, v.xMax, v.yMin, v.yMax, GRID) };
    }
    return segRef.current.segments;
  };

  const [px, py] = point;
  const [gx, gy] = m.grad(px, py);
  const slope = implicitSlope(gx, gy, 1e-7);

  useAnimationFrame((dt) => {
    const v = viewRef.current;
    if (!v) return;
    const [x, y] = point;
    const [ax, ay] = m.grad(x, y);
    const len = Math.hypot(ax, ay);
    if (!(len > 1e-9)) {
      // stuck at a singular point: nudge forward through it
      setPoint([x + 0.02 * dirRef.current, y]);
      return;
    }
    // the tangent direction (−F_y, F_x), rotated a quarter turn from the gradient
    const step = WALK_SPEED * dt * dirRef.current;
    const nx = x + (-ay / len) * step;
    const ny = y + (ax / len) * step;
    const next = projectOntoCurve(m.F, m.grad, nx, ny) ?? snap(m.F, m.grad, segmentsFor(v), nx, ny);
    if (!next) return;
    // turn back at the edge of the view
    if (next[0] < v.xMin || next[0] > v.xMax || next[1] < v.yMin || next[1] > v.yMax) {
      dirRef.current *= -1;
      return;
    }
    setPoint(next);
  }, walking);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(box, width, height, { equal: true });
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x', yLabel: 'y' });

      // the curve, with a soft glow
      const segments = segmentsFor(v);
      ctx.save();
      ctx.lineCap = 'round';
      for (const [w, color] of [
        [6, 'rgba(56, 189, 248, 0.18)'],
        [2.25, INK.f],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          ctx.moveTo(v.sx(x0), v.sy(y0));
          ctx.lineTo(v.sx(x1), v.sy(y1));
        }
        ctx.stroke();
      }
      ctx.restore();

      // tangent line
      if (slope !== null) {
        drawLine(ctx, v, px, py, slope, { color: INK.df, width: 2 });
      }
      // gradient arrow, a fixed 70 px long so it reads at any zoom
      const gl = Math.hypot(gx, gy);
      if (showGrad && gl > 1e-9) {
        const L = 70 / v.scaleX;
        const ex = px + (gx / gl) * L;
        const ey = py + (gy / gl) * L;
        drawArrow(ctx, v, px, py, ex, ey, { color: INK.highlight, width: 2 });
        drawLabel(ctx, v, '∇F', ex, ey, { color: INK.highlight, dx: 6, dy: -4 });
        // right-angle mark where gradient meets tangent
        const s = 9;
        const ux = gx / gl;
        const uy = -gy / gl; // screen y is down
        const tx = -uy;
        const ty = ux;
        const ox = v.sx(px);
        const oy = v.sy(py);
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox + ux * s, oy + uy * s);
        ctx.lineTo(ox + ux * s + tx * s, oy + uy * s + ty * s);
        ctx.lineTo(ox + tx * s, oy + ty * s);
        ctx.stroke();
      }
      drawPoint(ctx, v, px, py, { color: INK.white, r: 6.5 });

      drawScreenText(ctx, `${m.text} = 0`, 10, 8, { color: INK.f, font: '13px ui-sans-serif, system-ui, sans-serif' });
      const slopeText = slope === null ? 'singular point: no single tangent' : Number.isFinite(slope) ? `tangent slope ${fmt(slope, 4)}` : 'vertical tangent';
      drawScreenText(ctx, slopeText, 10, 26, { color: INK.df, font: '13px ui-sans-serif, system-ui, sans-serif' });
    },
    [box, m, px, py, gx, gy, slope, showGrad]
  );

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = viewRef.current;
    if (!v) return;
    const [sx, sy] = pointerPos(e);
    const p = snap(m.F, m.grad, segmentsFor(v), v.wx(sx), v.wy(sy));
    if (p) setPoint(p);
  };

  /** Put the point on the curve of `e`, starting the search from (x, y). */
  const placeOn = (e: Expr, x: number, y: number, v: PlotView | null) => {
    const F = compile2(e);
    const fx = compile2(diff(e, 'x'));
    const fy = compile2(diff(e, 'y'));
    const grad = (a: number, b: number): [number, number] => [fx(a, b), fy(a, b)];
    let p = projectOntoCurve(F, grad, x, y);
    if (!p && v) {
      const seed = nearestOnSegments(zeroSet(F, v.xMin, v.xMax, v.yMin, v.yMax, GRID), x, y);
      p = seed ? projectOntoCurve(F, grad, seed[0], seed[1]) ?? seed : null;
    }
    if (p) setPoint(p);
  };

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    setWalking(false);
    const preset = PRESETS.find((p) => p.value === src);
    if (preset) {
      setBox(preset.box);
      setPoint(preset.start);
      placeOn(e, preset.start[0], preset.start[1], null);
    } else {
      // a typed curve: keep the view and pull the point onto the new curve
      placeOn(e, px, py, viewRef.current);
    }
  };

  const slopeFormula =
    slope === null
      ? 'F_x = F_y = 0 here, so −F_x/F_y is 0/0: the curve crosses itself or has a cusp.'
      : !Number.isFinite(slope)
        ? `F_y = 0 here while F_x = ${fmt(gx, 3)}, so the tangent is vertical.`
        : `dy/dx = −F_x/F_y = −(${fmt(gx, 4)})/(${fmt(gy, 4)}) = ${fmt(slope, 4)}`;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`The curve ${m.text} = 0 with a point at (${fmt(px, 3)}, ${fmt(py, 3)}), its tangent line and its gradient arrow`}
        onPointerDown={(e) => {
          dragRef.current = true;
          setWalking(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => dragRef.current && moveTo(e)}
        onPointerUp={() => (dragRef.current = false)}
        onPointerCancel={() => (dragRef.current = false)}
      />
      <DemoControls>
        <FunctionInput
          label="F(x, y) ="
          vars={['x', 'y']}
          value={source}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))}
          onChange={choose}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`(${fmt(px, 3)}, ${fmt(py, 3)})`} label="point (x, y)" />
          <DemoStat value={fmt(gx)} label={<MathText>{'F_x'}</MathText>} tone="amber" />
          <DemoStat value={fmt(gy)} label={<MathText>{'F_y'}</MathText>} tone="amber" />
          <DemoStat value={slope === null ? 'none' : fmt(slope)} label={<MathText>{'dy/dx = −F_x/F_y'}</MathText>} tone="rose" />
          <DemoStat value={fmt(Math.hypot(gx, gy), 3)} label="|∇F|" tone="amber" />
        </div>
        <DemoCallout>
          <p className="font-mono text-xs sm:text-sm">
            F<sub>x</sub> = <MathText>{m.FxText}</MathText>
            <br />
            F<sub>y</sub> = <MathText>{m.FyText}</MathText>
          </p>
          <p className="mt-2"><MathText>{slopeFormula}</MathText></p>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setWalking((w) => !w)}>
            {walking ? 'Stop walking' : 'Walk along the curve'}
          </ActionButton>
          <ToggleButton pressed={showGrad} onPressedChange={setShowGrad} tone="amber">
            Show ∇F
          </ToggleButton>
        </div>
        <DemoNote>
          Drag anywhere: the point snaps to the nearest part of the curve. The curve is traced by marching squares on a
          {` ${GRID} × ${GRID}`} grid, so a curve that only touches zero without changing sign (such as x² + y² = 0) will not
          show. At a self-crossing, like the folium’s loop at the origin, both partials vanish and the curve has two
          tangents, not one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
