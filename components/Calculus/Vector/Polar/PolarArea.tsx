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
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawLine,
  drawPoint,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, parse, type Expr } from '@/lib/calculus/expr';
import { polarArea, polarSlope, polarToXY, sectorSum } from '@/lib/calculus/polarCurves';
import { drawPolarGrid } from './polarGrid';
import { MathText } from '@/components/shared/MathText';

/**
 * Area in polar coordinates. The region swept by the ray from θ₁ to θ₂ is cut
 * into n thin wedges; a wedge of angle Δθ and radius r is a circular sector
 * of area ½r²Δθ, so the area is the limit of ½∑r²Δθ, which is ½∫r² dθ. Drag
 * both rays, refine the wedges, and drag a point along the curve to see its
 * tangent, with slope (r′ sin θ + r cos θ)/(r′ cos θ − r sin θ).
 */

const HEIGHT = 460;
const VARS = ['θ'] as const;

interface Preset {
  id: string;
  label: string;
  src: string;
  t1: number;
  t2: number;
  exact: number;
  exactText: string;
}

const PRESETS: Preset[] = [
  { id: 'petal', label: 'one petal of cos 3θ', src: 'cos(3θ)', t1: -Math.PI / 6, t2: Math.PI / 6, exact: Math.PI / 12, exactText: 'π/12' },
  { id: 'cardioid', label: 'cardioid 1 + cos θ', src: '1 + cos(θ)', t1: 0, t2: 2 * Math.PI, exact: (3 * Math.PI) / 2, exactText: '3π/2' },
  { id: 'inner', label: 'limaçon: inner loop', src: '1/2 + cos(θ)', t1: (2 * Math.PI) / 3, t2: (4 * Math.PI) / 3, exact: Math.PI / 4 - (3 * Math.sqrt(3)) / 8, exactText: 'π/4 − 3√3/8' },
  { id: 'whole', label: 'limaçon: θ from 0 to 2π', src: '1/2 + cos(θ)', t1: 0, t2: 2 * Math.PI, exact: (3 * Math.PI) / 4, exactText: '3π/4' },
];

const fmt = (v: number, d = 5) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');
const piText = (t: number) => `${(t / Math.PI).toFixed(3).replace('-', '−')}π`;

export function PolarArea() {
  const [presetId, setPresetId] = useState<string | null>(PRESETS[0].id);
  const [src, setSrc] = useState(PRESETS[0].src);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].src, VARS));
  const [t1, setT1] = useState(PRESETS[0].t1);
  const [t2, setT2] = useState(PRESETS[0].t2);
  const [n, setN] = useState(8);
  const [tp, setTp] = useState(0.35);
  const [refining, setRefining] = useState(false);
  const timer = useRef(0);

  const { f, df } = useMemo(() => ({ f: compile1(expr, 'θ'), df: compile1(diff(expr, 'θ'), 'θ') }), [expr]);
  const preset = PRESETS.find((p) => p.id === presetId) ?? null;
  const onPreset = preset && preset.src === src && Math.abs(t1 - preset.t1) < 1e-6 && Math.abs(t2 - preset.t2) < 1e-6;

  const sum = useMemo(() => sectorSum(f, t1, t2, n), [f, t1, t2, n]);
  const integral = useMemo(() => polarArea(f, t1, t2), [f, t1, t2]);

  // the whole curve over one full turn, for the ghost and for picking points
  const curve = useMemo(() => {
    const N = 1440;
    const pts = new Float64Array(2 * (N + 1));
    let maxR = 0.5;
    for (let i = 0; i <= N; i++) {
      const t = (2 * Math.PI * i) / N;
      const r = f(t);
      const [x, y] = polarToXY(r, t);
      pts[2 * i] = x;
      pts[2 * i + 1] = y;
      if (Number.isFinite(r)) maxR = Math.max(maxR, Math.abs(r));
    }
    return { pts, N, maxR: Math.min(maxR, 1e3) };
  }, [f]);

  const rp = f(tp);
  const drp = df(tp);
  const [xp, yp] = polarToXY(rp, tp);
  const slope = polarSlope(rp, drp, tp);

  useAnimationFrame((dt) => {
    timer.current += dt;
    if (timer.current < 0.6) return;
    timer.current = 0;
    setN((v) => {
      if (v >= 256) {
        setRefining(false);
        return v;
      }
      return Math.min(256, v * 2);
    });
  }, refining);

  const viewRef = useRef<PlotView | null>(null);
  const handleR = useRef(0);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const M = curve.maxR * 1.15;
      const view = makeView({ xMin: -M, xMax: M, yMin: -M, yMax: M }, width, height, { equal: true });
      viewRef.current = view;
      drawPolarGrid(ctx, view, M);
      const ox = view.sx(0);
      const oy = view.sy(0);

      // the true region, swept by the ray from θ₁ to θ₂
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      const steps = 400;
      for (let i = 0; i <= steps; i++) {
        const t = t1 + ((t2 - t1) * i) / steps;
        const r = f(t);
        if (!Number.isFinite(r)) continue;
        ctx.lineTo(view.sx(r * Math.cos(t)), view.sy(r * Math.sin(t)));
      }
      ctx.closePath();
      ctx.fill();

      // the wedges
      const h = (t2 - t1) / n;
      for (let i = 0; i < n; i++) {
        const a = t1 + i * h;
        const r = f(a + h / 2);
        if (!Number.isFinite(r)) continue;
        const flip = r < 0 ? Math.PI : 0;
        const rad = Math.abs(r) * view.scaleX;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        // canvas angles run clockwise, so negate
        ctx.arc(ox, oy, rad, -(a + flip), -(a + h + flip), true);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? 'rgba(129, 140, 248, 0.42)' : 'rgba(129, 140, 248, 0.30)';
        ctx.fill();
        if (n <= 96) {
          ctx.strokeStyle = r < 0 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(165, 180, 252, 0.8)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // the curve: ghost over a full turn, bold between the rays
      const { pts, N } = curve;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= N; i++) {
        const x = pts[2 * i];
        const y = pts[2 * i + 1];
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(view.sx(x), view.sy(y));
        else ctx.moveTo(view.sx(x), view.sy(y));
        pen = true;
      }
      ctx.stroke();
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      pen = false;
      for (let i = 0; i <= steps; i++) {
        const t = t1 + ((t2 - t1) * i) / steps;
        const r = f(t);
        if (!Number.isFinite(r)) {
          pen = false;
          continue;
        }
        const x = view.sx(r * Math.cos(t));
        const y = view.sy(r * Math.sin(t));
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        pen = true;
      }
      ctx.stroke();

      // the two rays with their handles
      const hr = Math.min(width, height) / 2 - 34;
      handleR.current = hr;
      for (const [t, name] of [[t1, 'θ₁'], [t2, 'θ₂']] as const) {
        const ex = ox + hr * Math.cos(t);
        const ey = oy - hr * Math.sin(t);
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, 2 * Math.PI);
        ctx.fillStyle = INK.highlight;
        ctx.fill();
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 2;
        ctx.stroke();
        drawScreenText(ctx, name, ex + 11, ey - 8, { color: INK.highlight, font: 'italic 13px ui-serif, Georgia, serif' });
      }

      // the tangent at the chosen point
      if (Number.isFinite(rp)) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        ctx.clip();
        drawLine(ctx, view, xp, yp, slope, { color: INK.df, width: 2 });
        ctx.restore();
        drawPoint(ctx, view, xp, yp, { color: INK.df, r: 6.5 });
      }
      drawScreenText(ctx, `${n} wedges, ½∑ r² Δθ = ${fmt(sum, 4)}`, 10, 8, { color: INK.areaStrong });
      drawScreenText(ctx, `tangent slope dy/dx = ${Number.isFinite(slope) && Math.abs(slope) < 1e6 ? fmt(slope, 3) : '∞ (vertical)'}`, 10, 26, { color: INK.df });
      drawScreenText(ctx, 'drag the rays and the pink point', width - 10, height - 22, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [curve, f, t1, t2, n, sum, xp, yp, rp, slope]
  );

  const drag = useRef<'t1' | 't2' | 'point' | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [x, y] = pointerPos(e);
    const ox = view.sx(0);
    const oy = view.sy(0);
    const hr = handleR.current;
    const dist = (px: number, py: number) => Math.hypot(px - x, py - y);
    const d1 = dist(ox + hr * Math.cos(t1), oy - hr * Math.sin(t1));
    const d2 = dist(ox + hr * Math.cos(t2), oy - hr * Math.sin(t2));
    const dp = Number.isFinite(xp) ? dist(view.sx(xp), view.sy(yp)) : Infinity;
    const best = Math.min(d1, d2, dp);
    if (best > 32) {
      // a press elsewhere moves the tangent point to the nearest point of the curve
      drag.current = 'point';
    } else drag.current = best === dp ? 'point' : best === d1 ? 't1' : 't2';
    setRefining(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !drag.current) return;
    const [x, y] = pointerPos(e);
    if (drag.current === 'point') {
      // nearest sample of the curve on screen
      const { pts, N } = curve;
      let best = Infinity;
      let bi = 0;
      for (let i = 0; i <= N; i++) {
        const d = (view.sx(pts[2 * i]) - x) ** 2 + (view.sy(pts[2 * i + 1]) - y) ** 2;
        if (d < best) {
          best = d;
          bi = i;
        }
      }
      setTp((2 * Math.PI * bi) / N);
      return;
    }
    const ang = Math.atan2(view.wy(y), view.wx(x));
    const cur = drag.current === 't1' ? t1 : t2;
    const near = ang + 2 * Math.PI * Math.round((cur - ang) / (2 * Math.PI));
    if (drag.current === 't1') setT1(clamp(near, t2 - 2 * Math.PI, t2 - 0.01));
    else setT2(clamp(near, t1 + 0.01, t1 + 2 * Math.PI));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const callout = (() => {
    const err = sum - integral;
    const head = `With ${n} wedges the sum is ${fmt(sum, 5)}, off by ${Math.abs(err) < 1e-12 ? 'less than 10⁻¹²' : err.toExponential(1).replace('-', '−')}.`;
    if (presetId === 'inner' && onPreset)
      return `${head} For θ between 2π/3 and 4π/3, r is negative, so this sweep draws the small inner loop on the right-hand side (the wedges are drawn on the opposite rays). Its area is π/4 − 3√3/8 ≈ 0.1359.`;
    if (presetId === 'whole' && onPreset)
      return `${head} ½∫₀^2π r² dθ = 3π/4 counts the inner loop twice: once inside the big loop and once more on its own. The region the limaçon encloses has area 3π/4 − (π/4 − 3√3/8) = π/2 + 3√3/8 ≈ 2.2203.`;
    if (Math.abs(err) < 1e-10 && n > 1)
      return `${head} Exact, up to rounding: here r² is a sum of cosines and the rays span whole periods of them, where equally spaced midpoints make no error at all. Drag a ray a little and the error returns, falling about four-fold each time n doubles.`;
    if (t2 - t1 > 2 * Math.PI - 1e-6) return `${head} The rays have gone a full turn. Any longer and some of the region would be counted twice.`;
    return `${head} Doubling the wedges cuts the error about four-fold: the sum uses each wedge’s middle radius, a midpoint rule in θ.`;
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`The region of r = ${src} between two rays, filled with ${n} circular wedges, and a tangent line at one point`}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              primary={presetId === p.id && !!onPreset}
              onClick={() => {
                setPresetId(p.id);
                setSrc(p.src);
                setExpr(parse(p.src, VARS));
                setT1(p.t1);
                setT2(p.t2);
                setTp((p.t1 + p.t2) / 2 + 0.2);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <FunctionInput
          label="r(θ) ="
          value={src}
          vars={VARS}
          onChange={(s, e) => {
            setSrc(s);
            setExpr(e);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(sum)} label={`½∑ r² Δθ, ${n} wedges`} />
          <DemoStat value={fmt(integral)} label={onPreset && preset ? `½∫ r² dθ = ${preset.exactText}` : '½∫ r² dθ (adaptive Simpson)'} />
          <DemoStat value={`${piText(t1)} to ${piText(t2)}`} label="θ₁ to θ₂" />
          <DemoStat value={Number.isFinite(slope) && Math.abs(slope) < 1e6 ? fmt(slope, 3) : '∞'} label={`dy/dx at θ = ${piText(tp)}`} />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="wedges n" value={n} min={1} max={256} step={1} onValueChange={(v) => { setRefining(false); setN(v); }} />
          <LabeledSlider label="tangent point θ" value={tp} min={0} max={2 * Math.PI} step={0.005} onValueChange={setTp} displayValue={piText(tp)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!refining) setN(2);
              timer.current = 0;
              setRefining((v) => !v);
            }}
          >
            {refining ? 'Pause' : 'Refine: 2, 4, 8, … 256 wedges'}
          </ActionButton>
        </div>
        <DemoNote>
          Each wedge takes the radius at its middle angle; when that radius is negative the wedge is drawn on the opposite
          ray and outlined in rose, but ½r² is positive either way. The slope comes from the exact derivative r′(θ) of
          your formula. At the origin (r = 0) the tangent is the ray itself, at angle θ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
