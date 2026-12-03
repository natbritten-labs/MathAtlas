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
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLine,
  drawPoint,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, type Expr } from '@/lib/calculus/expr';
import { autoRange, derivativeLimits, fillRemovable } from '@/lib/calculus/limits';

/**
 * The local-linearity microscope. The right panel magnifies a window around
 * P by up to a million times, with the same scale on both axes so slopes are
 * true. A differentiable curve straightens into its tangent line; a corner
 * stays a corner at every magnification, and x sin(1/x) never stops
 * wiggling.
 */

const HEIGHT = 340;
const MAX_EXP = 6;

const PRESETS = [
  { label: 'sin x', value: 'sin(x)', a: 1, range: [-3, 3] as [number, number] },
  { label: 'x³ − x', value: 'x^3 - x', a: 0.4, range: [-2, 2] as [number, number] },
  { label: '|x|', value: '|x|', a: 0, range: [-2, 2] as [number, number] },
  { label: 'x sin(1/x)', value: 'x sin(1/x)', a: 0, range: [-1, 1] as [number, number] },
  { label: 'x² sin(1/x)', value: 'x^2 sin(1/x)', a: 0, range: [-1, 1] as [number, number] },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');
const sup = (n: number) => String(n).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).replace('-', '⁻');

function zoomLabel(z: number): string {
  if (z < 1000) return `×${Math.round(z)}`;
  const e = Math.floor(Math.log10(z));
  const m = z / 10 ** e;
  return m < 1.05 ? `×10${sup(e)}` : `×${m.toFixed(1)}·10${sup(e)}`;
}

export function ZoomingIn() {
  const [source, setSource] = useState('sin(x)');
  const [expr, setExpr] = useState<Expr>(() => parse('sin(x)'));
  const [range, setRange] = useState<[number, number]>([-3, 3]);
  const [a, setA] = useState(1);
  const [zExp, setZExp] = useState(0);
  const [showTangent, setShowTangent] = useState(true);
  const [animating, setAnimating] = useState(false);
  const viewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);
  const aspectRef = useRef(1);

  const { f, box } = useMemo(() => {
    const g = fillRemovable(compile1(expr));
    const [yMin, yMax] = autoRange(g, range[0], range[1]);
    return { f: g, box: { xMin: range[0], xMax: range[1], yMin, yMax } };
  }, [expr, range]);

  const zoom = 10 ** zExp;
  const w = 2 / zoom;
  const fa = f(a);
  const deriv = useMemo(() => derivativeLimits(f, a), [f, a]);

  // what the microscope measures across its own window
  const measure = useMemo(() => {
    const half = w / 2;
    const mL = (fa - f(a - half)) / half;
    const mR = (f(a + half) - fa) / half;
    const m = (mL + mR) / 2;
    let dev = 0;
    for (let i = -100; i <= 100; i++) {
      const x = a + (half * i) / 100;
      const y = f(x);
      if (Number.isFinite(y)) dev = Math.max(dev, Math.abs(y - fa - m * (x - a)));
    }
    return { mL, mR, m, bend: dev / w };
  }, [f, a, fa, w]);

  useAnimationFrame((dt) => {
    const next = zExp + dt * 0.7;
    if (next >= MAX_EXP) {
      setZExp(MAX_EXP);
      setAnimating(false);
    } else setZExp(next);
  }, animating);

  const main = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      drawFunction(ctx, view, f);
      if (!Number.isFinite(fa)) return;
      // the microscope's window, never drawn smaller than a visible marker
      const hW = w * aspectRef.current;
      const px = view.sx(a);
      const py = view.sy(fa);
      const rw = Math.max(10, w * view.scaleX);
      const rh = Math.max(10, hW * view.scaleY);
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - rw / 2, py - rh / 2, rw, rh);
      if (rw <= 12) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
        ctx.beginPath();
        ctx.moveTo(px - 26, py);
        ctx.lineTo(px - rw / 2, py);
        ctx.moveTo(px + rw / 2, py);
        ctx.lineTo(px + 26, py);
        ctx.stroke();
      }
      drawPoint(ctx, view, a, fa, { r: 4.5 });
      drawScreenText(ctx, `window ${zoomLabel(zoom)}`, clamp(px + rw / 2 + 6, 4, width - 110), clamp(py - rh / 2 - 16, 4, height - 16), {
        color: INK.highlight,
        font: '11px ui-sans-serif, system-ui, sans-serif',
      });
    },
    [f, box, a, fa, w, zoom]
  );

  const scope = useCanvas(
    (ctx, width, height) => {
      aspectRef.current = height / width;
      const hW = w * aspectRef.current;
      const view = makeView({ xMin: a - w / 2, xMax: a + w / 2, yMin: fa - hW / 2, yMax: fa + hW / 2 }, width, height);
      clear(ctx, view);
      // a plain 10 × 10 grid: tick labels would all read the same at this magnification
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < 10; i++) {
        ctx.moveTo((width * i) / 10, 0);
        ctx.lineTo((width * i) / 10, height);
        ctx.moveTo(0, (height * i) / 10);
        ctx.lineTo(width, (height * i) / 10);
      }
      ctx.stroke();
      if (!Number.isFinite(fa)) return;
      if (showTangent && deriv.value !== null) drawLine(ctx, view, a, fa, deriv.value, { color: INK.df, width: 1.5, dash: [6, 5] });
      drawFunction(ctx, view, f, { samples: 1600, width: 2.5 });
      drawPoint(ctx, view, a, fa, { r: 5 });
      // scale bar: a tenth of the window
      const bar = width / 10;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, height - 14);
      ctx.lineTo(12 + bar, height - 14);
      ctx.stroke();
      drawScreenText(ctx, fmt(w / 10, 2), 16 + bar, height - 21, { font: '11px ui-monospace, monospace' });
      drawScreenText(ctx, `microscope ${zoomLabel(zoom)}`, width - 8, 8, { align: 'right', color: INK.highlight });
    },
    [f, a, fa, w, zoom, showTangent, deriv]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !draggingRef.current) return;
    setA(Math.round(clamp(view.wx(pointerPos(e)[0]), view.xMin, view.xMax) * 1000) / 1000);
  };

  const agree = Math.abs(measure.mL - measure.mR) < 0.02 * (1 + Math.abs(measure.m));
  const straight = agree && measure.bend < 0.005;
  let callout: React.ReactNode;
  if (!Number.isFinite(fa)) callout = <>f is not defined at this point. Move P.</>;
  else if (straight)
    callout = (
      <>
        At {zoomLabel(zoom)} the curve is indistinguishable from a straight line of slope {fmt(measure.m, 6)}
        {deriv.value !== null ? <>, the derivative f′({fmt(a)}) = {fmt(deriv.value, 6)}</> : null}. Zoomed in far
        enough, a differentiable function looks like its tangent line.
      </>
    );
  else if (agree)
    callout = (
      <>
        Still visibly bent at {zoomLabel(zoom)}: the curve strays {(measure.bend * 100).toFixed(1)}% of the window
        width from a straight line. Keep zooming.
      </>
    );
  else
    callout = (
      <>
        Across the window the curve rises with slope {fmt(measure.mL, 4)} on the left and {fmt(measure.mR, 4)} on the
        right. {deriv.value === null && deriv.left.kind === 'finite' && deriv.right.kind === 'finite'
          ? 'Those numbers stay put however far you zoom: a corner is a corner at every scale, and there is no single tangent.'
          : deriv.value === null
            ? 'Zoom further and those slopes keep jumping about instead of settling: no line is the limit, so there is no derivative here.'
            : 'They will meet if you zoom further.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={main.canvasRef}
          className="block w-full cursor-ew-resize touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Graph of f with the microscope window marked around the point P; drag to move P"
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            onPointer(e);
          }}
          onPointerMove={onPointer}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
        />
        <canvas
          ref={scope.canvasRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`The curve near P magnified ${zoomLabel(zoom)} with equal scales on both axes`}
        />
      </div>
      <DemoControls>
        <FunctionInput
          value={source}
          presets={PRESETS}
          onChange={(src, e) => {
            setSource(src);
            setExpr(e);
            const preset = PRESETS.find((p) => p.value === src);
            if (preset) {
              setA(preset.a);
              setRange(preset.range);
            }
          }}
        />
        <LabeledSlider
          label="Magnification"
          value={zExp}
          displayValue={zoomLabel(zoom)}
          min={0}
          max={MAX_EXP}
          step={0.01}
          onValueChange={(v) => {
            setAnimating(false);
            setZExp(v);
          }}
        />
        <LabeledSlider
          label="Point a"
          value={a}
          displayValue={fmt(a)}
          min={range[0]}
          max={range[1]}
          step={0.001}
          onValueChange={setA}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(measure.mL, 5)} label="slope across the left half" />
          <DemoStat value={fmt(measure.mR, 5)} label="slope across the right half" />
          <DemoStat value={`${(measure.bend * 100).toFixed(measure.bend < 0.001 ? 4 : 2)}%`} label="bend: distance from straight, % of window" />
          <DemoStat value={deriv.value !== null ? fmt(deriv.value, 5) : 'none'} label="f′(a)" tone="rose" alarming={deriv.value === null} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (animating) setAnimating(false);
              else {
                if (zExp >= MAX_EXP) setZExp(0);
                setAnimating(true);
              }
            }}
          >
            {animating ? 'Stop' : 'Zoom in to ×10⁶'}
          </ActionButton>
          <ToggleButton pressed={showTangent} onPressedChange={setShowTangent} tone="rose">
            Tangent line
          </ToggleButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The microscope uses the same scale on both axes, so a 45° line really has slope 1. Its two slopes are
          measured across the left and right halves of the window. For a smooth curve the bend shrinks in proportion to
          the window: ten times more magnification, ten times straighter. At the origin x sin(1/x) and x² sin(1/x) are
          given the value 0 that continuity demands; their wiggles near 0 are finer than any screen, so what you see
          there is a sampled impression.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
