'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  positionAfterTime,
  simulateFall,
  speedSquaredAfterDistance,
  stateAt,
  velocityAfterTime,
} from '@/lib/mechanics/kinematics';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, arrow, disc, drawCurve, label, pointerPos, useCanvas } from '../shared/canvas';
import {
  ComparisonTable,
  Key,
  Legend,
  PlaybackButtons,
  boxPlot,
  clamp,
  cursorLine,
  timeAxes,
  usePlayback,
  withUnit,
  type Box,
} from './shared';

/**
 * A ball released (or thrown straight up) beside a ruler and photographed
 * with a flash every 0.1 s, with its height, velocity and acceleration
 * graphs and the three constant-acceleration formulas checked against the
 * stepped motion.
 */

const START_HEIGHT = 5; // m
const FLASH = 0.1; // s
const STEP = 0.001; // s; RK4 is exact for constant acceleration, so this only sets the sampling

const WORLDS = [
  { value: 'earth', label: 'Earth 9.81', g: G_EARTH },
  { value: 'moon', label: 'Moon 1.62', g: 1.62 },
  { value: 'mars', label: 'Mars 3.72', g: 3.72 },
] as const;
type World = (typeof WORLDS)[number]['value'] | 'custom';

/** How the canvas is divided: the ruler on the left, three graphs stacked on the right. */
function layout(width: number, height: number): { ruler: Box; graphs: Box[] } {
  const rulerWidth = Math.round(clamp(width * 0.3, 104, 170));
  const each = (height - 14) / 3;
  return {
    ruler: { x: 0, y: 0, w: rulerWidth, h: height },
    graphs: [0, 1, 2].map((i) => ({ x: rulerWidth, y: i * each, w: width - rulerWidth, h: each + (i === 2 ? 14 : 0) })),
  };
}

export function FallingBall() {
  const [g, setG] = useState<number>(G_EARTH);
  const [world, setWorld] = useState<World>('earth');
  const [v0, setV0] = useState(0);

  const fall = useMemo(() => simulateFall({ height: START_HEIGHT, v0, g }, STEP), [g, v0]);
  const playback = usePlayback(fall.duration, 0.65);
  const { t } = playback;
  const [y, v] = stateAt(fall, t);

  const apexTime = v0 / g;
  const apex = START_HEIGHT + (v0 * v0) / (2 * g);
  const top = Math.max(6, Math.ceil(apex + 0.4));

  // The flash images taken so far, and the change in height between successive ones.
  const flashes = useMemo(() => {
    const heights: number[] = [];
    for (let k = 0; k * FLASH <= fall.duration + 1e-9; k++) heights.push(stateAt(fall, k * FLASH)[0]);
    return heights;
  }, [fall]);
  const taken = Math.min(flashes.length, Math.floor(t / FLASH + 1e-9) + 1);
  const gaps = flashes.slice(1, 7).map((h, i) => h - flashes[i]);
  const increments = gaps.slice(1).map((gap, i) => gap - gaps[i]);

  const curves = useMemo(() => {
    const stride = Math.max(1, Math.round(fall.states.length / 400));
    const ys: [number, number][] = [];
    const vs: [number, number][] = [];
    for (let i = 0; i < fall.states.length; i += stride) {
      ys.push([i * STEP, fall.states[i][0]]);
      vs.push([i * STEP, fall.states[i][1]]);
    }
    ys.push([fall.duration, fall.final[0]]);
    vs.push([fall.duration, fall.final[1]]);
    return { ys, vs };
  }, [fall]);

  const tRange: [number, number] = [0, fall.duration];
  const vLimit = Math.max(Math.abs(fall.final[1]), v0) * 1.12;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { ruler, graphs } = layout(width, height);

      // --- the ruler and the stroboscopic photograph ---
      const base = height - 26;
      const scale = (base - 24) / top;
      const py = (h: number) => base - h * scale;
      const rulerX = 46;
      const ballX = rulerX + (ruler.w - rulerX) / 2;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rulerX, py(0));
      ctx.lineTo(rulerX, py(top));
      ctx.stroke();
      const fine = scale > 40 ? 0.5 : 1;
      for (let m = 0; m <= top + 1e-9; m += fine) {
        const major = Math.abs(m - Math.round(m)) < 1e-9 && (top <= 12 || Math.round(m) % 5 === 0);
        ctx.beginPath();
        ctx.moveTo(rulerX - (major ? 8 : 4), py(m));
        ctx.lineTo(rulerX, py(m));
        ctx.stroke();
        if (major) label(ctx, `${Math.round(m)} m`, rulerX - 11, py(m), INK.dim, 'right');
      }
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.moveTo(8, py(0));
      ctx.lineTo(ruler.w - 6, py(0));
      ctx.stroke();
      label(ctx, 'ground', ballX, py(0) + 13, INK.dim, 'center');

      ctx.save();
      ctx.strokeStyle = INK.body;
      ctx.fillStyle = INK.bodySoft;
      ctx.lineWidth = 1;
      for (let k = 0; k < taken; k++) {
        ctx.beginPath();
        ctx.arc(ballX, py(flashes[k]), 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      disc(ctx, ballX, py(y), 6.5, INK.body);
      const vScale = 46 / Math.max(vLimit, 1);
      arrow(ctx, ballX + 14, py(y), 0, -v * vScale, INK.velocity, 2.5);
      arrow(ctx, ballX - 14, py(y), 0, 26, INK.acceleration, 2.5);
      label(ctx, 'v', ballX + 24, py(y) - (v * vScale) / 2, INK.velocity);
      label(ctx, 'a', ballX - 24, py(y) + 13, INK.acceleration, 'right');
      label(ctx, `flash every ${FLASH} s`, ruler.w / 2 + 4, 12, INK.dim, 'center');

      // --- three graphs against time ---
      const yPlot = timeAxes(ctx, width, height, graphs[0], tRange, [0, top], 'height y (m)', INK.body);
      drawCurve(
        ctx,
        yPlot,
        curves.ys.map(([time]) => [time, positionAfterTime(START_HEIGHT, v0, -g, time)]),
        INK.exact,
        1.5,
        [5, 4],
      );
      drawCurve(
        ctx,
        yPlot,
        curves.ys.filter(([time]) => time <= t),
        INK.body,
        2.5,
      );
      for (let k = 0; k < taken; k++) disc(ctx, yPlot.x(k * FLASH), yPlot.y(flashes[k]), 2, INK.body);
      cursorLine(ctx, yPlot, t);

      const vPlot = timeAxes(ctx, width, height, graphs[1], tRange, [-vLimit, vLimit], 'velocity v (m/s)', INK.velocity);
      drawCurve(
        ctx,
        vPlot,
        [
          [0, v0],
          [fall.duration, velocityAfterTime(v0, -g, fall.duration)],
        ],
        INK.exact,
        1.5,
        [5, 4],
      );
      drawCurve(
        ctx,
        vPlot,
        curves.vs.filter(([time]) => time <= t),
        INK.velocity,
        2.5,
      );
      cursorLine(ctx, vPlot, t);
      disc(ctx, vPlot.x(t), vPlot.y(v), 4, INK.velocity);

      const aLimit = Math.max(12, g * 1.3);
      const aPlot = timeAxes(ctx, width, height, graphs[2], tRange, [-aLimit, aLimit], 'acceleration a (m/s²)', INK.acceleration, 'time t (s)');
      drawCurve(
        ctx,
        aPlot,
        [
          [0, -g],
          [t, -g],
        ],
        INK.acceleration,
        2.5,
      );
      cursorLine(ctx, aPlot, t);
      disc(ctx, aPlot.x(t), aPlot.y(-g), 4, INK.acceleration);
      if (v0 > 0) {
        for (const plot of [yPlot, vPlot, aPlot]) cursorLine(ctx, plot, apexTime, INK.exact);
        label(ctx, 'top: v = 0', vPlot.x(apexTime) + 5, vPlot.top + 10, INK.exact);
      }
    },
    [fall, t, top, taken, flashes, curves, vLimit, y, v],
  );

  const scrub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const canvas = e.currentTarget;
    const [px] = pointerPos(e);
    const { ruler, graphs } = layout(canvas.clientWidth, canvas.clientHeight);
    if (px < ruler.w) return;
    const plot = boxPlot(canvas.clientWidth, canvas.clientHeight, graphs[0], tRange, [0, 1]);
    playback.seek(clamp(plot.xInv(px), 0, fall.duration));
  };

  const change = (next: { g?: number; v0?: number; world?: World }) => {
    if (next.g !== undefined) setG(next.g);
    if (next.v0 !== undefined) setV0(next.v0);
    setWorld(next.world ?? (next.g !== undefined ? 'custom' : world));
    playback.restart();
  };

  const rows = [
    {
      key: 'v',
      what: 'velocity now',
      formula: (
        <>
          v = v<sub>0</sub> + at
        </>
      ),
      predicted: withUnit(velocityAfterTime(v0, -g, t), 4, 'm/s'),
      measured: withUnit(v, 4, 'm/s'),
    },
    {
      key: 'y',
      what: 'height now',
      formula: (
        <>
          y = y<sub>0</sub> + v<sub>0</sub>t + ½at<sup>2</sup>
        </>
      ),
      predicted: withUnit(positionAfterTime(START_HEIGHT, v0, -g, t), 4, 'm'),
      measured: withUnit(y, 4, 'm'),
    },
    {
      key: 'v2',
      what: 'speed squared now',
      formula: (
        <>
          v<sup>2</sup> = v<sub>0</sub>
          <sup>2</sup> + 2aΔy
        </>
      ),
      predicted: withUnit(speedSquaredAfterDistance(v0, -g, y - START_HEIGHT), 4, 'm²/s²'),
      measured: withUnit(v * v, 4, 'm²/s²'),
    },
  ];

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[460px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`A ball ${v0 > 0 ? 'thrown upwards' : 'released'} from ${START_HEIGHT} metres beside a ruler, photographed every tenth of a second, with graphs of its height, velocity and acceleration against time. Drag across the graphs to move the time cursor.`}
          onPointerDown={scrub}
          onPointerMove={scrub}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <PlaybackButtons playback={playback} startLabel="Release" stepSeconds={FLASH} />
          {v0 > 0 && <ActionButton onClick={() => playback.seek(apexTime)}>Go to the top</ActionButton>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Gravity, m/s²:</span>
          {WORLDS.map((option) => (
            <ToggleButton
              key={option.value}
              pressed={world === option.value}
              onPressedChange={() => change({ g: option.g, world: option.value })}
            >
              {option.label}
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Gravitational acceleration g"
            value={Number(g.toFixed(2))}
            displayValue={withUnit(g, 2, 'm/s²')}
            min={1}
            max={25}
            step={0.01}
            onValueChange={(value) => change({ g: value })}
            tone="violet"
          />
          <LabeledSlider
            label="Initial upward velocity v_0"
            value={v0}
            displayValue={withUnit(v0, 1, 'm/s')}
            min={0}
            max={8}
            step={0.5}
            onValueChange={(value) => change({ v0: value })}
            tone="blue"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withUnit(t, 3, 's')} label="time since release" />
          <DemoStat value={withUnit(y, 3, 'm')} label="height y" tone="orange" />
          <DemoStat value={withUnit(v, 3, 'm/s')} label="velocity v (up is positive)" tone="blue" />
          <DemoStat value={withUnit(-g, 2, 'm/s²')} label="acceleration a: the same at every instant" tone="violet" />
        </div>

        <div className="rounded-lg border p-3 text-sm">
          <div className="text-xs text-muted-foreground">
            Change in height between one flash and the next, measured from the first {gaps.length + 1} images
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
            {gaps.map((gap, i) => (
              <span key={i}>{withUnit(gap, 3, 'm')}</span>
            ))}
          </div>
          {v0 === 0 ? (
            <div className="mt-2">
              <span className="text-xs text-muted-foreground">As multiples of the first gap: </span>
              <span className="font-mono tabular-nums">{gaps.map((gap) => fixed(gap / gaps[0], 3)).join(' : ')}</span>
            </div>
          ) : (
            <div className="mt-2">
              <span className="text-xs text-muted-foreground">Each gap minus the one before: </span>
              <span className="font-mono tabular-nums">{increments.map((d) => withUnit(d, 3, 'm')).join(', ')}</span>
            </div>
          )}
        </div>

        <ComparisonTable rows={rows} caption="The three constant-acceleration formulas beside the simulated values at the time cursor" />

        <DemoCallout>
          {v0 === 0 ? (
            <>
              From rest, the distances fallen in successive equal times go as 1 : 3 : 5 : 7, the odd numbers. Galileo
              found this rule with balls on a ramp. It holds for any g: try the Moon, where everything takes longer
              but the ratios are the same. Adding odd numbers gives squares (1, 4, 9, 16), which is the t<sup>2</sup>{' '}
              in the formula for height.
            </>
          ) : (
            <>
              Thrown upwards at {fixed(v0, 1)} m/s the ball slows, stops for an instant at t = v<sub>0</sub>/g ={' '}
              {fixed(apexTime, 3)} s, {fixed(apex - START_HEIGHT, 3)} m above where it left the hand, and comes back.
              At the top the velocity is zero but the acceleration is still −{fixed(g, 2)} m/s²: the acceleration
              graph never leaves its flat line. If the acceleration were zero there too, the ball would stay at the
              top. Every gap between flashes differs from the last by the same amount, −g × (0.1 s)<sup>2</sup> ={' '}
              {fixed(-g * FLASH * FLASH, 3)} m.
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>the ball and its height</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.exact} dashed>
            the formulas
          </Key>
        </Legend>
        <DemoNote>
          Heights in metres above the ground, up positive, so a = −g. The ruler is to scale; the ball is not. No air:
          the next panel switches it on. The motion is stepped with fourth-order Runge–Kutta at {STEP} s, which is
          exact for a constant acceleration up to rounding, so formula and simulation agree to every digit shown.
        </DemoNote>
      </DemoControls>
    </>
  );
}
