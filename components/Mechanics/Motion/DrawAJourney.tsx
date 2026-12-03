'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  areaUnder,
  differentiate,
  distanceTravelled,
  journeyFromPosition,
  journeyFromVelocity,
  sampleAt,
  smoothSamples,
} from '@/lib/mechanics/kinematics';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, arrow, disc, drawCurve, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, boxPlot, clamp, cursorLine, plotValueAt, rangeAround, timeAxes, withUnit } from './shared';

/**
 * A walker on a straight road acts out a position–time graph the reader
 * draws. Velocity is computed as the slope of the position graph and
 * acceleration as the slope of that; read the other way, the area under the
 * velocity graph is the change in position. A second mode has the reader draw
 * the velocity graph and builds the position graph from accumulated area.
 */

type Mode = 'position' | 'velocity';
type PresetId = 'steady' | 'stop-back' | 'speeding' | 'there-back' | 'custom';

const DURATION = 10; // s
const N = 200;
const DT = DURATION / N;
const ROAD: [number, number] = [0, 10]; // m, the stretch of road a drawn position graph can use
const V_DRAW: [number, number] = [-3, 3]; // m/s, the range a drawn velocity graph can use
const SMOOTH_PASSES = 60;

const PRESETS: { value: Exclude<PresetId, 'custom'>; label: string }[] = [
  { value: 'steady', label: 'Steady walk' },
  { value: 'stop-back', label: 'Walk, stop, walk back' },
  { value: 'speeding', label: 'Speeding up' },
  { value: 'there-back', label: 'There and back' },
];
const MODES: { value: Mode; label: string }[] = [
  { value: 'position', label: 'Draw position' },
  { value: 'velocity', label: 'Draw velocity' },
];

function presetPositions(id: Exclude<PresetId, 'custom'>): number[] {
  const at = (f: (t: number) => number) => Array.from({ length: N + 1 }, (_, i) => f(i * DT));
  switch (id) {
    case 'steady':
      return at((t) => 1 + 0.8 * t);
    case 'stop-back':
      // 2 m/s for 3 s, a 3 s stop, then back at 1 m/s; the corners are rounded so the accelerations are finite.
      return smoothSamples(
        at((t) => (t < 3 ? 1 + 2 * t : t < 6 ? 7 : 7 - (t - 6))),
        24,
      );
    case 'speeding':
      return at((t) => 0.5 + 0.09 * t * t);
    case 'there-back':
      return at((t) => 1 + 4 * (1 - Math.cos((2 * Math.PI * t) / DURATION)));
  }
}

interface Drawing {
  mode: Mode;
  /** The drawn graph: positions (m) or velocities (m/s) at each sample. */
  samples: number[];
  /** Starting position when the velocity graph is the one drawn, m. */
  x0: number;
  /** Hand-drawn curves are smoothed before their slopes are taken. */
  smooth: boolean;
}

const INITIAL: Drawing = { mode: 'position', samples: presetPositions('there-back'), x0: 1, smooth: false };

const ROAD_HEIGHT = 84;

function describe(v: number, a: number): { headline: string; detail: string } {
  const still = Math.abs(v) < 0.05;
  const steady = Math.abs(a) < 0.03;
  const direction = v > 0 ? 'forwards' : 'backwards';
  if (still && steady) return { headline: 'Standing still', detail: 'The position graph is flat here: slope zero, velocity zero.' };
  if (still)
    return {
      headline: 'Stopped for an instant',
      detail: `The velocity is zero but the acceleration is not: the walker is turning round, about to move ${a > 0 ? 'forwards' : 'backwards'}.`,
    };
  if (steady)
    return {
      headline: `Moving ${direction} at a steady speed`,
      detail: `The position graph is a straight ${v > 0 ? 'uphill' : 'downhill'} line here, so the velocity graph is flat and the acceleration is zero.`,
    };
  if (v * a > 0)
    return {
      headline: `Moving ${direction} and speeding up`,
      detail:
        v < 0
          ? 'The acceleration is negative, and the walker is getting faster. A negative acceleration only means slowing down when the velocity is positive: what matters is whether the two arrows point the same way.'
          : 'Velocity and acceleration point the same way, so the speed is growing.',
    };
  return {
    headline: `Moving ${direction} and slowing down`,
    detail:
      v < 0
        ? 'The acceleration is positive, yet the walker is slowing: it points against the velocity. The sign of the acceleration alone does not tell you whether something is speeding up.'
        : 'The acceleration points against the velocity, so the speed is shrinking.',
  };
}

export function DrawAJourney() {
  const [drawing, setDrawing] = useState<Drawing>(INITIAL);
  const [preset, setPreset] = useState<PresetId>('there-back');
  const [t, setT] = useState(6.5);
  const [playing, setPlaying] = useState(false);
  const [showArea, setShowArea] = useState(true);
  const [showTangent, setShowTangent] = useState(true);
  const lastIndex = useRef<number | null>(null);

  const { mode } = drawing;

  const journey = useMemo(() => {
    const samples = drawing.smooth ? smoothSamples(drawing.samples, SMOOTH_PASSES) : drawing.samples;
    return drawing.mode === 'position' ? journeyFromPosition(samples, DT) : journeyFromVelocity(samples, DT, drawing.x0);
  }, [drawing]);

  useAnimationLoop((dt) => setT((prev) => Math.min(DURATION, prev + dt)), playing);
  useEffect(() => {
    if (playing && t >= DURATION) setPlaying(false);
  }, [playing, t]);

  const x = sampleAt(journey.x, DT, t);
  const v = sampleAt(journey.v, DT, t);
  const a = sampleAt(journey.a, DT, t);
  const area = areaUnder(journey.v, DT, t);
  const moved = x - journey.x[0];
  const distanceSoFar = distanceTravelled(journey.x, DT, t);
  const state = describe(v, a);

  const xRange: [number, number] = useMemo(() => {
    if (mode === 'position') return ROAD;
    const lo = Math.min(ROAD[0], ...journey.x);
    const hi = Math.max(ROAD[1], ...journey.x);
    const ticks = niceTicks(lo, hi, 4);
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
    return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
  }, [mode, journey]);
  const vRange: [number, number] = useMemo(() => (mode === 'velocity' ? V_DRAW : rangeAround(journey.v, 1.5)), [mode, journey]);
  const aRange: [number, number] = useMemo(() => rangeAround(journey.a, 1), [journey]);

  // --- the road -------------------------------------------------------------------------

  const roadRef = useCanvas(
    (ctx, width, height) => {
      const left = 24;
      const right = width - 24;
      const y = height - 30;
      const px = (m: number) => left + ((m - xRange[0]) / (xRange[1] - xRange[0])) * (right - left);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.lineWidth = 1;
      for (const m of niceTicks(xRange[0], xRange[1], width < 480 ? 5 : 10)) {
        ctx.beginPath();
        ctx.moveTo(px(m), y);
        ctx.lineTo(px(m), y + 6);
        ctx.stroke();
        label(ctx, `${m}`, px(m), y + 16, INK.dim, 'center');
      }
      label(ctx, 'm', right + 12, y + 16, INK.dim, 'center');
      // Where the walk began, and the ground covered so far.
      ctx.strokeStyle = INK.bodySoft;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px(journey.x[0]), y);
      const upTo = Math.min(N, Math.floor(t / DT));
      for (let i = 1; i <= upTo; i++) ctx.lineTo(px(journey.x[i]), y);
      ctx.lineTo(px(x), y);
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(journey.x[0]), y, 4, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'start', px(journey.x[0]), y - 12, INK.dim, 'center');

      // The walker, with its velocity and acceleration drawn on it.
      const wx = px(x);
      const wy = y - 16;
      disc(ctx, wx, wy, 9, INK.body);
      const pxPerMetre = (right - left) / (xRange[1] - xRange[0]);
      const vLength = clamp(v * pxPerMetre, -0.45 * width, 0.45 * width);
      const aLength = clamp(a * pxPerMetre * 1.5, -0.45 * width, 0.45 * width);
      arrow(ctx, wx, wy - 14, vLength, 0, INK.velocity, 2.5);
      arrow(ctx, wx, wy - 28, aLength, 0, INK.acceleration, 2.5);
      label(ctx, 'v', wx + vLength + (vLength >= 0 ? 8 : -8), wy - 14, INK.velocity, vLength >= 0 ? 'left' : 'right');
      label(ctx, 'a', wx + aLength + (aLength >= 0 ? 8 : -8), wy - 28, INK.acceleration, aLength >= 0 ? 'left' : 'right');
    },
    [journey, t, xRange],
  );

  // --- the three graphs -----------------------------------------------------------------

  const curve = (values: number[]): [number, number][] => values.map((value, i) => [i * DT, value]);
  const whole = (width: number, height: number) => ({ x: 0, y: 0, w: width, h: height });

  const positionRef = useCanvas(
    (ctx, width, height) => {
      const plot = timeAxes(ctx, width, height, whole(width, height), [0, DURATION], xRange, 'position x (m)', INK.body);
      drawCurve(ctx, plot, curve(journey.x), INK.body, 2.5);
      cursorLine(ctx, plot, t);
      if (showTangent) {
        // The tangent: a straight line through the cursor point with the curve's slope there.
        const reach = 1.4;
        drawCurve(
          ctx,
          plot,
          [
            [t - reach, x - v * reach],
            [t + reach, x + v * reach],
          ],
          INK.velocity,
          1.75,
        );
        const flip = plot.x(t) > plot.left + plot.width * 0.62;
        label(
          ctx,
          `slope = ${fixed(v, 2)} m/s`,
          plot.x(t) + (flip ? -10 : 10),
          clamp(plot.y(x) - 16, plot.top + 10, plot.top + plot.height - 10),
          INK.velocity,
          flip ? 'right' : 'left',
        );
      }
      disc(ctx, plot.x(t), plot.y(x), 4.5, INK.body);
      if (mode === 'position') label(ctx, 'draw here', plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right');
    },
    [journey, t, xRange, showTangent, mode, x, v],
  );

  const velocityRef = useCanvas(
    (ctx, width, height) => {
      const plot = timeAxes(ctx, width, height, whole(width, height), [0, DURATION], vRange, 'velocity v (m/s)', INK.velocity);
      if (showArea) {
        // Signed area from the start to the cursor: above the axis counts forwards, below counts backwards.
        const upTo = Math.min(N, Math.floor(t / DT));
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        for (const sign of [1, -1]) {
          ctx.fillStyle = sign > 0 ? INK.bodySoft : 'rgba(148, 163, 184, 0.28)';
          ctx.beginPath();
          ctx.moveTo(plot.x(0), plot.y(0));
          for (let i = 0; i <= upTo; i++) ctx.lineTo(plot.x(i * DT), plot.y(sign * Math.max(0, sign * journey.v[i])));
          ctx.lineTo(plot.x(t), plot.y(sign * Math.max(0, sign * v)));
          ctx.lineTo(plot.x(t), plot.y(0));
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      drawCurve(ctx, plot, curve(journey.v), INK.velocity, 2.5);
      cursorLine(ctx, plot, t);
      disc(ctx, plot.x(t), plot.y(v), 4.5, INK.velocity);
      if (showArea) label(ctx, `area so far = ${fixed(area, 2)} m`, plot.left + plot.width - 4, plot.top + plot.height - 10, INK.body, 'right');
      if (mode === 'velocity') label(ctx, 'draw here', plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right');
    },
    [journey, t, vRange, showArea, mode, v, area],
  );

  const accelerationRef = useCanvas(
    (ctx, width, height) => {
      const plot = timeAxes(
        ctx,
        width,
        height,
        whole(width, height),
        [0, DURATION],
        aRange,
        'acceleration a (m/s²)',
        INK.acceleration,
        'time t (s)',
      );
      drawCurve(ctx, plot, curve(journey.a), INK.acceleration, 2.5);
      cursorLine(ctx, plot, t);
      disc(ctx, plot.x(t), plot.y(a), 4.5, INK.acceleration);
    },
    [journey, t, aRange, a],
  );

  // --- pointer: draw on one graph, scrub the time on the others -------------------------

  const pointer = (graph: 'position' | 'velocity' | 'acceleration') => (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    if (e.type === 'pointerdown') {
      canvas.setPointerCapture(e.pointerId);
      lastIndex.current = null;
    } else if (e.buttons === 0) return;
    const [px, py] = pointerPos(e);
    const yRange = graph === 'position' ? xRange : graph === 'velocity' ? vRange : aRange;
    const plot = boxPlot(canvas.clientWidth, canvas.clientHeight, whole(canvas.clientWidth, canvas.clientHeight), [0, DURATION], yRange, graph === 'acceleration' ? 36 : undefined);
    const time = clamp(plot.xInv(px), 0, DURATION);
    if (graph !== mode) {
      setPlaying(false);
      setT(time);
      return;
    }
    const limits = mode === 'position' ? ROAD : V_DRAW;
    const value = clamp(plotValueAt(plot, yRange, py), limits[0], limits[1]);
    const index = Math.round(time / DT);
    const from = lastIndex.current ?? index;
    lastIndex.current = index;
    setPlaying(false);
    setPreset('custom');
    setDrawing((prev) => {
      const samples = prev.samples.slice();
      const start = prev.samples[from];
      const lo = Math.min(from, index);
      const hi = Math.max(from, index);
      // Fill every sample between the last pointer position and this one, so a fast stroke leaves no gaps.
      for (let i = lo; i <= hi; i++) {
        if (i !== from) samples[i] = start + ((value - start) * (i - from)) / (index - from);
      }
      samples[index] = value;
      return { ...prev, samples, smooth: true };
    });
  };

  const choosePreset = (id: Exclude<PresetId, 'custom'>) => {
    const positions = presetPositions(id);
    setPreset(id);
    setDrawing(
      mode === 'position'
        ? { mode, samples: positions, x0: positions[0], smooth: false }
        : { mode, samples: differentiate(positions, DT), x0: positions[0], smooth: false },
    );
    setT(0);
    setPlaying(true);
  };

  const chooseMode = (next: Mode) => {
    if (next === mode) return;
    // Keep the same journey; only which of its graphs is the drawn one changes.
    setDrawing(
      next === 'velocity'
        ? { mode: next, samples: journey.v.map((value) => clamp(value, V_DRAW[0], V_DRAW[1])), x0: journey.x[0], smooth: false }
        : { mode: next, samples: journey.x.map((value) => clamp(value, ROAD[0], ROAD[1])), x0: journey.x[0], smooth: false },
    );
  };

  const graphClass = (graph: Mode | 'acceleration') =>
    graph === mode ? 'w-full cursor-crosshair touch-none' : 'w-full cursor-ew-resize touch-pan-y';

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={roadRef}
          className="w-full"
          style={{ height: ROAD_HEIGHT }}
          role="img"
          aria-label={`A walker on a straight road at ${fixed(x, 1)} metres, with a velocity arrow of ${fixed(v, 1)} metres per second and an acceleration arrow of ${fixed(a, 1)} metres per second squared`}
        />
        <canvas
          ref={positionRef}
          className={graphClass('position')}
          style={{ height: 190 }}
          role="img"
          aria-label="Position against time. In draw-position mode, drag across this graph to draw the journey; otherwise drag to move the time cursor."
          onPointerDown={pointer('position')}
          onPointerMove={pointer('position')}
        />
        <canvas
          ref={velocityRef}
          className={graphClass('velocity')}
          style={{ height: 170 }}
          role="img"
          aria-label="Velocity against time: the slope of the position graph. In draw-velocity mode, drag across this graph to draw it; otherwise drag to move the time cursor."
          onPointerDown={pointer('velocity')}
          onPointerMove={pointer('velocity')}
        />
        <canvas
          ref={accelerationRef}
          className={graphClass('acceleration')}
          style={{ height: 170 }}
          role="img"
          aria-label="Acceleration against time: the slope of the velocity graph. Drag to move the time cursor."
          onPointerDown={pointer('acceleration')}
          onPointerMove={pointer('acceleration')}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (t >= DURATION) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : t >= DURATION ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setT((prev) => (prev >= DURATION ? 0 : Math.min(DURATION, prev + 0.25)));
            }}
            title="Move on by 0.25 s"
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setT(0);
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup options={MODES} value={mode} onValueChange={chooseMode} aria-label="Which graph you draw" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Journeys:</span>
          {PRESETS.map((option) => (
            <ToggleButton key={option.value} pressed={preset === option.value} onPressedChange={() => choosePreset(option.value)}>
              {option.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showTangent} onPressedChange={setShowTangent} tone="blue">
            Tangent on the position graph
          </ToggleButton>
          <ToggleButton pressed={showArea} onPressedChange={setShowArea}>
            Area under the velocity graph
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Time"
          value={Number(t.toFixed(2))}
          displayValue={withUnit(t, 2, 's')}
          min={0}
          max={DURATION}
          step={0.05}
          onValueChange={(value) => {
            setPlaying(false);
            setT(value);
          }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={withUnit(x, 2, 'm')} label="position x at the cursor" tone="orange" />
          <DemoStat value={withUnit(v, 2, 'm/s')} label="velocity v: the slope of the position graph" tone="blue" />
          <DemoStat value={withUnit(a, 2, 'm/s²')} label="acceleration a: the slope of the velocity graph" tone="violet" />
          <DemoStat value={withUnit(area, 2, 'm')} label="area under the velocity graph so far" tone="orange" />
          <DemoStat value={withUnit(moved, 2, 'm')} label="displacement so far: position now − position at the start" tone="orange" />
          <DemoStat value={withUnit(distanceSoFar, 2, 'm')} label="distance walked so far, counting both directions" tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withUnit(journey.displacement, 2, 'm')} label="displacement over the whole trip" tone="orange" />
          <DemoStat value={withUnit(journey.distance, 2, 'm')} label="distance over the whole trip" tone="amber" />
          <DemoStat
            value={withUnit(journey.averageVelocity, 2, 'm/s')}
            label="average velocity: displacement ÷ 10 s"
            tone="teal"
          />
          <DemoStat value={withUnit(v, 2, 'm/s')} label="instantaneous velocity, at the cursor" tone="blue" />
        </div>

        <DemoCallout>
          <strong>{state.headline}.</strong> {state.detail}{' '}
          {Math.abs(journey.distance - Math.abs(journey.displacement)) > 0.05 ? (
            <>
              Over the whole trip the walker covers {fixed(journey.distance, 1)} m of ground but ends only{' '}
              {fixed(Math.abs(journey.displacement), 1)} m from the start: distance counts every step, displacement
              only where you finish.
            </>
          ) : (
            <>This trip never turns back, so distance and displacement are the same size.</>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>position, and the walker</Key>
          <Key colour={INK.velocity}>velocity, and the tangent whose slope it is</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.bodySoft}>area that counts forwards (grey: backwards)</Key>
        </Legend>
        <DemoNote>
          {mode === 'position'
            ? 'Drag across the position graph to draw a journey; drag on the other two to move the time cursor.'
            : 'Drag across the velocity graph to draw it; the position graph is built from the area so far. Drag on the other two to move the time cursor.'}{' '}
          Positions in metres, times in seconds, velocities in metres per second, accelerations in metres per second
          squared. The journey is {N} samples {DT} s apart: slopes are differences between neighbouring samples and
          areas are sums of thin trapezia, so the area and the displacement agree to within that sampling. A hand-drawn
          curve is smoothed first, because the acceleration is a slope of a slope and magnifies every wobble of the
          hand.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
