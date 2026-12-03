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
} from '@/components/shared/DemoControls';
import { complex, type Complex } from '@/lib/rh/complex';
import { zeta } from '@/lib/rh/zeta';
import { convergenceAbscissa, correctedPartialSums } from '@/lib/rh/continuation';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, formatComplex, formatPoint, grouped } from './shared';

/**
 * The partial sums of Σ n^(−s) as a path in the complex plane, for a point s
 * the reader drags, and the same sums with the Euler–Maclaurin corrections
 * switched on one at a time. The outward spiral of a divergent sum turns out
 * to be centred on ζ(s).
 */

const N_MAX = 3000;
const MAX_LEVEL = 5;
const SIGMA_RANGE: [number, number] = [-2, 3];
const T_RANGE: [number, number] = [0, 40];
const STRIP_RANGE: [number, number] = [-8, 3];
const MAP_MARGIN = { left: 38, right: 12, top: 12, bottom: 34 };
const SLIDER_STEPS = 1000;

const LEVELS = [
  { value: 0, label: 'None: the raw sum' },
  { value: 1, label: '− N^(1−s)/(1 − s)' },
  { value: 2, label: '− ½N^(−s)' },
  { value: 3, label: '+ B_2 term' },
  { value: 4, label: '+ B_4 term' },
  { value: 5, label: '+ B_6 term' },
];
const LEVEL_SHORT = ['raw', 'integral', 'half', 'B_2', 'B_4', 'B_6'];

const VIEWS = [
  { value: 'whole', label: 'Whole spiral' },
  { value: 'close', label: 'Close-up at ζ(s)' },
];

const PRESETS: { name: string; s: [number, number] }[] = [
  { name: 'σ = 2: converges', s: [2, 12] },
  { name: 'On σ = 1', s: [1, 12] },
  { name: 'σ = ½', s: [0.5, 20] },
  { name: 'Left of 0', s: [-0.5, 8] },
];

const sliderToN = (u: number) => Math.max(1, Math.round(Math.pow(N_MAX, u / SLIDER_STEPS)));

/** A round number near `target`, for a scale bar. */
function roundScale(target: number): number {
  const power = 10 ** Math.floor(Math.log10(target));
  const f = target / power;
  return (f >= 5 ? 5 : f >= 2 ? 2 : 1) * power;
}

export function TheSpiralThatWillNotSettle() {
  const [sigma, setSigma] = useState(0.5);
  const [t, setT] = useState(20);
  const [level, setLevel] = useState(1);
  const [u, setU] = useState(Math.round((SLIDER_STEPS * Math.log(400)) / Math.log(N_MAX)));
  const [view, setView] = useState<'whole' | 'close'>('whole');
  const [playing, setPlaying] = useState(false);
  const dragging = useRef(false);

  const N = sliderToN(u);
  const s: Complex = useMemo(() => complex(sigma, t), [sigma, t]);
  const table = useMemo(() => correctedPartialSums(s, N_MAX, MAX_LEVEL), [s]);
  const exact = useMemo(() => zeta(s), [s]);

  const at = (l: number, n: number): Complex => ({ re: table.re[l][n], im: table.im[l][n] });
  const errorAt = (l: number, n: number) => Math.hypot(table.re[l][n] - exact.re, table.im[l][n] - exact.im);

  const raw = at(0, N);
  const corrected = at(level, N);
  const error = errorAt(level, N);
  const swell = Math.pow(N, 1 - sigma) / Math.hypot(1 - sigma, t);
  const edge = convergenceAbscissa(level);
  const converges = sigma > edge;

  useAnimationLoop((dt) => {
    setU((value) => {
      const next = value + (dt * SLIDER_STEPS) / 8;
      if (next >= SLIDER_STEPS) {
        setPlaying(false);
        return SLIDER_STEPS;
      }
      return next;
    });
  }, playing);

  const moveTo = (nextSigma: number, nextT: number) => {
    let a = Math.max(SIGMA_RANGE[0], Math.min(SIGMA_RANGE[1], Math.round(nextSigma * 100) / 100));
    let b = Math.max(T_RANGE[0], Math.min(T_RANGE[1], Math.round(nextT * 20) / 20));
    // Snap to the two lines that matter, and keep off the pole itself.
    if (Math.abs(a - 1) < 0.05) a = 1;
    if (Math.abs(a - 0.5) < 0.05) a = 0.5;
    if (Math.hypot(a - 1, b) < 0.25) b = 0.25;
    setSigma(a);
    setT(b);
  };

  // --- The map ------------------------------------------------------------------

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, SIGMA_RANGE, T_RANGE, MAP_MARGIN);
      // Where the corrections that are switched on converge.
      const from = Math.max(SIGMA_RANGE[0], edge);
      ctx.fillStyle = INK.computedSoft;
      ctx.fillRect(plot.x(from), plot.top, plot.x(SIGMA_RANGE[1]) - plot.x(from), plot.height);
      ctx.fillStyle = INK.strip;
      ctx.fillRect(plot.x(0), plot.top, plot.x(1) - plot.x(0), plot.height);
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2, 3], [0, 10, 20, 30, 40], {
        xLabel: 'σ = Re s',
        yLabel: 't = Im s',
        fmtX: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[0.5, T_RANGE[0]], [0.5, T_RANGE[1]]], INK.line, 1.5);
      drawCurve(ctx, plot, [[1, T_RANGE[0]], [1, T_RANGE[1]]], INK.text, 1.2, [5, 4]);
      if (edge > SIGMA_RANGE[0]) drawCurve(ctx, plot, [[edge, T_RANGE[0]], [edge, T_RANGE[1]]], INK.computed, 2);
      label(ctx, 'σ = 1', plot.x(1) + 4, plot.top + 10, INK.text);
      label(ctx, '½', plot.x(0.5) - 4, plot.top + 10, INK.line, 'right');
      // The pole.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(plot.x(1), plot.y(0), 5, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'pole', plot.x(1) + 9, plot.y(0) - 9, INK.dim);
      // The point s.
      const px = plot.x(sigma);
      const py = plot.y(t);
      disc(ctx, px, py, 9, INK.accentSoft);
      disc(ctx, px, py, 5, INK.accent);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 's', px + (sigma > 2.6 ? -12 : 10), py - 10, INK.accent, sigma > 2.6 ? 'right' : 'left');
    },
    [sigma, t, edge],
  );

  const dragMap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, SIGMA_RANGE, T_RANGE, MAP_MARGIN);
    const nextT = T_RANGE[0] + ((plot.top + plot.height - py) / plot.height) * (T_RANGE[1] - T_RANGE[0]);
    moveTo(plot.xInv(px), nextT);
  };

  const stripRef = useCanvas(
    (ctx, width) => {
      const left = MAP_MARGIN.left;
      const right = width - MAP_MARGIN.right;
      const x = (v: number) => left + ((v - STRIP_RANGE[0]) / (STRIP_RANGE[1] - STRIP_RANGE[0])) * (right - left);
      const y = 30;
      ctx.fillStyle = INK.computedSoft;
      ctx.fillRect(x(Math.max(edge, STRIP_RANGE[0])), y - 9, right - x(Math.max(edge, STRIP_RANGE[0])), 18);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      for (let v = STRIP_RANGE[0]; v <= STRIP_RANGE[1]; v++) {
        ctx.beginPath();
        ctx.moveTo(x(v), y - 3);
        ctx.lineTo(x(v), y + 3);
        ctx.stroke();
      }
      // The edge for each number of corrections.
      for (let l = 0; l <= MAX_LEVEL; l++) {
        const a = convergenceAbscissa(l);
        const on = l === level;
        disc(ctx, x(a), y, on ? 5 : 3, on ? INK.computed : l < level ? INK.dim : INK.muted);
        label(ctx, fixed(a, 0), x(a), y + 17, on ? INK.computed : INK.dim, 'center');
      }
      // The window the map above shows.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x(SIGMA_RANGE[0]), y - 16);
      ctx.lineTo(x(SIGMA_RANGE[0]), y - 12);
      ctx.lineTo(x(SIGMA_RANGE[1]), y - 12);
      ctx.lineTo(x(SIGMA_RANGE[1]), y - 16);
      ctx.stroke();
      label(ctx, `converges for σ > ${fixed(edge, 0)}`, right, 9, INK.computed, 'right');
      label(ctx, 'the map', x(SIGMA_RANGE[0]) + 3, 9, INK.accent);
    },
    [level, edge],
  );

  // --- The spiral ----------------------------------------------------------------

  const spiralRef = useCanvas(
    (ctx, width, height) => {
      const margin = 34;
      let cx = exact.re;
      let cy = exact.im;
      let scale = 1;
      if (view === 'whole') {
        let x0 = Math.min(0, exact.re);
        let x1 = Math.max(0, exact.re);
        let y0 = Math.min(0, exact.im);
        let y1 = Math.max(0, exact.im);
        for (let n = 1; n <= N; n++) {
          const x = table.re[0][n];
          const y = table.im[0][n];
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        cx = (x0 + x1) / 2;
        cy = (y0 + y1) / 2;
        scale = Math.min((width - 2 * margin) / Math.max(x1 - x0, 1e-9), (height - 2 * margin) / Math.max(y1 - y0, 1e-9));
      } else {
        let radius = 1e-14;
        for (let n = Math.max(1, Math.floor(N / 2)); n <= N; n++) radius = Math.max(radius, errorAt(level, n));
        scale = (Math.min(width, height) / 2 - margin) / (1.15 * radius);
      }
      const X = (re: number) => width / 2 + (re - cx) * scale;
      const Y = (im: number) => height / 2 - (im - cy) * scale;

      // Axes through the origin, where they are in view.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      const ox = X(0);
      const oy = Y(0);
      if (ox > 0 && ox < width) {
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox, height);
        ctx.stroke();
      }
      if (oy > 0 && oy < height) {
        ctx.beginPath();
        ctx.moveTo(0, oy);
        ctx.lineTo(width, oy);
        ctx.stroke();
      }
      if (ox > 0 && ox < width && oy > 0 && oy < height) label(ctx, '0', ox + 5, oy + 10, INK.dim);

      // The swell the integral predicts: a circle about ζ(s) that the raw sum rides.
      if (view === 'whole' && level >= 1 && swell * scale > 4 && swell * scale < 4000) {
        ctx.save();
        ctx.strokeStyle = INK.smooth;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(X(exact.re), Y(exact.im), swell * scale, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }

      const stroke = (l: number, colour: string, lineWidth: number, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        // Far off-canvas coordinates are clamped so that a deep close-up stays drawable.
        const clamp = (v: number) => Math.max(-1e5, Math.min(1e5, v));
        ctx.moveTo(clamp(X(table.re[l][1])), clamp(Y(table.im[l][1])));
        for (let n = 2; n <= N; n++) ctx.lineTo(clamp(X(table.re[l][n])), clamp(Y(table.im[l][n])));
        ctx.stroke();
        ctx.restore();
        if (N <= 80) for (let n = 1; n <= N; n++) disc(ctx, X(table.re[l][n]), Y(table.im[l][n]), 1.8, colour);
      };
      // In a close-up of the corrected path the raw sums are far off the page.
      if (level === 0 || view === 'whole') stroke(0, INK.prime, 1.3, level === 0 ? 0.95 : 0.6);
      if (level >= 1) stroke(level, INK.computed, 1.6, 0.95);

      // From the raw sum back to the corrected one.
      if (view === 'whole' && level >= 1) {
        ctx.save();
        ctx.strokeStyle = INK.smooth;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X(raw.re), Y(raw.im));
        ctx.lineTo(X(corrected.re), Y(corrected.im));
        ctx.stroke();
        ctx.restore();
      }

      // ζ(s) from the library.
      const zx = X(exact.re);
      const zy = Y(exact.im);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(zx, zy, 8, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'ζ(s)', zx + 12, zy - 12, INK.text);

      if (level === 0 || view === 'whole') disc(ctx, X(raw.re), Y(raw.im), 4.5, INK.prime);
      if (view === 'whole') label(ctx, 'S_N', X(raw.re) + 8, Y(raw.im) + 12, INK.prime);
      if (level >= 1) disc(ctx, Math.max(-50, Math.min(width + 50, X(corrected.re))), Math.max(-50, Math.min(height + 50, Y(corrected.im))), 4.5, INK.computed);

      // Scale bar.
      const unit = roundScale((0.22 * width) / scale);
      const bar = unit * scale;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, height - 16);
      ctx.lineTo(14 + bar, height - 16);
      ctx.stroke();
      label(ctx, sig(unit, 1), 14 + bar + 6, height - 16, INK.text);
      label(ctx, view === 'whole' ? 'partial sums in the complex plane' : 'close-up: the last half of the path, N/2 to N', 14, 14, INK.dim);
    },
    [table, exact, N, level, view],
  );

  // --- Error against N -------------------------------------------------------------

  const samples = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i <= 260; i++) {
      const n = Math.max(1, Math.round(Math.pow(N_MAX, i / 260)));
      if (out[out.length - 1] !== n) out.push(n);
    }
    return out;
  }, []);

  const errorRef = useCanvas(
    (ctx, width, height) => {
      const curves: [number, number][][] = [];
      let top = 1;
      for (let l = 0; l <= MAX_LEVEL; l++) {
        const pts: [number, number][] = [];
        for (const n of samples) {
          const e = Math.max(errorAt(l, n), 1e-17);
          const y = Math.log10(e);
          if (y > top) top = y;
          pts.push([Math.log10(n), y]);
        }
        curves.push(pts);
      }
      top = Math.min(12, Math.ceil(top));
      const plot = makePlot(width, height, [0, Math.log10(N_MAX)], [-16.5, top], { left: 52, right: 16, top: 22, bottom: 36 });
      const yTicks: number[] = [];
      for (let v = -16; v <= top; v += 4) yTicks.push(v);
      drawAxes(ctx, plot, [0, 1, 2, 3], yTicks, {
        xLabel: 'number of terms N',
        fmtX: (v) => (v === 0 ? '1' : v === 1 ? '10' : v === 2 ? '100' : '1000'),
        fmtY: (v) => `10^${v < 0 ? '−' : ''}${Math.abs(v)}`,
      });
      for (let l = MAX_LEVEL; l >= 0; l--) {
        const on = l <= level;
        const colour = l === 0 ? INK.prime : l === level ? INK.computed : on ? INK.dim : INK.open;
        drawCurve(ctx, plot, curves[l], colour, l === level ? 2.5 : 1.3, on ? [] : [4, 4]);
        const anchor = curves[l][Math.floor(curves[l].length * (0.42 + 0.09 * l))];
        const y = Math.max(plot.top + 8, Math.min(plot.top + plot.height - 8, plot.y(anchor[1]) - 8));
        label(ctx, LEVEL_SHORT[l], plot.x(anchor[0]), y, colour, 'center');
      }
      drawCurve(ctx, plot, [[Math.log10(N), -16.5], [Math.log10(N), top]], INK.accent, 1.2, [3, 3]);
      label(ctx, 'distance from ζ(s) after each correction', plot.left + 2, 10, INK.dim);
    },
    [table, exact, N, level, samples],
  );

  // --- What is happening, in words ---------------------------------------------------

  const where =
    sigma > 1
      ? `Right of σ = 1 the raw sums spiral inward: the series converges to ζ(s), slowly. After ${grouped(N)} ${N === 1 ? 'term' : 'terms'} it is still ${sig(errorAt(0, N), 2)} away.`
      : sigma === 1
        ? `On σ = 1 the raw sums circle for ever at distance 1/|t| = ${fixed(1 / t, 3)} from ζ(s), neither closing in nor escaping.`
        : `Left of σ = 1 the raw sums spiral outward: the series diverges. The radius of the spiral is N^(1−σ)/|1 − s|, now ${sig(swell, 3)}.`;
  const what =
    level === 0
      ? sigma < 1
        ? ' But look where the centre of the spiral is. Switch on the first correction.'
        : ' Switch on the first correction to see what the sum is circling.'
      : converges
        ? ` With ${level === 1 ? 'one correction' : `${level} corrections`} on, the lime path heads for the white ring as N grows: after ${grouped(N)} ${N === 1 ? 'term' : 'terms'} it is ${sig(error, 2)} from ζ(s).`
        : ` Here even the corrected sums move away from ζ(s): ${level === 1 ? 'one correction works' : `${level} corrections work`} only for σ > ${fixed(edge, 0)}. Switch on the next one.`;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" style={{ background: INK.background }}>
        <div>
          <canvas
            ref={mapRef}
            className="h-[280px] w-full cursor-crosshair touch-none sm:h-[330px]"
            role="img"
            aria-label={`Map of the complex plane with the point s at ${formatPoint(s)}; the shaded region right of σ = ${edge} is where the corrections switched on converge`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              dragMap(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) dragMap(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
          <canvas
            ref={stripRef}
            className="h-[60px] w-full"
            role="img"
            aria-label={`Number line from σ = −8 to 3: with the corrections switched on, the sums converge for σ greater than ${edge}`}
          />
        </div>
        <canvas
          ref={spiralRef}
          className="h-[340px] w-full sm:h-[390px]"
          role="img"
          aria-label={`The first ${N} partial sums of the series at s = ${formatPoint(s)} drawn as a path in the complex plane, with the value of zeta marked`}
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={errorRef}
          className="h-[220px] w-full"
          role="img"
          aria-label="Distance of the partial sums from zeta of s against the number of terms, on logarithmic axes, one curve for each number of corrections"
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && u >= SLIDER_STEPS) setU(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setU((value) => {
                const n = sliderToN(value);
                let next = Math.floor(value) + 1;
                while (next < SLIDER_STEPS && sliderToN(next) === n) next++;
                return Math.min(SLIDER_STEPS, next);
              });
            }}
            disabled={N >= N_MAX}
          >
            Step: one more term
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setU(0);
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup options={VIEWS} value={view} onValueChange={(v) => setView(v as 'whole' | 'close')} aria-label="What the picture shows" />
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Corrections switched on (each choice includes the ones before it)
          </div>
          <OptionGroup options={LEVELS} value={level} onValueChange={setLevel} aria-label="Euler–Maclaurin corrections switched on" />
        </div>

        <LabeledSlider
          label="Number of terms N (cap 3,000)"
          value={u}
          displayValue={`N = ${grouped(N)}`}
          min={0}
          max={SLIDER_STEPS}
          step={1}
          onValueChange={(value) => {
            setPlaying(false);
            setU(value);
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="σ, the real part of s" value={sigma} displayValue={`σ = ${fixed(sigma, 2)}`} min={SIGMA_RANGE[0]} max={SIGMA_RANGE[1]} step={0.01} onValueChange={(v) => moveTo(v, t)} />
          <LabeledSlider label="t, the imaginary part of s" value={t} displayValue={`t = ${fixed(t, 2)}`} min={T_RANGE[0]} max={T_RANGE[1]} step={0.05} onValueChange={(v) => moveTo(sigma, v)} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Move s to:</span>
          {PRESETS.map((preset) => (
            <ActionButton key={preset.name} onClick={() => moveTo(preset.s[0], preset.s[1])}>
              {preset.name}
            </ActionButton>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DemoStat value={formatComplex(raw, 5)} label={`raw partial sum S_N, N = ${grouped(N)}`} tone="amber" />
          <DemoStat
            value={level === 0 ? '—' : formatComplex(corrected, 8)}
            label={level === 0 ? 'corrected value (no correction is on)' : `with ${level === 1 ? 'one correction' : `${level} corrections`}`}
            tone="emerald"
          />
          <DemoStat value={formatComplex(exact, 8)} label={`ζ(${formatPoint(s)}) from the tested library`} />
          <DemoStat
            value={sig(error, 3)}
            label={level === 0 ? 'distance of the raw sum from ζ(s)' : 'distance of the corrected value from ζ(s)'}
            alarming={!converges}
          />
        </div>

        <DemoCallout>
          {where}
          {what}
        </DemoCallout>

        <Legend>
          <Key colour={INK.prime}>
            raw partial sums S<sub>N</sub>
          </Key>
          <Key colour={INK.computed}>the same sums, corrected</Key>
          <Key colour={INK.smooth} dashed>
            the swell N<sup>1−s</sup>/(1 − s) that the integral predicts
          </Key>
          <Key colour={INK.text}>ζ(s), computed separately</Key>
          <Key colour={INK.line}>the critical line</Key>
        </Legend>
        <DemoNote>
          Drag the point s on the map, or use the sliders. Amber is the series added up term by term; lime is the same
          sum after the corrections you have switched on; the white ring is ζ(s) from the library, which uses this same
          formula with ten Bernoulli terms (and, left of σ = 0, the functional equation). The lime band on the map and on the number line under it is where the
          corrected sums converge as N grows. Below about 10<sup>−13</sup> the error curves stop falling: that floor is
          double precision, and to the left of σ = 0 it rises with N, because terms as large as N<sup>−σ</sup> are
          being cancelled.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
