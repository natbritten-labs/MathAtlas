'use client';

import React, { useMemo, useRef, useState } from 'react';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import {
  GRID,
  fourierCoefficients,
  gibbsOvershoot,
  innerProduct,
  parsevalErrors,
  partialSumSamples,
  sample,
  sampleDrawn,
  squaredError,
  targetValue,
  type FourierCoefficients,
  type TargetId,
} from '@/lib/linear-algebra/function-spaces';
import { COS_COLOUR, SIN_COLOUR, WaveProduct } from './WaveProduct';

/**
 * Fourier series as projection. A target function on [−π, π] (square, sawtooth, triangle, or one the
 * reader draws) is projected onto the waves 1, cos kx, sin kx. Each coefficient is a dot product
 * ⟨f, wave⟩ divided by ⟨wave, wave⟩; the bar chart shows these coordinates, the partial sum with
 * frequencies up to N is drawn over the target, and the squared error falls as N grows (Parseval).
 */

type Target = TargetId | 'drawn';

const K_MAX = 50;
const DRAW_POINTS = 129;
const DRAW_LIMIT = 2.2;
const STRIDE = 4; // plot every fourth grid sample

const Y_RANGES: Record<Target, [number, number]> = {
  square: [-1.6, 1.6],
  sawtooth: [-4.4, 4.4],
  triangle: [-0.6, 3.8],
  drawn: [-2.6, 2.6],
};

/** A starting picture for the draw-your-own target: a bump, a ramp and a step. */
const START_DRAWING = Array.from({ length: DRAW_POINTS }, (_, i) => {
  const x = -Math.PI + (2 * Math.PI * i) / (DRAW_POINTS - 1);
  const bump = 1.6 * Math.exp(-3 * (x + 1.6) ** 2);
  const plateau = x > 0.4 && x < 2 ? -1.2 : 0;
  return Math.round((bump + plateau + 0.15 * x) * 1000) / 1000;
});

const PI_TICKS = [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI];
const piLabel = (v: number) => {
  const r = Math.round((v / Math.PI) * 2);
  return ['−π', '−π/2', '0', 'π/2', 'π'][r + 2] ?? fmt(v, 2);
};

interface Geometry {
  plot: ReturnType<typeof makePlot>;
  y0: number;
  y1: number;
}

function MainPlot({
  target,
  f,
  s,
  N,
  gibbs,
  onPaint,
}: {
  target: Target;
  f: number[];
  s: number[];
  N: number;
  gibbs: { overshoot: number; at: number; jump: number; peak: number } | null;
  onPaint: (x: number, y: number, start: boolean) => void;
}) {
  const geo = useRef<Geometry | null>(null);
  const drawing = useRef(false);
  const range = Y_RANGES[target];
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-Math.PI, Math.PI], range, { left: 40, right: 12, top: 14, bottom: 30 });
      geo.current = { plot, y0: range[0], y1: range[1] };
      const step = range[1] - range[0] > 5 ? 2 : 1;
      const yTicks: number[] = [];
      for (let v = Math.ceil(range[0] / step) * step; v <= range[1]; v += step) yTicks.push(v);
      drawAxes(ctx, plot, PI_TICKS, yTicks, { fmtX: piLabel, fmtY: (v) => fmt(v, 0) });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      const idx: number[] = [];
      for (let j = 0; j < GRID.length; j += STRIDE) idx.push(j);
      const fPts = idx.map((j): [number, number] => [GRID[j], f[j]]);
      const sPts = idx.map((j): [number, number] => [GRID[j], s[j]]);
      // close the period at x = π (the same point as −π)
      fPts.push([Math.PI, f[0]]);
      sPts.push([Math.PI, s[0]]);
      // the error: the gap between target and partial sum
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      sPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(plot.x(x), plot.y(y)) : ctx.lineTo(plot.x(x), plot.y(y))));
      for (let i = fPts.length - 1; i >= 0; i--) ctx.lineTo(plot.x(fPts[i][0]), plot.y(fPts[i][1]));
      ctx.closePath();
      ctx.fillStyle = INK.errorSoft;
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, fPts, INK.data, 2);
      drawCurve(ctx, plot, sPts, INK.projection, 2.5);
      if (gibbs) {
        // the overshoot: from the target up to the peak of the partial sum
        const px = plot.x(gibbs.at);
        ctx.save();
        ctx.strokeStyle = INK.error;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, plot.y(gibbs.peak - gibbs.overshoot));
        ctx.lineTo(px, plot.y(gibbs.peak));
        ctx.stroke();
        ctx.restore();
        disc(ctx, px, plot.y(gibbs.peak), 4, INK.error);
        const pct = fmt((100 * gibbs.overshoot) / gibbs.jump, 1);
        const right = target === 'sawtooth';
        label(ctx, `overshoot: ${pct}% of the jump`, px + (right ? -10 : 10), plot.y(gibbs.peak) - 12, INK.error, right ? 'right' : 'left');
      }
      label(ctx, `S_{${N}}`, plot.x(-Math.PI) + 10, plot.top + 12, INK.projection);
    },
    [target, f, s, N, gibbs],
  );

  const paint = (e: React.PointerEvent<HTMLCanvasElement>, start: boolean) => {
    const g = geo.current;
    if (!g) return;
    const [px, py] = pointerPos(e);
    const x = g.plot.xInv(px);
    const y = g.y0 + ((g.plot.top + g.plot.height - py) / g.plot.height) * (g.y1 - g.y0);
    onPaint(x, y, start);
  };

  const drawable = target === 'drawn';
  return (
    <canvas
      ref={ref}
      className={`h-[300px] w-full bg-[#0a0a1a] ${drawable ? 'cursor-crosshair touch-none' : ''}`}
      aria-label={
        drawable
          ? 'Your drawn function (white) and its Fourier partial sum (emerald); drag across the picture to redraw the function'
          : 'The target function (white) and its Fourier partial sum (emerald), with the gap between them shaded red'
      }
      onPointerDown={
        drawable
          ? (e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drawing.current = true;
              paint(e, true);
            }
          : undefined
      }
      onPointerMove={drawable ? (e) => drawing.current && paint(e, false) : undefined}
      onPointerUp={drawable ? () => (drawing.current = false) : undefined}
      onPointerCancel={drawable ? () => (drawing.current = false) : undefined}
    />
  );
}

function CoefficientBars({ c, N, inspect }: { c: FourierCoefficients; N: number; inspect: { kind: 'cos' | 'sin'; k: number } }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      let top = Math.abs(c.a0);
      for (let k = 1; k <= K_MAX; k++) top = Math.max(top, Math.abs(c.a[k]), Math.abs(c.b[k]));
      top = top > 1e-9 ? top * 1.1 : 1;
      const plot = makePlot(width, height, [-0.8, K_MAX + 0.8], [-top, top], { left: 40, right: 10, top: 12, bottom: 28 });
      const unit = Number((top / 2).toPrecision(1));
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50], [-unit, 0, unit], { fmtX: (v) => fmt(v, 0), fmtY: (v) => fmt(v, 2) });
      const w = Math.max(1, (plot.width / (K_MAX + 1.6)) * 0.36);
      const bar = (k: number, value: number, colour: string, shift: number, kept: boolean) => {
        if (value === 0) return;
        const x = plot.x(k) + shift;
        ctx.globalAlpha = kept ? 1 : 0.25;
        ctx.fillStyle = colour;
        const y = plot.y(Math.max(0, value));
        ctx.fillRect(x - w / 2, y, w, Math.abs(plot.y(value) - plot.y(0)));
        ctx.globalAlpha = 1;
      };
      bar(0, c.a0, COS_COLOUR, 0, true);
      for (let k = 1; k <= K_MAX; k++) {
        bar(k, c.a[k], COS_COLOUR, -w / 2, k <= N);
        bar(k, c.b[k], SIN_COLOUR, w / 2, k <= N);
      }
      // the inspected coefficient
      const v = inspect.kind === 'cos' ? c.a[inspect.k] : c.b[inspect.k];
      const ix = plot.x(inspect.k) + (inspect.kind === 'cos' ? -w / 2 : w / 2);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ix - w / 2 - 2, Math.min(plot.y(v), plot.y(0)) - 2, w + 4, Math.abs(plot.y(v) - plot.y(0)) + 4);
      // kept | dropped
      const cut = plot.x(N + 0.5);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK.projection;
      ctx.beginPath();
      ctx.moveTo(cut, plot.top);
      ctx.lineTo(cut, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      label(ctx, 'kept', cut - 6, plot.top + 10, INK.projection, 'right');
      if (N < K_MAX - 4) label(ctx, 'dropped', cut + 6, plot.top + 10, INK.dim);
    },
    [c, N, inspect],
  );
  return <canvas ref={ref} className="h-[180px] w-full rounded-lg bg-[#0a0a1a]" aria-label="Bar chart of the Fourier coefficients: cosine coefficients in sky blue, sine coefficients in amber, by frequency" />;
}

function ErrorChart({ errors, total, N }: { errors: number[]; total: number; N: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!(total > 1e-12)) {
        label(ctx, 'f = 0: there is nothing to approximate', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const rel = errors.map((e) => e / total);
      const positive = rel.slice(1).filter((v) => v > 1e-12);
      // the lowest power of ten on the scale: at least one decade, at most eight
      const floorExp = positive.length ? Math.min(-1, Math.max(-8, Math.floor(Math.log10(Math.min(...positive))))) : -8;
      const log = (v: number) => Math.log10(Math.max(10 ** floorExp, v));
      const plot = makePlot(width, height, [1, K_MAX], [floorExp, 0], { left: 46, right: 12, top: 12, bottom: 28 });
      const yTicks: number[] = [];
      const stepE = floorExp < -4 ? 2 : 1;
      for (let e = 0; e >= floorExp; e -= stepE) yTicks.push(e);
      drawAxes(ctx, plot, [1, 10, 20, 30, 40, 50], yTicks, {
        fmtX: (v) => fmt(v, 0),
        fmtY: (v) => (v === 0 ? '100%' : v === -1 ? '10%' : v === -2 ? '1%' : `10^{${fmt(v, 0)}}`),
      });
      const pts = rel.slice(1).map((v, i): [number, number] => [i + 1, log(v)]);
      drawCurve(ctx, plot, pts, INK.error, 2);
      disc(ctx, plot.x(N), plot.y(log(rel[N])), 4.5, INK.error);
      label(ctx, 'error left, ‖f − S_N‖² / ‖f‖²', plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right');
    },
    [errors, total, N],
  );
  return <canvas ref={ref} className="h-[180px] w-full rounded-lg bg-[#0a0a1a]" aria-label="The fraction of the squared length of f not yet captured, against N, on a logarithmic scale" />;
}

export function FourierProjection() {
  const [target, setTarget] = useState<Target>('square');
  const [drawn, setDrawn] = useState<number[]>(START_DRAWING);
  const [N, setN] = useState(5);
  const [kind, setKind] = useState<'cos' | 'sin'>('sin');
  const [k, setK] = useState(3);
  const lastPaint = useRef<number | null>(null);

  const f = useMemo(() => (target === 'drawn' ? sampleDrawn(drawn) : sample((x) => targetValue(target, x))), [target, drawn]);
  const coeffs = useMemo(() => fourierCoefficients(f, K_MAX), [f]);
  const total = useMemo(() => innerProduct(f, f), [f]);
  const errors = useMemo(() => parsevalErrors(total, coeffs), [total, coeffs]);
  const s = useMemo(() => partialSumSamples(coeffs, N), [coeffs, N]);
  const err = useMemo(() => squaredError(f, coeffs, N), [f, coeffs, N]);
  const gibbs = useMemo(() => {
    // with only one or two frequencies the highest point is not yet a peak at the jump
    if ((target !== 'square' && target !== 'sawtooth') || N < 3) return null;
    const g = gibbsOvershoot(coeffs, N, target);
    // the peak of the partial sum: the target there plus the overshoot
    return { ...g, peak: targetValue(target, g.at) + g.overshoot };
  }, [coeffs, N, target]);

  const onPaint = (x: number, y: number, start: boolean) => {
    const i = Math.round(((x + Math.PI) / (2 * Math.PI)) * (DRAW_POINTS - 1));
    if (i < 0 || i >= DRAW_POINTS) {
      lastPaint.current = null;
      return;
    }
    const v = Math.round(Math.max(-DRAW_LIMIT, Math.min(DRAW_LIMIT, y)) * 1000) / 1000;
    const from = start || lastPaint.current === null ? i : lastPaint.current;
    setDrawn((old) => {
      const next = old.slice();
      const lo = Math.min(from, i);
      const hi = Math.max(from, i);
      const fromV = old[from];
      for (let j = lo; j <= hi; j++) {
        // fill the gap between successive pointer positions with a straight line
        const t = hi === lo ? 1 : from === lo ? (j - lo) / (hi - lo) : (hi - j) / (hi - lo);
        next[j] = from === i ? v : Math.round((fromV * (1 - t) + v * t) * 1000) / 1000;
      }
      return next;
    });
    lastPaint.current = i;
  };

  const relErr = total > 1e-12 ? err.direct / total : 0;
  const coef = kind === 'cos' ? coeffs.a[k] : coeffs.b[k];
  const name = kind === 'cos' ? `a_${k}` : `b_${k}`;

  return (
    <DemoFrame embedId="fourier-projection">
      <MainPlot target={target} f={f} s={s} N={N} gibbs={gibbs} onPaint={onPaint} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Target function"
            options={[
              { value: 'square', label: 'Square wave' },
              { value: 'sawtooth', label: 'Sawtooth' },
              { value: 'triangle', label: 'Triangle' },
              { value: 'drawn', label: 'Draw your own' },
            ]}
            value={target}
            onValueChange={setTarget}
          />
          {target === 'drawn' && (
            <>
              <ActionButton onClick={() => setDrawn(START_DRAWING)}>Starting shape</ActionButton>
              <ActionButton onClick={() => setDrawn(new Array<number>(DRAW_POINTS).fill(0))}>Clear</ActionButton>
            </>
          )}
        </div>
        <LabeledSlider label="N, the highest frequency kept" value={N} min={1} max={K_MAX} step={1} onValueChange={setN} displayValue={`${N} (${2 * N + 1} waves)`} />
        <div className="grid gap-3 sm:grid-cols-2">
          <CoefficientBars c={coeffs} N={N} inspect={{ kind, k }} />
          <ErrorChart errors={errors} total={total} N={N} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="‖f‖², the squared length of f" value={fmt(total, 4)} />
          <DemoStat label="‖f − S_N‖², by integrating the gap" value={fmt(err.direct, 4)} />
          <DemoStat label="‖f‖² minus the projections (Parseval)" value={fmt(err.parseval, 4)} />
          <DemoStat label="share of ‖f‖² still missing" value={total > 1e-12 ? `${fmt(100 * relErr, 2)}%` : '—'} />
        </div>
        {gibbs && (
          <DemoCallout tone="rose">
            {`Near the jump the partial sum overshoots by ${fmt(gibbs.overshoot, 3)}, which is ${fmt((100 * gibbs.overshoot) / gibbs.jump, 1)}% of the jump of ${target === 'square' ? '2' : '2π'}. Raising N squeezes the overshoot closer to the jump but does not shrink it: it settles near 8.95% (the Gibbs phenomenon), even though the squared error goes to 0.`}
          </DemoCallout>
        )}
        {target === 'triangle' && (
          <DemoCallout>
            The triangle wave has no jumps, only corners, so its coefficients shrink like 1/k² instead of 1/k and the partial sums hug it almost at once. Its sine coefficients
            are all 0: the triangle is even, and the odd waves sin kx are orthogonal to every even function.
          </DemoCallout>
        )}
        <div className="space-y-3 rounded-lg border border-slate-700/60 p-3">
          <p className="text-sm text-slate-300">Each coefficient is one dot product. Pick a wave to see it:</p>
          <div className="flex flex-wrap items-center gap-3">
            <OptionGroup
              aria-label="Which kind of wave"
              options={[
                { value: 'cos', label: 'cos kx', tone: 'cyan' },
                { value: 'sin', label: 'sin kx', tone: 'amber' },
              ]}
              value={kind}
              onValueChange={setKind}
            />
            <LabeledSlider className="min-w-[180px] flex-1" label="k, the frequency of the wave" value={k} min={1} max={20} step={1} onValueChange={setK} />
          </div>
          <WaveProduct f={f} kind={kind} k={k} coefficient={coef} name={name} />
        </div>
        <Legend>
          <Key colour={INK.data}>the target f</Key>
          <Key colour={INK.projection}>the partial sum S<sub>N</sub> (the projection)</Key>
          <Key colour={INK.error}>the error</Key>
          <Key colour={COS_COLOUR}>cosine coefficients aₖ</Key>
          <Key colour={SIN_COLOUR}>sine coefficients bₖ</Key>
        </Legend>
        <DemoNote>
          {target === 'drawn'
            ? 'Drag across the picture to draw f; the series recomputes as you draw. The ends of the period are joined, so a mismatch between f(−π) and f(π) is a jump too.'
            : 'The target repeats every 2π, so the jumps at ±π count as well.'}{' '}
          The bar at k = 0 is a₀, the average value. Integrals use the trapezoid rule on 4096 points, and bars beyond N are faded: they are the coordinates the partial sum
          leaves out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
