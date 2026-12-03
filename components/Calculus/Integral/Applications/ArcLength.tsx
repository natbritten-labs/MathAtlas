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
  OptionGroup,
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
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, parse } from '@/lib/calculus/expr';
import { arcLengthIntegral, frustumArea, polylineLength, surfaceOfRevolution } from '@/lib/calculus/applications';
import { MathText } from '@/components/shared/MathText';

/**
 * Arc length. A curve on [a, b] is approximated by an inscribed polyline of n
 * chords; each chord is the hypotenuse of a little triangle with legs Δx and
 * Δy, so its length is √(Δx² + Δy²) = √(1 + (Δy/Δx)²)·Δx. Doubling n pushes
 * the total up towards ∫√(1 + f′²) dx, never past it, because a chord is the
 * shortest path between its ends. The inset zooms in on one chord and the
 * stretch of curve it cuts off. Spinning the polyline about the x-axis gives
 * a stack of cone frusta whose area tends to 2π∫|f|√(1 + f′²) dx.
 */

const HEIGHT = 420;
const MAX_LOG = 8; // n up to 256

interface Preset {
  id: string;
  label: string;
  src: string;
  a: number;
  b: number;
  /** a closed form for the length on the preset interval */
  exact?: string;
}

const PRESETS: Preset[] = [
  { id: 'parabola', label: 'x²', src: 'x^2', a: 0, b: 2, exact: '√17 + ¼ln(4 + √17)' },
  { id: 'catenary', label: 'cosh x', src: 'cosh(x)', a: -1, b: 1, exact: '2 sinh 1' },
  { id: 'sine', label: 'sin x', src: 'sin(x)', a: 0, b: Math.PI },
  { id: 'semicubical', label: 'x^(3/2)', src: 'x^(3/2)', a: 0, b: 4, exact: '(8/27)(10√10 − 1)' },
  { id: 'circle', label: 'quarter circle', src: 'sqrt(1 - x^2)', a: 0, b: 1, exact: 'π/2' },
];

function fmt(v: number, d = 5): string {
  return Number.isFinite(v) ? v.toFixed(d) : '—';
}

export function ArcLength() {
  const [src, setSrc] = useState(PRESETS[0].src);
  const [presetId, setPresetId] = useState<string | null>(PRESETS[0].id);
  const [a, setA] = useState(PRESETS[0].a);
  const [b, setB] = useState(PRESETS[0].b);
  const [logN, setLogN] = useState(2);
  const [selected, setSelected] = useState(0.5); // fraction along [a, b]
  const [surface, setSurface] = useState(false);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  const n = 2 ** logN;
  const { f, df } = useMemo(() => {
    const e = parse(src);
    return { f: compile1(e), df: compile1(diff(e)) };
  }, [src]);

  const preset = PRESETS.find((p) => p.id === presetId);
  const onPresetInterval = preset && Math.abs(a - preset.a) < 1e-9 && Math.abs(b - preset.b) < 1e-9;

  const numbers = useMemo(() => {
    const poly = polylineLength(f, a, b, n);
    const exact = arcLengthIntegral(f, df, a, b);
    const chord = Math.hypot(b - a, f(b) - f(a));
    const surfPoly = frustumArea(f, a, b, n);
    const surfExact = surface ? surfaceOfRevolution(f, df, a, b) : NaN;
    return { poly, exact, chord, surfPoly, surfExact };
  }, [f, df, a, b, n, surface]);

  const defined = Number.isFinite(numbers.poly) && Number.isFinite(numbers.exact);
  const seg = Math.min(n - 1, Math.floor(selected * n));
  const x0 = a + ((b - a) * seg) / n;
  const x1 = a + ((b - a) * (seg + 1)) / n;

  // doubling animation: n = 1, 2, 4, … 256
  useAnimationFrame((dt) => {
    timer.current += dt;
    if (timer.current < 0.85) return;
    timer.current = 0;
    setLogN((v) => {
      if (v >= MAX_LOG) {
        setPlaying(false);
        return v;
      }
      return v + 1;
    });
  }, playing);

  // world box fitted to the curve, equal aspect so lengths are honest
  const box = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const y = f(a + ((b - a) * i) / 200);
      if (Number.isFinite(y)) {
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    }
    if (!Number.isFinite(lo)) {
      lo = -1;
      hi = 1;
    }
    if (surface) {
      const m = Math.max(Math.abs(lo), Math.abs(hi));
      lo = -m;
      hi = m;
    }
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
    const padX = (b - a) * 0.12 + 0.1;
    const padY = (hi - lo) * 0.12 + 0.15;
    return { xMin: a - padX, xMax: b + padX, yMin: lo - padY, yMax: hi + padY };
  }, [f, a, b, surface]);

  const viewRef = useRef<PlotView | null>(null);
  const dragging = useRef(false);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(box, width, height, { equal: true });
      viewRef.current = view;
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });

      // the surface of revolution, sketched as a ghost: mirror curve and rings
      if (surface) {
        drawFunction(ctx, view, (x) => -f(x), { from: a, to: b, color: 'rgba(56, 189, 248, 0.35)', width: 1.5, dash: [5, 4] });
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
        ctx.lineWidth = 1;
        const rings = Math.min(n, 64);
        for (let i = 0; i <= rings; i++) {
          const x = a + ((b - a) * i) / rings;
          const r = Math.abs(f(x));
          if (!Number.isFinite(r) || r * view.scaleY < 1) continue;
          ctx.beginPath();
          ctx.ellipse(view.sx(x), view.sy(0), Math.max(1.5, r * view.scaleY * 0.16), r * view.scaleY, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }

      drawFunction(ctx, view, f, { from: a, to: b, color: INK.f, width: 2.5 });
      drawFunction(ctx, view, f, { color: 'rgba(56, 189, 248, 0.25)', width: 1.25 });

      // the inscribed polyline, glowing
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, col] of [[6, 'rgba(129, 140, 248, 0.18)'], [2.25, INK.areaStrong]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const x = a + ((b - a) * i) / n;
          const y = clamp(view.sy(f(x)), -height, 2 * height);
          if (i) ctx.lineTo(view.sx(x), y);
          else ctx.moveTo(view.sx(x), y);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (n <= 64) {
        for (let i = 0; i <= n; i++) {
          const x = a + ((b - a) * i) / n;
          const y = f(x);
          if (Number.isFinite(y)) drawPoint(ctx, view, x, y, { r: n > 16 ? 2 : 3.5, color: INK.white, ring: false });
        }
      }

      // the selected chord
      const y0 = f(x0);
      const y1 = f(x1);
      if (Number.isFinite(y0) && Number.isFinite(y1)) {
        drawSegment(ctx, view, x0, y0, x1, y0, { color: INK.muted, width: 1.25, dash: [3, 3] });
        drawSegment(ctx, view, x1, y0, x1, y1, { color: INK.muted, width: 1.25, dash: [3, 3] });
        drawSegment(ctx, view, x0, y0, x1, y1, { color: INK.highlight, width: 3.5 });
        drawLabel(ctx, view, 'ds', (x0 + x1) / 2, (y0 + y1) / 2, { color: INK.highlight, dx: -18, dy: -6 });
      }
      drawScreenText(ctx, `n = ${n} chords`, 10, 8, { color: INK.areaStrong });
      drawScreenText(ctx, `y = f(x)`, 10, 26, { color: INK.f });
      drawScreenText(ctx, 'drag to pick a chord', width - 10, height - 22, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [f, a, b, n, x0, x1, box, surface]
  );

  // the inset: one chord, magnified, with its Δx, Δy, ds triangle
  const inset = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height }, INK.panel);
      const y0 = f(x0);
      const y1 = f(x1);
      if (!Number.isFinite(y0) || !Number.isFinite(y1)) {
        drawScreenText(ctx, 'f is undefined here', width / 2, height / 2, { align: 'center', color: INK.bad });
        return;
      }
      let lo = Math.min(y0, y1);
      let hi = Math.max(y0, y1);
      for (let i = 0; i <= 40; i++) {
        const y = f(x0 + ((x1 - x0) * i) / 40);
        if (Number.isFinite(y)) {
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      }
      const span = Math.max(x1 - x0, hi - lo);
      const pad = span * 0.28;
      const view = makeView(
        { xMin: x0 - pad, xMax: x1 + pad, yMin: lo - pad, yMax: hi + pad },
        width,
        height,
        { equal: true }
      );
      // the curve between the ends
      drawFunction(ctx, view, f, { from: x0 - pad * 0.6, to: x1 + pad * 0.6, color: 'rgba(56, 189, 248, 0.35)', width: 1.5 });
      drawFunction(ctx, view, f, { from: x0, to: x1, color: INK.f, width: 3 });
      // the triangle
      ctx.fillStyle = 'rgba(253, 230, 138, 0.10)';
      ctx.beginPath();
      ctx.moveTo(view.sx(x0), view.sy(y0));
      ctx.lineTo(view.sx(x1), view.sy(y0));
      ctx.lineTo(view.sx(x1), view.sy(y1));
      ctx.closePath();
      ctx.fill();
      drawSegment(ctx, view, x0, y0, x1, y0, { color: INK.white, width: 1.75 });
      drawSegment(ctx, view, x1, y0, x1, y1, { color: INK.df, width: 1.75 });
      drawSegment(ctx, view, x0, y0, x1, y1, { color: INK.highlight, width: 2.75 });
      drawPoint(ctx, view, x0, y0, { r: 4 });
      drawPoint(ctx, view, x1, y1, { r: 4 });
      const dx = x1 - x0;
      const dy = y1 - y0;
      drawLabel(ctx, view, `Δx = ${dx.toPrecision(3)}`, (x0 + x1) / 2, y0, {
        align: 'center', baseline: dy >= 0 ? 'top' : 'bottom', dx: 0, dy: dy >= 0 ? 6 : -6, color: INK.white,
      });
      drawLabel(ctx, view, `Δy = ${dy.toPrecision(3)}`, x1, (y0 + y1) / 2, { dx: 6, dy: 0, baseline: 'middle', color: INK.df });
      const mx = view.sx((x0 + x1) / 2);
      const my = view.sy((y0 + y1) / 2);
      // put the ds label on the side of the chord away from the triangle
      const nx = -(view.sy(y1) - view.sy(y0));
      const ny = view.sx(x1) - view.sx(x0);
      const len = Math.hypot(nx, ny) || 1;
      const side = dy >= 0 ? -1 : 1;
      drawScreenText(ctx, `ds = ${Math.hypot(dx, dy).toPrecision(4)}`, mx + (side * nx * 22) / len, my + (side * ny * 22) / len, {
        color: INK.highlight, align: 'center', baseline: 'middle',
      });
      drawScreenText(ctx, `chord ${seg + 1} of ${n}, magnified`, 8, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'ds = √(Δx² + Δy²) = √(1 + (Δy/Δx)²) Δx', 8, height - 20, { color: INK.text, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [f, x0, x1, seg, n]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px] = pointerPos(e);
    setSelected(clamp((view.wx(px) - a) / (b - a), 0, 0.9999));
  };

  const choosePreset = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPresetId(id);
    setSrc(p.src);
    setA(p.a);
    setB(p.b);
  };

  const missing = numbers.exact - numbers.poly;
  const fraction = numbers.poly / numbers.exact;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`The curve y = ${src} from ${a.toFixed(2)} to ${b.toFixed(2)} with an inscribed polyline of ${n} chords`}
          className="block w-full touch-none"
          style={{ height: HEIGHT }}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => dragging.current && pick(e)}
          onPointerUp={() => {
            dragging.current = false;
          }}
        />
        <canvas
          ref={inset.canvasRef}
          role="img"
          aria-label="One chord magnified, with its horizontal run, vertical rise and length"
          className="block h-60 w-full border-t md:h-[420px] md:border-l md:border-t-0"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          value={presetId ?? ''}
          onValueChange={choosePreset}
          options={PRESETS.map((p) => ({ value: p.id, label: <MathText>{p.label}</MathText> }))}
        />
        <FunctionInput
          value={src}
          onChange={(s) => {
            setSrc(s);
            setPresetId(null);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="chords" />
          <DemoStat value={fmt(numbers.poly)} label="polyline length ∑ ds" />
          <DemoStat value={fmt(numbers.exact)} label={`∫ √(1 + f′²) dx${onPresetInterval && preset?.exact ? ` = ${preset.exact}` : ''}`} />
          <DemoStat value={defined ? missing.toExponential(2) : '—'} label="still missing" alarming={!defined} />
        </div>
        {surface && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={fmt(numbers.surfPoly)} label={`${n} cone frusta`} tone="cyan" />
            <DemoStat value={fmt(numbers.surfExact)} label="2π∫|f|√(1 + f′²) dx" tone="cyan" />
            <DemoStat value={fmt(numbers.surfExact / Math.PI, 4) + 'π'} label="as a multiple of π" tone="cyan" />
            <DemoStat value={fmt(numbers.surfExact - numbers.surfPoly, 5)} label="frusta still missing" tone="cyan" />
          </div>
        )}
        <DemoCallout>
          {defined ? (
            <>
              {n === 1
                ? `One chord, straight from end to end, is ${numbers.chord.toFixed(4)} long: the shortest possible path, so every curve is at least this long.`
                : `${n} chords cover ${(fraction * 100).toFixed(fraction > 0.9999 ? 4 : 2)}% of the true length. Each doubling can only add length, since a chord is never longer than the arc it cuts off, and for a smooth curve the gap shrinks about fourfold.`}
              {surface && ' Spun about the x-axis, each chord sweeps out a cone frustum of area π(r₁ + r₂)·ds.'}
            </>
          ) : (
            'f is undefined somewhere on [a, b], so the curve has no length there. Narrow the interval.'
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Chords n"
            value={logN}
            min={0}
            max={MAX_LOG}
            onValueChange={(v) => {
              setPlaying(false);
              setLogN(v);
            }}
            displayValue={n}
          />
          <LabeledSlider
            label="a"
            value={a}
            min={-4}
            max={4}
            step={0.05}
            onValueChange={(v) => setA(Math.min(v, b - 0.1))}
            displayValue={a.toFixed(2)}
          />
          <LabeledSlider
            label="b"
            value={b}
            min={-4}
            max={4}
            step={0.05}
            onValueChange={(v) => setB(Math.max(v, a + 0.1))}
            displayValue={b.toFixed(2)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing) {
                setLogN(0);
                timer.current = 0;
              }
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : 'Double from n = 1'}
          </ActionButton>
          <ToggleButton pressed={surface} onPressedChange={setSurface} tone="cyan">
            Surface of revolution
          </ToggleButton>
        </div>
        <DemoNote>
          The true length is computed with adaptive Simpson’s rule on √(1 + f′(x)²), with f′ found symbolically. Where f′
          is infinite at an end (the quarter circle at x = 1) the integral is improper, and the demo instead extrapolates
          polylines of 50 000 and 200 000 chords. The length of sin x on [0, π] has no elementary closed form: it is an
          elliptic integral.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
