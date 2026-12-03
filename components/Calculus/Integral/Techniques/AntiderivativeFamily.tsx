'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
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
  makeView,
  pointerPos,
  shadeArea,
  useCanvas,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, parse } from '@/lib/calculus/expr';
import type { Fn1 } from '@/lib/calculus/numeric';

/**
 * An indefinite integral is a whole family of curves. The slope field of f
 * (short dashes of slope f(x), the same all the way up each column) is
 * threaded by the curves F(x) + C, each a vertical shift of the others.
 * Drag anywhere to pick the member through that point; underneath, the area
 * under f from the base point x₀ is the height F climbs.
 */

const HEIGHT = 460;
const TOP_SHARE = 0.64;
const SAMPLES = 500;

interface Preset {
  value: string;
  label: string;
  /** the antiderivative, as text and as a function */
  F: string;
  Fsym: Fn1;
  box: PlotBox;
  x0: number;
}

const PRESETS: Preset[] = [
  { value: '2x', label: '2x', F: 'x²', Fsym: (x) => x * x, box: { xMin: -3, xMax: 3, yMin: -4, yMax: 8 }, x0: 0 },
  {
    value: 'cos(x)', label: 'cos x', F: 'sin x', Fsym: Math.sin,
    box: { xMin: -2 * Math.PI, xMax: 2 * Math.PI, yMin: -3.5, yMax: 3.5 }, x0: 0,
  },
  {
    value: '1/x', label: '1/x', F: 'ln|x|', Fsym: (x) => Math.log(Math.abs(x)),
    box: { xMin: 0, xMax: 6, yMin: -4, yMax: 4 }, x0: 1,
  },
  { value: 'e^x', label: 'eˣ', F: 'eˣ', Fsym: Math.exp, box: { xMin: -4, xMax: 2.5, yMin: -3, yMax: 9 }, x0: 0 },
  {
    value: '1/(1+x^2)', label: '1/(1 + x²)', F: 'arctan x', Fsym: Math.atan,
    box: { xMin: -6, xMax: 6, yMin: -3, yMax: 3 }, x0: 0,
  },
];

const DEFAULT_BOX: PlotBox = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };

const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');

/**
 * F(x) = ∫ₓ₀ˣ f at evenly spaced xs, by Simpson’s rule on each cell, marching
 * outwards from x₀. Stops (leaves NaN) where f stops being finite: an
 * integral cannot be carried across a pole.
 */
function cumulative(f: Fn1, x0: number, xs: Float64Array): Float64Array {
  const F = new Float64Array(xs.length).fill(NaN);
  const piece = (a: number, b: number) => ((b - a) / 6) * (f(a) + 4 * f((a + b) / 2) + f(b));
  let j = xs.findIndex((x) => x >= x0);
  if (j < 0) j = xs.length;
  for (const dir of [1, -1]) {
    let acc = 0;
    let prev = x0;
    for (let k = dir > 0 ? j : j - 1; k >= 0 && k < xs.length; k += dir) {
      const v = piece(prev, xs[k]);
      if (!Number.isFinite(v)) break;
      acc += v;
      F[k] = acc;
      prev = xs[k];
    }
  }
  return F;
}

function interpolate(xs: Float64Array, F: Float64Array, x: number): number {
  const t = ((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * (xs.length - 1);
  const i = clamp(Math.floor(t), 0, xs.length - 2);
  const u = t - i;
  return F[i] * (1 - u) + F[i + 1] * u;
}

export function AntiderivativeFamily() {
  const [source, setSource] = useState('cos(x)');
  const preset = PRESETS.find((p) => p.value === source) ?? null;

  const setup = useMemo(() => {
    const f = compile1(parse(source));
    const box = preset?.box ?? DEFAULT_BOX;
    const x0 = preset?.x0 ?? [0, 1, -1, 0.5, 2].find((x) => Number.isFinite(f(x))) ?? 0;
    const xs = new Float64Array(SAMPLES + 1).map((_, i) => box.xMin + ((box.xMax - box.xMin) * i) / SAMPLES);
    const F = cumulative(f, x0, xs);
    // the range of f for the lower panel, always including 0
    let lo = 0;
    let hi = 0;
    for (const x of xs) {
      const y = f(x);
      if (Number.isFinite(y)) {
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    }
    lo = Math.max(lo, -6);
    hi = Math.min(hi, 6);
    const pad = Math.max(0.3, (hi - lo) * 0.12);
    const fBox: PlotBox = { xMin: box.xMin, xMax: box.xMax, yMin: lo - (lo < 0 ? pad : pad * 0.4), yMax: hi + pad };
    return { f, box, x0, xs, F, fBox };
  }, [source, preset]);

  const { f, box, x0, xs, F, fBox } = setup;
  const [px, setPx] = useState(() => 2.2);
  const [C, setC] = useState(0.6);
  const dragging = useRef(false);
  const viewRef = useRef<{ top: PlotView; topH: number } | null>(null);

  const Fp = interpolate(xs, F, px);
  const py = Fp + C;
  const slope = f(px);
  const area = Fp; // ∫ₓ₀^px f
  const symbolicC = preset ? C - preset.Fsym(x0) : NaN;
  const ySpan = box.yMax - box.yMin;

  const pickFunction = (src: string) => {
    setSource(src);
    const p = PRESETS.find((q) => q.value === src);
    const b = p?.box ?? DEFAULT_BOX;
    const base = p?.x0 ?? 0;
    setPx(base + (b.xMax - base) * 0.55);
    setC(0);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const topH = Math.round(height * TOP_SHARE);
      const botH = height - topH;
      const top = makeView(box, width, topH);
      viewRef.current = { top, topH };
      clear(ctx, { width, height });

      // ---- top: slope field and the family F(x) + C
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      drawAxes(ctx, top, { xLabel: 'x', yLabel: 'F(x)', piTicks: preset?.value === 'cos(x)' });

      const cols = Math.max(8, Math.floor(width / 30));
      const rows = Math.max(6, Math.floor(topH / 28));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < cols; i++) {
        const sxp = ((i + 0.5) * width) / cols;
        const s = f(top.wx(sxp));
        if (!Number.isFinite(s)) continue;
        // screen direction of slope s
        let dx = top.scaleX;
        let dy = -s * top.scaleY;
        const len = Math.hypot(dx, dy);
        dx = (dx / len) * 6.5;
        dy = (dy / len) * 6.5;
        for (let j = 0; j < rows; j++) {
          const syp = ((j + 0.5) * topH) / rows;
          ctx.moveTo(sxp - dx, syp - dy);
          ctx.lineTo(sxp + dx, syp + dy);
        }
      }
      ctx.stroke();

      const trace = (offset: number) => {
        ctx.beginPath();
        let pen = false;
        for (let k = 0; k < xs.length; k++) {
          const v = F[k];
          if (!Number.isFinite(v)) {
            pen = false;
            continue;
          }
          const sxp = top.sx(xs[k]);
          const syp = clamp(top.sy(v + offset), -topH, 2 * topH);
          if (pen) ctx.lineTo(sxp, syp);
          else ctx.moveTo(sxp, syp);
          pen = true;
        }
        ctx.stroke();
      };
      const spacing = ySpan / 8;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.32)';
      for (let k = -14; k <= 14; k++) if (k !== 0) trace(C + k * spacing);
      // the chosen member, with a soft glow
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.18)';
      trace(C);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK.areaStrong;
      trace(C);

      if (Number.isFinite(py)) {
        // tangent: its slope is f(x)
        const h = (box.xMax - box.xMin) * 0.07;
        if (Number.isFinite(slope)) {
          drawSegment(ctx, top, px - h, py - slope * h, px + h, py + slope * h, { color: INK.f, width: 2.2 });
        }
        drawPoint(ctx, top, px, py, { color: INK.white, r: 6 });
        drawLabel(ctx, top, `slope ${fmt(slope)}`, px, py, { color: INK.f, dx: 10, dy: 16, baseline: 'top' });
      }
      drawScreenText(ctx, 'slope field of f  ·  the curves F(x) + C', 10, 8, { color: INK.muted });
      ctx.restore();

      // ---- bottom: f with the area from x₀
      ctx.save();
      ctx.translate(0, topH);
      ctx.beginPath();
      ctx.rect(0, 0, width, botH);
      ctx.clip();
      const bot = makeView(fBox, width, botH);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, botH);
      drawAxes(ctx, bot, { xLabel: 'x', piTicks: preset?.value === 'cos(x)' });
      shadeArea(ctx, bot, f, x0, px);
      drawFunction(ctx, bot, f, { color: INK.f });
      drawSegment(ctx, bot, x0, bot.yMin, x0, bot.yMax, { color: INK.muted, dash: [4, 4], width: 1 });
      drawSegment(ctx, bot, px, bot.yMin, px, bot.yMax, { color: INK.white, dash: [4, 4], width: 1 });
      drawLabel(ctx, bot, 'x₀', x0, bot.yMin, { color: INK.muted, dx: 4, dy: -4 });
      drawScreenText(ctx, `f(x)   shaded: ∫ from x₀ to x of f = ${fmt(area)}`, 10, 6, { color: INK.f });
      ctx.restore();

      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, topH + 0.5);
      ctx.lineTo(width, topH + 0.5);
      ctx.stroke();
    },
    [f, box, x0, xs, F, fBox, px, C, preset]
  );

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = viewRef.current;
    if (!v) return;
    const [sxp, syp] = pointerPos(e);
    const x = clamp(v.top.wx(sxp), box.xMin, box.xMax);
    const y = v.top.wy(clamp(syp, 0, v.topH));
    const Fx = interpolate(xs, F, x);
    if (!Number.isFinite(Fx)) return;
    setPx(x);
    setC(y - Fx);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Slope field of f with the family of antiderivatives F(x) + C; the chosen curve passes through a draggable point. Below, the graph of f with the area from the base point shaded."
        className="block w-full touch-none cursor-crosshair"
        style={{ height: HEIGHT }}
        onPointerDown={(e) => {
          const v = viewRef.current;
          if (!v || pointerPos(e)[1] > v.topH) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => dragging.current && moveTo(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <DemoControls>
        <FunctionInput
          label="f(x) ="
          value={source}
          onChange={(src) => pickFunction(src)}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={preset ? fmt(symbolicC) : fmt(C)} label={preset ? `C in ${preset.F} + C` : 'C (F(x₀) = C)'} />
          <DemoStat value={`(${fmt(px)}, ${fmt(py)})`} label="the chosen point" />
          <DemoStat value={fmt(slope)} label="slope there = f(x)" />
          <DemoStat value={fmt(area)} label="∫ from x₀ to x of f = F(x) − F(x₀)" />
        </div>
        <DemoCallout>
          {preset ? (
            <>
              Every curve is F(x) = {preset.F} + C, and they differ only by a vertical shift. The bright one
              has C = {fmt(symbolicC)}. Wherever you are on it, its slope is f(x): at x = {fmt(px)} that is {fmt(slope)}.
            </>
          ) : (
            <>
              No formula needed: each curve is ∫ from x₀ = {fmt(x0)} to x of f(t) dt, plus C, computed numerically.
              The bright one has C = {fmt(C)}, and its slope at x = {fmt(px)} is f(x) = {fmt(slope)}.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="C"
            value={clamp(C, -ySpan, ySpan)}
            min={-ySpan}
            max={ySpan}
            step={0.01}
            onValueChange={setC}
            displayValue={fmt(preset ? symbolicC : C)}
          />
          <LabeledSlider
            label="x of the point"
            value={px}
            min={box.xMin}
            max={box.xMax}
            step={(box.xMax - box.xMin) / 400}
            onValueChange={(x) => Number.isFinite(interpolate(xs, F, x)) && setPx(x)}
            displayValue={fmt(px)}
          />
        </div>
        <DemoNote>
          Drag anywhere in the upper panel to choose the antiderivative through that point. The curves
          are computed by integrating f outwards from x₀ with Simpson’s rule on 500 cells; they stop
          where f blows up, because an integral cannot be carried across a pole. For 1/x on the
          negative side, ln|x| + C would need its own, independent constant.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
