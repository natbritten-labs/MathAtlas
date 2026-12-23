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
import type { Complex } from '@/lib/rh/complex';
import { zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  countedFunction,
  ellipseContour,
  knownInside,
  rectangleContour,
  windingNumber,
  type CountedFunction,
  type Rectangle,
} from '@/lib/rh/zero-counting';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, sampleAt } from './shared';

/**
 * The argument principle, drawn. A loop in the s-plane on the left, its image
 * under ξ or ζ on the right; the number of times the image goes round 0 is the
 * number of zeros inside the loop minus the number of poles, wherever inside
 * they are.
 */

const TWO_PI = 2 * Math.PI;
const SIGMA_RANGE: [number, number] = [-3, 3];
const T_RANGE: [number, number] = [-6, 54];
const S_MARGIN = { left: 38, right: 10, top: 14, bottom: 36 };
/** A loop's half-height in t is this many times its half-width in σ, which makes it round on screen. */
const LOOP_ASPECT = 12;
const DEFAULT_RECTANGLE: Rectangle = { sigmaMin: -0.5, sigmaMax: 1.5, tMin: 10, tMax: 28 };
const DEFAULT_PLANTED: Complex = { re: 0.8, im: 18 };
/** Seconds for the point to go once round at speed 1. */
const LAP_SECONDS = 9;
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

type Mode = 'rectangle' | 'loop';

const MODES: { value: Mode; label: string }[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'loop', label: 'Small loop' },
];

const FUNCTIONS: { value: CountedFunction; label: string }[] = [
  { value: 'xi', label: 'ξ(s)' },
  { value: 'zeta', label: 'ζ(s)' },
];

interface Loop {
  re: number;
  im: number;
  /** Half-width in σ. */
  a: number;
}

const snap = (v: number, step: number) => Math.round(v / step) * step;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function powerOfTen(k: number): string {
  const digits = String(Math.abs(k))
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)])
    .join('');
  return `10${k < 0 ? '⁻' : ''}${digits}`;
}

function sPlot(canvas: HTMLCanvasElement) {
  return makePlot(canvas.clientWidth, canvas.clientHeight, SIGMA_RANGE, T_RANGE, S_MARGIN);
}

type Drag =
  | { kind: 'move'; dSigma: number; dT: number }
  | { kind: 'corner'; right: boolean; top: boolean }
  | { kind: 'planted' };

export function WindingNumber() {
  const [mode, setMode] = useState<Mode>('rectangle');
  const [kind, setKind] = useState<CountedFunction>('xi');
  const [rectangle, setRectangle] = useState<Rectangle>(DEFAULT_RECTANGLE);
  const [loop, setLoop] = useState<Loop>({ re: 0.5, im: 14.25, a: 0.4 });
  const [plant, setPlant] = useState(false);
  const [planted, setPlanted] = useState<Complex>(DEFAULT_PLANTED);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const drag = useRef<Drag | null>(null);

  const zeros = useMemo(() => zetaZerosUpTo(T_RANGE[1]), []);

  const contour = useMemo(
    () =>
      mode === 'rectangle'
        ? rectangleContour(rectangle)
        : ellipseContour({ re: loop.re, im: loop.im }, loop.a, loop.a * LOOP_ASPECT),
    [mode, rectangle, loop],
  );

  const trace = useMemo(
    () =>
      windingNumber(countedFunction(kind, plant ? planted : undefined), contour, {
        initial: 96,
        maxStep: Math.PI / 16,
        maxLogStep: 0.5,
        maxEvaluations: 6000,
      }),
    [kind, plant, planted, contour],
  );

  const known = useMemo(() => knownInside(kind, contour), [kind, contour]);

  const quartet = useMemo<Complex[]>(
    () =>
      plant
        ? [
            planted,
            { re: 1 - planted.re, im: planted.im },
            { re: planted.re, im: -planted.im },
            { re: 1 - planted.re, im: -planted.im },
          ]
        : [],
    [plant, planted],
  );
  const plantedInside = quartet.filter((s) => contour.contains(s)).length;

  /** The compressed picture of the image: a point at radius 0.16 … 1 in the direction of w. */
  const image = useMemo(() => {
    const logs = trace.w.map((w) => Math.log(Math.hypot(w.re, w.im)));
    let lo = Infinity;
    let hi = -Infinity;
    for (const l of logs) {
      if (!Number.isFinite(l)) continue;
      if (l < lo) lo = l;
      if (l > hi) hi = l;
    }
    if (!(hi > lo + 1e-9)) {
      lo -= 0.5;
      hi += 0.5;
    }
    const radius = (l: number) => 0.16 + 0.84 * clamp((l - lo) / (hi - lo), 0, 1);
    const phase0 = Math.atan2(trace.w[0].im, trace.w[0].re);
    const x: number[] = [];
    const y: number[] = [];
    for (let i = 0; i < logs.length; i++) {
      const r = Number.isFinite(logs[i]) ? radius(logs[i]) : 0.16;
      x.push(r * Math.cos(phase0 + trace.arg[i]));
      y.push(r * Math.sin(phase0 + trace.arg[i]));
    }
    return { x, y, lo, hi, radius };
  }, [trace]);

  useAnimationLoop((dt) => {
    setProgress((p) => {
      const next = p + (dt * speed) / LAP_SECONDS;
      if (next >= 1) {
        setPlaying(false);
        return 1;
      }
      return next;
    });
  }, playing);

  /** After the loop changes, show its whole image at once. */
  const settle = () => {
    setPlaying(false);
    setProgress(1);
  };

  const replay = () => {
    setProgress(0);
    setPlaying(true);
  };

  const broken = trace.unresolved > 0 || Math.abs(trace.residual) > 1e-3;
  const turnsSoFar = sampleAt(trace.u, trace.arg, progress) / TWO_PI;
  const unaccounted = trace.winding - known.expected;
  const shown = trace.u.filter((u) => u <= progress).length;

  // --- The s-plane ------------------------------------------------------------------------

  const sRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, SIGMA_RANGE, T_RANGE, S_MARGIN);
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2], [0, 10, 20, 30, 40, 50], { xLabel: 'σ = Re s', yLabel: 't = Im s' });
      ctx.fillStyle = INK.strip;
      ctx.fillRect(plot.x(0), plot.top, plot.x(1) - plot.x(0), plot.height);
      drawCurve(ctx, plot, [[SIGMA_RANGE[0], 0], [SIGMA_RANGE[1], 0]], INK.axis, 1);
      drawCurve(ctx, plot, [[0.5, T_RANGE[0]], [0.5, T_RANGE[1]]], INK.line, 1.4);

      for (const gamma of zeros) disc(ctx, plot.x(0.5), plot.y(gamma), 4, INK.zero);
      if (kind === 'zeta') {
        // The pole at s = 1 and the trivial zero at −2: both belong to ζ and not to ξ.
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(1), plot.y(0), 5.5, 0, TWO_PI);
        ctx.stroke();
        label(ctx, 'pole', plot.x(1) + 9, plot.y(0) + 11, INK.text);
        disc(ctx, plot.x(-2), plot.y(0), 4, INK.zero);
        label(ctx, 'trivial zero', plot.x(-2), plot.y(0) + 12, INK.zero, 'center');
      }
      for (const s of quartet) {
        if (s.im < T_RANGE[0]) continue;
        disc(ctx, plot.x(s.re), plot.y(s.im), 6, INK.error);
        disc(ctx, plot.x(s.re), plot.y(s.im), 2.5, INK.background);
      }
      if (plant) label(ctx, 'hypothetical', plot.x(planted.re) + 9, plot.y(planted.im) - 10, INK.error);

      // The loop: all of it faintly, the part already travelled brightly.
      const path = (to: number, colour: string, width: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < to; i++) {
          const px = plot.x(trace.s[i].re);
          const py = plot.y(trace.s[i].im);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      path(trace.s.length, 'rgba(226, 232, 240, 0.45)', 1.5);
      path(shown, INK.computed, 2.5);
      if (mode === 'rectangle') {
        for (const sigma of [rectangle.sigmaMin, rectangle.sigmaMax]) {
          for (const t of [rectangle.tMin, rectangle.tMax]) {
            ctx.fillStyle = INK.text;
            ctx.fillRect(plot.x(sigma) - 4.5, plot.y(t) - 4.5, 9, 9);
          }
        }
      }
      const at = contour.at(progress);
      disc(ctx, plot.x(at.re), plot.y(at.im), 5.5, INK.accent);
      label(ctx, 's', plot.x(at.re) + 9, plot.y(at.im) - 8, INK.accent);
    },
    [trace, contour, progress, kind, plant, planted, mode, rectangle, zeros, quartet, shown],
  );

  // --- The image in the w-plane -------------------------------------------------------------

  const wRef = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 6;
      const R = Math.max(40, Math.min(w, h - 12) / 2 - 20);
      // Rings of equal size, one for each power of ten the image passes through.
      const first = Math.ceil(image.lo / Math.LN10);
      const last = Math.floor(image.hi / Math.LN10);
      const every = Math.max(1, Math.ceil((last - first + 1) / 5));
      ctx.lineWidth = 1;
      for (let k = first; k <= last; k++) {
        if ((k - first) % every !== 0) continue;
        const r = R * image.radius(k * Math.LN10);
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TWO_PI);
        ctx.stroke();
        label(ctx, `|w| = ${powerOfTen(k)}`, cx + r * 0.7 + 4, cy - r * 0.72, INK.dim);
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(cx - R - 8, cy);
      ctx.lineTo(cx + R + 8, cy);
      ctx.moveTo(cx, cy - R - 8);
      ctx.lineTo(cx, cy + R + 8);
      ctx.stroke();
      label(ctx, 'Re w', cx + R + 8, cy + 12, INK.dim, 'right');
      label(ctx, 'Im w', cx + 6, cy - R - 2, INK.dim);

      const path = (to: number, colour: string, width: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < to; i++) {
          const px = cx + R * image.x[i];
          const py = cy - R * image.y[i];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      path(image.x.length, 'rgba(226, 232, 240, 0.3)', 1.2);
      path(shown, INK.computed, 2.2);

      const px = cx + R * sampleAt(trace.u, image.x, progress);
      const py = cy - R * sampleAt(trace.u, image.y, progress);
      ctx.strokeStyle = INK.accentSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      disc(ctx, cx, cy, 5, INK.text);
      label(ctx, '0', cx - 10, cy + 12, INK.text, 'right');
      disc(ctx, px, py, 5.5, INK.accent);
      label(ctx, kind === 'xi' ? 'w = ξ(s)' : 'w = ζ(s)', 10, 14, INK.accent);
      label(ctx, `${fixed(turnsSoFar, 2)} turns so far`, w - 10, 14, INK.computed, 'right');
    },
    [trace, image, progress, kind, shown, turnsSoFar, mode],
  );

  // --- The running change of argument -------------------------------------------------------

  const argRef = useCanvas(
    (ctx, w, h) => {
      const turns = trace.arg.map((a) => a / TWO_PI);
      const lo = Math.min(0, ...turns) - 0.4;
      const hi = Math.max(1, ...turns) + 0.4;
      const plot = makePlot(w, h, [0, 1], [lo, hi], { left: 38, right: 10, top: 12, bottom: 30 });
      const whole: number[] = [];
      const stride = Math.max(1, Math.ceil((hi - lo) / 6));
      for (let k = Math.ceil(lo); k <= hi; k++) if (k % stride === 0) whole.push(k);
      drawAxes(ctx, plot, [], whole, { yLabel: 'turns' });
      if (mode === 'rectangle') {
        const edges = [0, ...contour.breaks, 1];
        const names = ['right edge', 'top', 'left edge', 'bottom'];
        for (let i = 0; i < 4; i++) {
          if (i > 0) drawCurve(ctx, plot, [[edges[i], lo], [edges[i], hi]], INK.grid, 1);
          const wide = plot.x(edges[i + 1]) - plot.x(edges[i]);
          if (wide > 54) label(ctx, names[i], plot.x((edges[i] + edges[i + 1]) / 2), plot.top + plot.height + 13, INK.dim, 'center');
        }
      } else {
        label(ctx, 'once round the loop, anticlockwise', plot.left + plot.width / 2, plot.top + plot.height + 13, INK.dim, 'center');
      }
      const pts: [number, number][] = trace.u.map((u, i) => [u, turns[i]]);
      drawCurve(ctx, plot, pts, 'rgba(226, 232, 240, 0.3)', 1.2);
      drawCurve(ctx, plot, pts.slice(0, shown), INK.computed, 2.2);
      disc(ctx, plot.x(progress), plot.y(turnsSoFar), 5, INK.accent);
    },
    [trace, contour, progress, mode, shown, turnsSoFar, kind],
  );

  // --- Dragging ------------------------------------------------------------------------------

  const toS = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = sPlot(e.currentTarget);
    const [px, py] = pointerPos(e);
    const t = T_RANGE[0] + ((plot.top + plot.height - py) / plot.height) * (T_RANGE[1] - T_RANGE[0]);
    return { plot, px, py, sigma: plot.xInv(px), t };
  };

  const moveLoop = (sigma: number, t: number) => {
    setLoop((l) => ({
      ...l,
      re: clamp(snap(sigma, 0.05), SIGMA_RANGE[0] + l.a, SIGMA_RANGE[1] - l.a),
      im: clamp(snap(t, 0.25), T_RANGE[0] + 0.5, T_RANGE[1] - 0.5),
    }));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { plot, px, py, sigma, t } = toS(e);
    const near = (s: Complex, reach: number) => Math.hypot(plot.x(s.re) - px, plot.y(s.im) - py) < reach;
    let next: Drag | null = null;
    if (plant && quartet.some((s) => near(s, 18))) {
      next = { kind: 'planted' };
    } else if (mode === 'rectangle') {
      const { sigmaMin, sigmaMax, tMin, tMax } = rectangle;
      for (const right of [false, true]) {
        for (const top of [false, true]) {
          if (!next && near({ re: right ? sigmaMax : sigmaMin, im: top ? tMax : tMin }, 20)) next = { kind: 'corner', right, top };
        }
      }
      if (!next && contour.contains({ re: sigma, im: t })) next = { kind: 'move', dSigma: sigma - sigmaMin, dT: t - tMin };
    } else {
      // A tap outside the loop brings it there; a drag inside carries it along.
      const inside = contour.contains({ re: sigma, im: t });
      next = { kind: 'move', dSigma: inside ? sigma - loop.re : 0, dT: inside ? t - loop.im : 0 };
      if (!inside) moveLoop(sigma, t);
    }
    if (!next) return;
    drag.current = next;
    e.currentTarget.setPointerCapture(e.pointerId);
    settle();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const { sigma, t } = toS(e);
    if (d.kind === 'planted') {
      setPlanted({
        re: clamp(snap(0.5 + Math.abs(sigma - 0.5), 0.01), 0.55, 0.98),
        im: clamp(snap(Math.abs(t), 0.1), 2, 52),
      });
    } else if (d.kind === 'corner') {
      setRectangle((r) => {
        const next = { ...r };
        const s = clamp(snap(sigma, 0.05), SIGMA_RANGE[0] + 0.1, SIGMA_RANGE[1] - 0.1);
        const h = clamp(snap(t, 0.25), T_RANGE[0] + 0.5, T_RANGE[1] - 0.5);
        if (d.right) next.sigmaMax = Math.max(s, r.sigmaMin + 0.2);
        else next.sigmaMin = Math.min(s, r.sigmaMax - 0.2);
        if (d.top) next.tMax = Math.max(h, r.tMin + 1);
        else next.tMin = Math.min(h, r.tMax - 1);
        return next;
      });
    } else if (mode === 'loop') {
      moveLoop(sigma - d.dSigma, t - d.dT);
    } else {
      setRectangle((r) => {
        const width = r.sigmaMax - r.sigmaMin;
        const tall = r.tMax - r.tMin;
        const sigmaMin = clamp(snap(sigma - d.dSigma, 0.05), SIGMA_RANGE[0] + 0.1, SIGMA_RANGE[1] - 0.1 - width);
        const tMin = clamp(snap(t - d.dT, 0.25), T_RANGE[0] + 0.5, T_RANGE[1] - 0.5 - tall);
        return { sigmaMin, sigmaMax: sigmaMin + width, tMin, tMax: tMin + tall };
      });
    }
  };

  const endDrag = () => {
    drag.current = null;
  };

  // --- Presets and words -----------------------------------------------------------------------

  const firstZero = zeros[0];
  const presets: { name: string; kind?: CountedFunction; loop: Loop }[] = [
    { name: 'Round the first zero', loop: { re: 0.5, im: snap(firstZero, 0.25), a: 0.4 } },
    { name: 'Round the pole of ζ', kind: 'zeta', loop: { re: 1, im: 0, a: 0.3 } },
    { name: 'Zero and pole together', kind: 'zeta', loop: { re: 0.75, im: 7, a: 0.75 } },
    { name: 'An empty patch', loop: { re: 2, im: 34, a: 0.5 } },
    { name: 'A trivial zero of ζ', kind: 'zeta', loop: { re: -2, im: 0, a: 0.3 } },
  ];

  const name = kind === 'xi' ? 'ξ' : 'ζ';
  const zerosInside = known.lineZeros.length;
  const times = (n: number) => (n === 1 ? 'once' : `${n} times`);
  const windingWords =
    trace.winding === 0
      ? 'does not go round 0 at all'
      : trace.winding > 0
        ? `goes round 0 ${times(trace.winding)} anticlockwise`
        : `goes round 0 ${times(-trace.winding)} clockwise, which counts as ${String(trace.winding).replace('-', '−')}`;
  let tone: 'emerald' | 'rose' | 'amber' = 'emerald';
  let story: React.ReactNode;
  if (broken) {
    tone = 'amber';
    story = (
      <>
        The loop runs through, or within a hair’s breadth of, a zero or the pole. The argument has no value at such a
        point, so the count is undefined there. Move the loop a little.
      </>
    );
  } else if (unaccounted !== 0) {
    tone = 'rose';
    story = (
      <>
        The image goes round 0 {trace.winding} times, but sign changes on the critical line account for only{' '}
        {known.expected}. {unaccounted === 1 ? 'One zero is' : `${unaccounted} zeros are`} inside the loop and not on
        the line. This is how a counterexample to the Riemann hypothesis would have shown itself: the planted zeros
        leave every sign of Z(t) as it was, so the search on the line sees nothing, and the two counts disagree. No
        such disagreement was ever found, and the proof of 2026 shows that none can be; the zeros drawn in rose are
        invented for this demo.
      </>
    );
  } else {
    story = (
      <>
        The image of the loop under {name} {windingWords}. Inside the loop, sign changes on the
        critical line found {zerosInside} {zerosInside === 1 ? 'zero' : 'zeros'}
        {known.trivialZeros.length ? `, there ${known.trivialZeros.length === 1 ? 'is 1 trivial zero' : `are ${known.trivialZeros.length} trivial zeros`}` : ''}
        {known.pole ? ', and the pole at s = 1 counts as −1' : ''}: {known.expected} in all. The two numbers agree, so
        every zero inside is accounted for, and there is none anywhere else in the loop.
      </>
    );
  }

  return (
    <DemoFrame embedId="winding-number-and-zeros">
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={sRef}
          className="h-[380px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`The s-plane with the critical line and the zeros found on it. A ${mode === 'rectangle' ? 'rectangle' : 'loop'} that can be dragged; it holds ${zerosInside} zeros found on the line.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <canvas
          ref={wRef}
          className="h-[380px] w-full"
          role="img"
          aria-label={`The image of the loop under ${kind === 'xi' ? 'xi' : 'zeta'}, drawn with its distance from zero compressed. It winds round zero ${trace.winding} times.`}
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={argRef}
          className="h-[150px] w-full"
          role="img"
          aria-label={`The change of argument, in turns, against distance round the loop. It ends at ${trace.winding}.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (playing ? setPlaying(false) : progress >= 1 ? replay() : setPlaying(true))}>
            {playing ? 'Pause' : progress >= 1 ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRectangle(DEFAULT_RECTANGLE);
              setLoop({ re: 0.5, im: 14.25, a: 0.4 });
              setPlanted(DEFAULT_PLANTED);
              setPlant(false);
              setKind(mode === 'rectangle' ? 'xi' : kind);
              replay();
            }}
          >
            Reset
          </ActionButton>
          <span className="ml-1 text-xs text-muted-foreground">Loop:</span>
          <OptionGroup
            options={MODES}
            value={mode}
            onValueChange={(value) => {
              setMode(value);
              replay();
            }}
            aria-label="Shape of the loop"
          />
          <span className="ml-1 text-xs text-muted-foreground">Function:</span>
          <OptionGroup
            options={FUNCTIONS}
            value={kind}
            onValueChange={(value) => {
              setKind(value);
              settle();
            }}
            aria-label="Function whose zeros are counted"
          />
          <ToggleButton
            pressed={plant}
            onPressedChange={(on) => {
              setPlant(on);
              settle();
            }}
            tone="rose"
          >
            Plant a zero off the line
          </ToggleButton>
        </div>

        {mode === 'loop' && (
          <div className="flex flex-wrap items-center gap-2">
            {presets.map((preset) => (
              <ActionButton
                key={preset.name}
                onClick={() => {
                  setLoop(preset.loop);
                  if (preset.kind) setKind(preset.kind);
                  replay();
                }}
              >
                {preset.name}
              </ActionButton>
            ))}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Speed of the moving point"
            value={speed}
            displayValue={`${fixed(speed, 2)}×`}
            min={0.25}
            max={4}
            step={0.25}
            onValueChange={setSpeed}
          />
          {mode === 'loop' && (
            <LabeledSlider
              label="Size of the loop (half-width in σ)"
              value={loop.a}
              displayValue={fixed(loop.a, 2)}
              min={0.15}
              max={1.2}
              step={0.05}
              onValueChange={(a) => {
                setLoop((l) => ({ ...l, a, re: clamp(l.re, SIGMA_RANGE[0] + a, SIGMA_RANGE[1] - a) }));
                settle();
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={broken ? '—' : String(trace.winding).replace('-', '−')} label={`winding number of the image: zeros of ${name} inside minus poles`} tone="emerald" />
          <DemoStat
            value={String(known.expected).replace('-', '−')}
            label={
              kind === 'zeta' && (known.pole || known.trivialZeros.length)
                ? `known inside: ${zerosInside} on the line, ${known.trivialZeros.length} trivial, ${known.pole ? 'pole −1' : 'no pole'}`
                : 'zeros inside found by sign changes on the line'
            }
          />
          <DemoStat
            value={broken ? '—' : String(unaccounted).replace('-', '−')}
            label={
              plantedInside
                ? `unaccounted for (${plantedInside} planted off the line inside the loop)`
                : unaccounted === 0
                  ? 'unaccounted for: all are on the line'
                  : 'unaccounted for'
            }
            tone="emerald"
            alarming={!broken && unaccounted !== 0}
          />
          <DemoStat value={`${fixed(turnsSoFar, 3)}`} label={`turns so far, ${Math.round(progress * 100)}% of the way round`} tone="emerald" />
        </div>

        <DemoCallout tone={tone}>{story}</DemoCallout>

        <Legend>
          <Key colour={INK.computed}>the loop travelled so far, and its image</Key>
          <Key colour={INK.accent}>the moving point s and its image w</Key>
          <Key colour={INK.zero}>zero found by a sign change</Key>
          <Key colour={INK.line}>critical line</Key>
          <Key colour={INK.error}>hypothetical zero off the line</Key>
        </Legend>
        <DemoNote>
          Drag the rectangle by its inside, or a corner by its square handle; in the other mode drag the loop or tap
          where you want it. The size of {name} round a loop can vary by a factor of 10<sup>10</sup> or more, so the
          picture on the right keeps each point’s direction from 0 exactly and compresses its distance on a
          logarithmic scale: the rings mark powers of ten. That changes the shape and not the number of turns. The
          loop is followed in {trace.evaluations.toLocaleString('en-US')} values of {name}, halving any step on which
          the direction turns by more than 1/32 of a turn. The two axes on the left have different scales, so a
          “small loop” is an ellipse twelve times as tall in t as it is wide in σ. A planted zero comes with its
          mirror image in the critical line and both of their conjugates, as the symmetries of ξ require.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
