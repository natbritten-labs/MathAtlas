'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { simulateStop, stateAt, stoppingDistance, type Trajectory } from '@/lib/mechanics/kinematics';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, arrow, disc, drawCurve, label, useCanvas } from '../shared/canvas';
import { ComparisonTable, Key, Legend, PlaybackButtons, cursorLine, timeAxes, usePlayback, withUnit, type Box } from './shared';

/**
 * Stopping a car: full speed for the reaction time (distance grows like v),
 * then steady braking (distance grows like v²). A second car at twice the
 * speed makes the square visible.
 */

const THINKING = 'rgba(56, 189, 248, 0.3)';
const BRAKING = 'rgba(167, 139, 250, 0.35)';

function velocityCurve(run: Trajectory): [number, number][] {
  const stride = Math.max(1, Math.round(run.states.length / 300));
  const out: [number, number][] = [];
  for (let i = 0; i < run.states.length; i += stride) out.push([i * run.dt, run.states[i][1]]);
  out.push([run.duration, run.final[1]]);
  return out;
}

export function StoppingDistance() {
  const [speed, setSpeed] = useState(15);
  const [reaction, setReaction] = useState(1);
  const [deceleration, setDeceleration] = useState(7);
  const [compare, setCompare] = useState(true);

  const formula = stoppingDistance(speed, reaction, deceleration);
  const doubled = stoppingDistance(2 * speed, reaction, deceleration);
  const run = useMemo(() => simulateStop(speed, reaction, deceleration), [speed, reaction, deceleration]);
  const fast = useMemo(() => simulateStop(2 * speed, reaction, deceleration), [speed, reaction, deceleration]);
  const duration = compare ? fast.duration : run.duration;
  const playback = usePlayback(duration, Infinity);
  const { t } = playback;
  const now = stateAt(run, t);
  const fastNow = stateAt(fast, t);
  const thinkingMeasured = stateAt(run, reaction)[0];

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const stacked = height > 480;
      const roadHeight = 150;
      const longest = (compare ? doubled : formula).total;
      const ticks = niceTicks(0, longest * 1.05, width < 480 ? 4 : 8);
      const far = Math.max(ticks[ticks.length - 1], longest * 1.05);
      const left = 16;
      const right = width - 30;
      const px = (m: number) => left + (m / far) * (right - left);

      // --- the road, to scale ---
      const lanes: [Trajectory, number[], typeof formula, string, string][] = [[run, now, formula, INK.body, `${speed} m/s`]];
      if (compare) lanes.push([fast, fastNow, doubled, INK.other, `${2 * speed} m/s`]);
      const laneHeight = compare ? 52 : 80;
      lanes.forEach(([trajectory, state, distances, colour, name], i) => {
        const y = 34 + i * laneHeight;
        ctx.fillStyle = THINKING;
        ctx.fillRect(px(0), y + 8, px(distances.thinking) - px(0), 8);
        ctx.fillStyle = BRAKING;
        ctx.fillRect(px(distances.thinking), y + 8, px(distances.total) - px(distances.thinking), 8);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, y + 8);
        ctx.lineTo(right, y + 8);
        ctx.stroke();
        // Where the formula says the car stops.
        ctx.save();
        ctx.strokeStyle = INK.exact;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px(distances.total), y - 14);
        ctx.lineTo(px(distances.total), y + 20);
        ctx.stroke();
        ctx.restore();
        label(ctx, `${fixed(distances.total, 1)} m`, px(distances.total) + 4, y + 26, INK.exact, px(distances.total) > width - 80 ? 'right' : 'left');
        // The car, with its velocity and (while braking) its acceleration.
        const cx = px(state[0]);
        ctx.fillStyle = colour;
        ctx.fillRect(cx - 22, y - 6, 22, 12);
        const braking = t >= reaction && t < trajectory.duration;
        arrow(ctx, cx, y, (state[1] / (2 * speed)) * Math.min(90, width * 0.16), 0, INK.velocity, 2.5);
        if (braking) arrow(ctx, cx - 11, y - 12, -22, 0, INK.acceleration, 2.5);
        label(ctx, name, right, y - 18, colour, 'right');
      });
      label(ctx, 'hazard seen here', left, 10, INK.dim);
      const axisY = 34 + lanes.length * laneHeight - (compare ? 4 : 30);
      for (const m of ticks) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px(m), axisY - 4);
        ctx.lineTo(px(m), axisY);
        ctx.stroke();
        label(ctx, `${m}`, px(m), axisY + 9, INK.dim, 'center');
      }
      label(ctx, 'm', right + 14, axisY + 9, INK.dim, 'center');

      // --- velocity against time: the distance is the area under it ---
      const plotsTop = roadHeight;
      const plotsHeight = height - roadHeight;
      const vBox: Box = stacked
        ? { x: 0, y: plotsTop, w: width, h: plotsHeight / 2 }
        : { x: 0, y: plotsTop, w: width / 2, h: plotsHeight };
      const dBox: Box = stacked
        ? { x: 0, y: plotsTop + plotsHeight / 2, w: width, h: plotsHeight / 2 }
        : { x: width / 2, y: plotsTop, w: width / 2, h: plotsHeight };
      const vTop = (compare ? 2 : 1) * speed * 1.12;
      const vPlot = timeAxes(ctx, width, height, vBox, [0, duration * 1.04], [0, vTop], 'velocity (m/s): area = distance', INK.velocity, 'time since the hazard appeared (s)');
      const shade = (trajectory: Trajectory) => {
        const upTo = Math.min(t, trajectory.duration);
        const speedThen = stateAt(trajectory, upTo)[1];
        const start = trajectory.states[0][1];
        ctx.save();
        ctx.fillStyle = THINKING;
        ctx.beginPath();
        ctx.rect(vPlot.x(0), vPlot.y(start), vPlot.x(Math.min(upTo, reaction)) - vPlot.x(0), vPlot.y(0) - vPlot.y(start));
        ctx.fill();
        if (upTo > reaction) {
          ctx.fillStyle = BRAKING;
          ctx.beginPath();
          ctx.moveTo(vPlot.x(reaction), vPlot.y(0));
          ctx.lineTo(vPlot.x(reaction), vPlot.y(start));
          ctx.lineTo(vPlot.x(upTo), vPlot.y(speedThen));
          ctx.lineTo(vPlot.x(upTo), vPlot.y(0));
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      if (compare) {
        shade(fast);
        drawCurve(ctx, vPlot, velocityCurve(fast), INK.other, 2);
      }
      shade(run);
      drawCurve(ctx, vPlot, velocityCurve(run), INK.body, 2.5);
      cursorLine(ctx, vPlot, t);
      disc(ctx, vPlot.x(Math.min(t, run.duration)), vPlot.y(now[1]), 4, INK.body);
      if (compare) disc(ctx, vPlot.x(t), vPlot.y(fastNow[1]), 4, INK.other);

      // --- distance against speed: a straight line plus a parabola ---
      const sMax = 80;
      const dMax = stoppingDistance(sMax, reaction, deceleration).total;
      const dPlot = timeAxes(ctx, width, height, dBox, [0, sMax], [0, dMax], 'stopping distance (m)', INK.text, 'speed (m/s)');
      const speeds = Array.from({ length: 81 }, (_, i) => (i * sMax) / 80);
      drawCurve(
        ctx,
        dPlot,
        speeds.map((s) => [s, stoppingDistance(s, reaction, deceleration).thinking]),
        INK.velocity,
        1.75,
      );
      drawCurve(
        ctx,
        dPlot,
        speeds.map((s) => [s, stoppingDistance(s, reaction, deceleration).braking]),
        INK.acceleration,
        1.75,
      );
      drawCurve(
        ctx,
        dPlot,
        speeds.map((s) => [s, stoppingDistance(s, reaction, deceleration).total]),
        INK.exact,
        2,
        [5, 4],
      );
      label(ctx, 'thinking', dPlot.x(sMax) - 4, dPlot.y(sMax * reaction) - 9, INK.velocity, 'right');
      label(ctx, 'braking', dPlot.x(sMax * 0.8), dPlot.y((sMax * 0.8) ** 2 / (2 * deceleration)) + 12, INK.acceleration, 'left');
      label(ctx, 'total', dPlot.x(sMax * 0.72) - 8, dPlot.y(stoppingDistance(sMax * 0.72, reaction, deceleration).total) - 6, INK.exact, 'right');
      // The simulated stops sit on the formula's curve.
      disc(ctx, dPlot.x(speed), dPlot.y(run.final[0]), 4.5, INK.body);
      if (compare) disc(ctx, dPlot.x(2 * speed), dPlot.y(fast.final[0]), 4.5, INK.other);
    },
    [run, fast, t, compare, speed, reaction, deceleration],
  );

  const change = (set: (value: number) => void) => (value: number) => {
    set(value);
    playback.restart();
  };

  const rows = [
    {
      key: 'thinking',
      what: 'thinking distance',
      formula: <>v × reaction time</>,
      predicted: withUnit(formula.thinking, 4, 'm'),
      measured: withUnit(thinkingMeasured, 4, 'm'),
    },
    {
      key: 'braking',
      what: 'braking distance',
      formula: (
        <>
          v<sup>2</sup> / 2a
        </>
      ),
      predicted: withUnit(formula.braking, 4, 'm'),
      measured: withUnit(run.final[0] - thinkingMeasured, 4, 'm'),
    },
    {
      key: 'total',
      what: 'stopping distance',
      formula: <>the two added</>,
      predicted: withUnit(formula.total, 4, 'm'),
      measured: withUnit(run.final[0], 4, 'm'),
    },
    {
      key: 'time',
      what: 'time to stop',
      formula: <>reaction time + v / a</>,
      predicted: withUnit(formula.time, 4, 's'),
      measured: withUnit(run.duration, 4, 's'),
    },
  ];

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[580px] w-full sm:h-[420px]"
          role="img"
          aria-label={`A car at ${speed} metres per second stopping in ${fixed(formula.total, 1)} metres${compare ? `, and one at ${2 * speed} metres per second stopping in ${fixed(doubled.total, 1)} metres` : ''}, with a velocity–time graph and a graph of stopping distance against speed`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <PlaybackButtons playback={playback} startLabel="Brake" />
          <ToggleButton
            pressed={compare}
            onPressedChange={(on) => {
              setCompare(on);
              playback.restart();
            }}
            tone="emerald"
          >
            A second car at twice the speed
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Speed v"
            value={speed}
            displayValue={`${speed} m/s (${fixed(speed * 3.6, 0)} km/h)`}
            min={5}
            max={40}
            step={1}
            onValueChange={change(setSpeed)}
          />
          <LabeledSlider
            label="Reaction time"
            value={reaction}
            displayValue={withUnit(reaction, 1, 's')}
            min={0.2}
            max={2.5}
            step={0.1}
            onValueChange={change(setReaction)}
            tone="blue"
          />
          <LabeledSlider
            label="Braking deceleration a"
            value={deceleration}
            displayValue={withUnit(deceleration, 1, 'm/s²')}
            min={2}
            max={10}
            step={0.5}
            onValueChange={change(setDeceleration)}
            tone="violet"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withUnit(formula.thinking, 1, 'm')} label="thinking distance: still at full speed" tone="blue" />
          <DemoStat value={withUnit(formula.braking, 1, 'm')} label="braking distance" tone="violet" />
          <DemoStat value={`× ${fixed(doubled.thinking / formula.thinking, 2)}`} label="thinking distance at twice the speed" tone="blue" />
          <DemoStat value={`× ${fixed(doubled.braking / formula.braking, 2)}`} label="braking distance at twice the speed" tone="violet" />
        </div>

        <ComparisonTable rows={rows} caption={`Stopping distances for the car at ${speed} metres per second: formulas beside the simulation`} />

        <DemoCallout>
          At {speed} m/s the car needs {fixed(formula.total, 1)} m to stop; at {2 * speed} m/s it needs{' '}
          {fixed(doubled.total, 1)} m. Doubling the speed doubles the thinking distance and quadruples the braking
          distance. On the velocity graph the reason is visible: the braking triangle becomes twice as tall and twice
          as wide. This is v<sup>2</sup> = v<sub>0</sub>
          <sup>2</sup> + 2aΔx with the final speed set to zero.
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>the car</Key>
          <Key colour={INK.other}>a car at twice the speed</Key>
          <Key colour={INK.velocity}>velocity; thinking distance</Key>
          <Key colour={INK.acceleration}>acceleration; braking distance</Key>
          <Key colour={INK.exact} dashed>
            the formula
          </Key>
        </Legend>
        <DemoNote>
          Idealised: the driver does nothing at all for the reaction time and then brakes with a constant
          deceleration, which real brakes and tyres only approximate. Good tyres on a dry road give very roughly 7 to
          8 m/s²; a wet road gives much less. Stepped with fourth-order Runge–Kutta at 0.001 s, with the step split at
          the instant the brakes go on.
        </DemoNote>
      </DemoControls>
    </>
  );
}
