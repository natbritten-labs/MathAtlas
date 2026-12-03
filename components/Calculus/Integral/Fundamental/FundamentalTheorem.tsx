'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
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
  shadeArea,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, toText } from '@/lib/calculus/expr';
import { integrate, riemannSum } from '@/lib/calculus/numeric';
import { autoRange } from '@/lib/calculus/limits';
import { checkAntiderivative, riemannPieces } from '@/lib/calculus/accumulation';
import { drawGaps, inPanel, stackPanels, withZero, type Panel } from '@/components/Calculus/Differential/Derivative/panels';
import { MathText } from '@/components/shared/MathText';

/**
 * Both halves of the fundamental theorem. Part 1: the extra area
 * A(x + h) − A(x) is a thin sliver that looks more and more like a rectangle
 * of height f(x) as h shrinks, so [A(x + h) − A(x)]/h → f(x): the derivative
 * of the area function is f. Part 2: if F′ = f then ∫ₐᵇ f = F(b) − F(a).
 * Read f as a car’s velocity: each rectangle is a little distance, and adding
 * them up walks the position F from F(a) to F(b), like an odometer.
 */

const HEIGHT = 420;

interface Preset {
  label: string;
  f: string;
  F: string;
  range: [number, number];
  a: number;
  b: number;
  x: number;
}

const PRESETS: Preset[] = [
  { label: 'x²', f: 'x^2', F: 'x^3/3', range: [-0.3, 2.3], a: 0, b: 2, x: 1.2 },
  { label: 'sin x', f: 'sin(x)', F: '-cos(x)', range: [-0.3, 3.6], a: 0, b: Math.PI, x: 1 },
  { label: 'eˣ', f: 'e^x', F: 'e^x', range: [-1.5, 1.8], a: -1, b: 1.5, x: 0.4 },
  { label: '1/x', f: '1/x', F: 'ln(x)', range: [0.2, 4], a: 1, b: Math.E, x: 1.5 },
  { label: '1/(1 + x²)', f: '1/(1 + x^2)', F: 'atan(x)', range: [-3, 3], a: -2, b: 2, x: 0.6 },
  { label: '3x − x² (reverses)', f: '3x - x^2', F: '3x^2/2 - x^3/3', range: [-0.2, 4.2], a: 0, b: 4, x: 1 },
];

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−') : '—');

type Part = 'one' | 'two';

export function FundamentalTheorem() {
  const [part, setPart] = useState<Part>('one');
  const [index, setIndex] = useState(0);
  const preset = PRESETS[index];
  const controls = (
    <>
      <OptionGroup
        aria-label="Which half of the theorem"
        value={part}
        onValueChange={setPart}
        options={[
          { value: 'one', label: 'Part 1: d/dx ∫ₐˣ f = f(x)' },
          { value: 'two', label: 'Part 2: ∫ₐᵇ f = F(b) − F(a)' },
        ]}
      />
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p, i) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setIndex(i)}
            className={
              'rounded-full border px-2.5 py-0.5 font-mono text-xs transition-colors ' +
              (i === index ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted')
            }
          >
            f(x) = {p.label}
          </button>
        ))}
      </div>
    </>
  );
  return (
    <DemoFrame>
      {part === 'one' ? <PartOne key={index} preset={preset} controls={controls} /> : <PartTwo key={index} preset={preset} controls={controls} />}
    </DemoFrame>
  );
}

// ================================================================ part 1

function PartOne({ preset, controls }: { preset: Preset; controls: React.ReactNode }) {
  const [x, setX] = useState(preset.x);
  const [logH, setLogH] = useState(-0.4);
  const viewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);

  const m = useMemo(() => {
    const f = compile1(parse(preset.f));
    const [y0, y1] = withZero(autoRange(f, preset.range[0], preset.range[1]));
    return { f, box: { xMin: preset.range[0], xMax: preset.range[1], yMin: y0, yMax: y1 } };
  }, [preset]);

  const h = 10 ** logH;
  const fx = m.f(x);
  const sliver = integrate(m.f, x, x + h, 1e-13);
  const rect = fx * h;
  const quotient = sliver / h;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(m.box, width, height);
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x', piTicks: preset.f === 'sin(x)' });
      shadeArea(ctx, v, m.f, preset.a, x);
      shadeArea(ctx, v, m.f, x, x + h, { positive: 'rgba(251, 191, 36, 0.55)', negative: 'rgba(251, 191, 36, 0.55)' });
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(v.sx(x), Math.min(v.sy(0), v.sy(fx)), v.sx(x + h) - v.sx(x), Math.abs(v.sy(fx) - v.sy(0)));
      drawPoint(ctx, v, x, fx, { color: INK.white, r: 5 });
      drawLabel(ctx, v, 'A(x)', (preset.a + x) / 2, fx / 3, { color: '#c7d2fe', align: 'center', dx: 0, dy: 0 });
      drawLabel(ctx, v, 'x', x, 0, { dx: -4, dy: 6, align: 'right', baseline: 'top', font: 'italic 13px ui-serif, Georgia, serif' });
      drawLabel(ctx, v, 'x + h', x + h, 0, { dx: 4, dy: 6, baseline: 'top', font: 'italic 13px ui-serif, Georgia, serif' });
      drawScreenText(ctx, `f(x) = ${toText(parse(preset.f))}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, 'amber: the new area A(x + h) − A(x)', 10, 26, { color: INK.ddf });
      drawScreenText(ctx, 'drag to move x', width - 10, 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [m, x, h, fx, preset]
  );

  // a magnified view of the sliver: x from x − 0.3h to x + 1.3h
  const { canvasRef: zoomRef } = useCanvas(
    (ctx, width, height) => {
      let top = 0;
      let bottom = 0;
      for (let i = 0; i <= 60; i++) {
        const y = m.f(x - 0.3 * h + (1.6 * h * i) / 60);
        if (Number.isFinite(y)) {
          top = Math.max(top, y);
          bottom = Math.min(bottom, y);
        }
      }
      const span = top - bottom || 1;
      const v = makeView({ xMin: x - 0.3 * h, xMax: x + 1.3 * h, yMin: bottom - span * 0.1, yMax: top + span * 0.18 }, width, height);
      clear(ctx, v);
      drawAxes(ctx, v, { labels: false, grid: false });
      shadeArea(ctx, v, m.f, x, x + h, { positive: 'rgba(251, 191, 36, 0.55)', negative: 'rgba(251, 191, 36, 0.55)' });
      // the mismatch between sliver and rectangle
      shadeArea(ctx, v, m.f, x, x + h, { base: () => fx, positive: 'rgba(244, 63, 94, 0.75)', negative: 'rgba(244, 63, 94, 0.75)' });
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(v.sx(x), Math.min(v.sy(0), v.sy(fx)), v.sx(x + h) - v.sx(x), Math.abs(v.sy(fx) - v.sy(0)));
      drawScreenText(ctx, `magnified ×${fmt((m.box.xMax - m.box.xMin) / (1.6 * h), 3)} horizontally`, 10, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, `rose: sliver − rectangle = ${fmt(sliver - rect, 3)}`, 10, 24, { color: '#fda4af', font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, `width h = ${fmt(h, 3)}, height f(x) = ${fmt(fx, 4)}`, 10, height - 20, { color: INK.text, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [m, x, h, fx, sliver, rect]
  );

  const move = (px: number) => {
    const v = viewRef.current;
    if (!v) return;
    setX(clamp(v.wx(px), preset.range[0], preset.range[1] - h));
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ew-resize"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Graph of f with the area from a to x shaded and a thin strip from x to x + h, beside a rectangle of height f(x).`}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            move(pointerPos(e)[0]);
          }}
          onPointerMove={(e) => draggingRef.current && move(pointerPos(e)[0])}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
        />
        <canvas
          ref={zoomRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="A magnified view of the strip between x and x + h and the rectangle of height f(x); the difference between them shrinks as h does."
        />
      </div>
      <DemoControls>
        {controls}
        <LabeledSlider label="Strip width h" value={logH} displayValue={fmt(h, 3)} min={-3} max={0} step={0.01} tone="amber" onValueChange={setLogH} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(sliver, 6)} label="A(x + h) − A(x)" tone="amber" />
          <DemoStat value={fmt(rect, 6)} label="f(x) · h" />
          <DemoStat value={fmt(quotient, 7)} label="[A(x + h) − A(x)] / h" tone="indigo" />
          <DemoStat value={fmt(fx, 7)} label="f(x)" tone="cyan" />
        </div>
        <DemoCallout>
          The quotient is off from f(x) by {fmt(quotient - fx, 3)}, roughly f′(x)·h/2 = {fmt(((m.f(x + 1e-5) - m.f(x - 1e-5)) / 2e-5) * h / 2, 3)}.
          Shrink h and the rose error vanishes faster than the strip itself, so in the limit dA/dx = f(x): the rate at which
          area accumulates is the height of the curve.
        </DemoCallout>
        <DemoNote>
          A(x) = ∫ₐˣ f(t) dt with a = {fmt(preset.a, 4)}. The strip’s area is computed by adaptive Simpson integration; the
          magnified panel always shows the strip at the same width on screen.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ================================================================ part 2

function PartTwo({ preset, controls }: { preset: Preset; controls: React.ReactNode }) {
  const [a, setA] = useState(preset.a);
  const [b, setB] = useState(preset.b);
  const [logN, setLogN] = useState(1);
  const panelsRef = useRef<Panel[] | null>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);

  const m = useMemo(() => {
    const fExpr = parse(preset.f);
    const FExpr = parse(preset.F);
    const f = compile1(fExpr);
    const F = compile1(FExpr);
    const [r0, r1] = preset.range;
    const check = checkAntiderivative(FExpr, fExpr, r0, r1);
    return {
      f,
      F,
      fText: toText(fExpr),
      FText: toText(FExpr),
      dText: toText(check.derivative),
      agrees: check.agrees,
      fBox: { xMin: r0, xMax: r1, ...yBox(withZero(autoRange(f, r0, r1))) },
      FBox: { xMin: r0, xMax: r1, ...yBox(autoRange(F, r0, r1)) },
    };
  }, [preset]);

  const n = Math.max(1, Math.round(10 ** logN));
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const sign = a <= b ? 1 : -1;
  const pieces = useMemo(() => (hi > lo ? riemannPieces(m.f, lo, hi, n, 'midpoint') : []), [m, lo, hi, n]);
  const sum = hi > lo ? sign * riemannSum(m.f, lo, hi, n, 'midpoint') : 0;
  const net = m.F(b) - m.F(a);
  const exact = integrate(m.f, a, b, 1e-12);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels([m.fBox, m.FBox], [1, 1], width, height, 10);
      panelsRef.current = panels;
      const [top, bottom] = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      inPanel(ctx, top, () => {
        const v = top.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 't', piTicks: preset.f === 'sin(x)' });
        for (const p of pieces) {
          const positive = p.y0 >= 0;
          ctx.fillStyle = positive ? 'rgba(129, 140, 248, 0.42)' : 'rgba(244, 63, 94, 0.36)';
          const y = v.sy(p.y0);
          const z = v.sy(0);
          ctx.fillRect(v.sx(p.x0), Math.min(y, z), v.sx(p.x1) - v.sx(p.x0), Math.abs(y - z));
          if (n <= 60) {
            ctx.strokeStyle = positive ? 'rgba(165, 180, 252, 0.8)' : 'rgba(251, 113, 133, 0.8)';
            ctx.lineWidth = 1;
            ctx.strokeRect(v.sx(p.x0), Math.min(y, z), v.sx(p.x1) - v.sx(p.x0), Math.abs(y - z));
          }
        }
        drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
        handles(ctx, v, a, b);
        drawScreenText(ctx, `velocity f(t) = ${m.fText.replace(/(?<![a-z])x(?![a-z])/g, 't')}`, 10, 8, { color: INK.f });
        drawScreenText(ctx, `${n} rectangles: distance ≈ ${fmt(sum, 6)}`, 10, 26, { color: INK.areaStrong });
      });

      inPanel(ctx, bottom, () => {
        const v = bottom.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 't', piTicks: preset.f === 'sin(x)' });
        drawFunction(ctx, v, m.F, { color: 'rgba(56, 189, 248, 0.55)', width: 2 });
        // the odometer: start at F(a) and add each rectangle’s area in turn
        const ordered = sign > 0 ? pieces : [...pieces].reverse();
        let y = m.F(a);
        const stops: [number, number][] = [[a, y]];
        for (const p of ordered) {
          y += sign * p.y0 * (p.x1 - p.x0);
          stops.push([sign > 0 ? p.x1 : p.x0, y]);
        }
        ctx.strokeStyle = INK.areaStrong;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        stops.forEach(([t, s], i) => (i ? ctx.lineTo(v.sx(t), v.sy(s)) : ctx.moveTo(v.sx(t), v.sy(s))));
        ctx.stroke();
        if (n <= 60) for (const [t, s] of stops) drawPoint(ctx, v, t, s, { color: INK.areaStrong, r: 2.5, ring: false });
        // the net change F(b) − F(a)
        const Fa = m.F(a);
        const Fb = m.F(b);
        drawSegment(ctx, v, a, Fa, b, Fa, { color: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [4, 4] });
        drawSegment(ctx, v, b, Fa, b, Fb, { color: INK.good, width: 3 });
        const roomRight = v.sx(b) < v.width - 150;
        drawLabel(ctx, v, `F(b) − F(a) = ${fmt(net, 5)}`, b, (Fa + Fb) / 2, {
          color: INK.good, dx: roomRight ? 8 : -8, dy: 0, baseline: 'middle', align: roomRight ? 'left' : 'right',
        });
        drawPoint(ctx, v, a, Fa, { color: INK.highlight, r: 5 });
        drawPoint(ctx, v, b, Fb, { color: INK.highlight, r: 5 });
        drawScreenText(ctx, `position F(t) = ${m.FText.replace(/(?<![a-z])x(?![a-z])/g, 't')}`, 10, 8, { color: INK.f });
        drawScreenText(ctx, 'indigo: F(a) plus the rectangles so far', 10, 26, { color: INK.areaStrong });
      });
    },
    [m, pieces, a, b, n, sum, net, sign, preset]
  );

  const drag = (px: number) => {
    const panels = panelsRef.current;
    if (!panels || !dragRef.current) return;
    const t = clamp(panels[0].view.wx(px), preset.range[0], preset.range[1]);
    if (dragRef.current === 'a') setA(t);
    else setB(t);
  };

  const reverses = pieces.some((p) => p.y0 < 0);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT + 40, touchAction: 'none' }}
        role="img"
        aria-label={`Upper panel: velocity f(t) = ${m.fText} with ${n} rectangles from a to b. Lower panel: position F(t) = ${m.FText}, with the running total of the rectangles climbing from F(a) to F(b).`}
        onPointerDown={(e) => {
          const panels = panelsRef.current;
          if (!panels) return;
          const [px] = pointerPos(e);
          const v = panels[0].view;
          dragRef.current = Math.abs(px - v.sx(a)) <= Math.abs(px - v.sx(b)) ? 'a' : 'b';
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(px);
        }}
        onPointerMove={(e) => drag(pointerPos(e)[0])}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        {controls}
        <LabeledSlider label="Rectangles n" value={logN} displayValue={n} min={0} max={Math.log10(300)} step={0.005} tone="indigo" onValueChange={setLogN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(sum, 7)} label={`midpoint sum, n = ${n}`} tone="indigo" />
          <DemoStat value={fmt(net, 7)} label="F(b) − F(a)" tone="emerald" />
          <DemoStat value={fmt(exact, 7)} label="∫ₐᵇ f (numerical)" />
          <DemoStat value={fmt(sum - net, 2)} label="sum − (F(b) − F(a))" alarming={Math.abs(sum - net) > 0.02 * (1 + Math.abs(net))} />
        </div>
        <DemoCallout tone={m.agrees ? 'emerald' : 'rose'}>
          <span className="block font-mono text-xs">
            F(x) = <MathText>{m.FText}</MathText>    d/dx F(x) = <MathText>{m.dText}</MathText>    f(x) = <MathText>{m.fText}</MathText>   {m.agrees ? '✓ F′ = f' : '✗ F′ ≠ f'}
          </span>
          <span className="mt-1 block">
            Since F′ = f, the area under f from a = {fmt(a, 4)} to b = {fmt(b, 4)} is F(b) − F(a) = {fmt(net, 7)}, with no
            rectangles needed: the indigo staircase of running totals lands on the green bar for every n, more and more
            exactly as n grows.{' '}
            {reverses &&
              'Where the velocity is negative the car is reversing: the position goes down, and that stretch counts as negative area. A real odometer would count it as more distance; F is a trip meter that runs backwards.'}
          </span>
        </DemoCallout>
        <DemoNote>
          Drag in either panel to move a or b. The derivative of F is computed symbolically and checked against f at 26
          points; the rectangles use the midpoint rule.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function yBox([yMin, yMax]: [number, number]) {
  return { yMin, yMax };
}

function handles(ctx: CanvasRenderingContext2D, v: PlotView, a: number, b: number) {
  for (const [x, name] of [
    [a, 'a'],
    [b, 'b'],
  ] as const) {
    drawSegment(ctx, v, x, v.yMin, x, v.yMax, { color: 'rgba(253, 230, 138, 0.3)', width: 1 });
    drawPoint(ctx, v, x, 0, { color: INK.highlight, r: 6 });
    drawLabel(ctx, v, name, x, 0, { color: INK.highlight, dx: 6, dy: 8, baseline: 'top', font: 'italic 14px ui-serif, Georgia, serif' });
  }
}

