'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  type VerticalCircle as State,
  minTopSpeed,
  startVerticalCircle,
  stepVerticalCircle,
  topSpeedFromBottom,
  verticalCircleSpeed,
  verticalCircleTension,
  verticalCircleTensionNow,
} from '@/lib/mechanics/rotation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, capLength, namedArrow, ring, useSimulation } from './shared';

/**
 * A ball on a string whirled in a vertical circle. Gravity now helps the
 * string at the top and fights it at the bottom, so the speed and the tension
 * both change round the loop. Stepped with velocity Verlet at 1/480 s
 * (`stepVerticalCircle`); if the string goes slack the ball falls freely
 * until it pulls tight again.
 */

const H = 1 / 480;
const TWO_PI = 2 * Math.PI;

export function VerticalCircle() {
  const [bottomSpeed, setBottomSpeed] = useState(7);
  const [radius, setRadius] = useState(0.8);
  const [mass, setMass] = useState(0.5);
  const [showForces, setShowForces] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);

  const sim = useRef<State>(startVerticalCircle(0.8, 7));
  const trace = useRef<[number, number][]>([]);
  // Extremes of the tension per kilogram over the lap in progress and the last complete one.
  const lap = useRef({ index: 0, least: Infinity, greatest: 0, lastLeast: NaN, lastGreatest: NaN, slack: false });

  const restart = (speed = bottomSpeed, r = radius) => {
    sim.current = startVerticalCircle(r, speed);
    trace.current = [];
    lap.current = { index: 0, least: Infinity, greatest: 0, lastLeast: NaN, lastGreatest: NaN, slack: false };
  };

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const s = sim.current;
      stepVerticalCircle(s, radius, h);
      const tension = verticalCircleTensionNow(s, radius);
      const l = lap.current;
      if (!s.taut) l.slack = true;
      const index = Math.floor((s.angle + Math.PI / 2) / TWO_PI);
      if (index !== l.index) {
        // A lap is counted from one horizontal position to the next, so each holds one top and one bottom.
        l.lastLeast = l.least;
        l.lastGreatest = l.greatest;
        l.least = Infinity;
        l.greatest = 0;
        l.index = index;
      }
      l.least = Math.min(l.least, tension);
      l.greatest = Math.max(l.greatest, tension);
      const wrapped = ((s.angle % TWO_PI) + TWO_PI) % TWO_PI;
      trace.current.push([wrapped / (Math.PI / 180), tension * mass]);
      if (trace.current.length > 1400) trace.current.shift();
    },
    running,
    slow ? 0.25 : 1,
    H,
  );

  const s = sim.current;
  const speed = verticalCircleSpeed(s);
  const tension = mass * verticalCircleTensionNow(s, radius);
  const topSpeed = topSpeedFromBottom(bottomSpeed, radius);
  const reachesTop = topSpeed >= minTopSpeed(radius);
  const predictedBottom = verticalCircleTension(mass, bottomSpeed, radius, 0);
  const predictedTop = verticalCircleTension(mass, topSpeed, radius, Math.PI);
  const energy = mass * (0.5 * speed * speed + G_EARTH * (s.y + radius));
  const energyStart = 0.5 * mass * bottomSpeed * bottomSpeed;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const ppm = Math.min(width, height) / 3.3;
      ring(ctx, cx, cy, radius * ppm, INK.grid, 1.5);
      disc(ctx, cx, cy, 4, INK.muted);
      const bx = cx + s.x * ppm;
      const by = cy - s.y * ppm;
      ctx.save();
      ctx.strokeStyle = s.taut ? INK.text : INK.muted;
      ctx.lineWidth = 1.2;
      ctx.setLineDash(s.taut ? [] : [3, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.restore();
      disc(ctx, bx, by, 6 + mass * 4, INK.body);
      const [vx, vy] = capLength(s.vx * 11, -s.vy * 11, 105);
      namedArrow(ctx, bx, by, vx, vy, INK.velocity, 'v', 2.5);
      if (showForces) {
        const scale = 30 / (mass * G_EARTH);
        const w = mass * G_EARTH * scale;
        namedArrow(ctx, bx, by, 0, w, INK.force, '', 2);
        label(ctx, 'weight', bx - 9, by + w - 6, INK.force, 'right');
        const distance = Math.hypot(s.x, s.y);
        const t = Math.min(radius * ppm - 10, tension * scale);
        const tx = (-s.x / distance) * t;
        const ty = (s.y / distance) * t;
        if (s.taut) namedArrow(ctx, bx + 5, by, tx, ty, INK.force, 'tension', 2);
        // The net force, and so the acceleration, is their sum.
        const [nx, ny] = capLength(tx, ty + w, radius * ppm - 6);
        namedArrow(ctx, bx - 5, by, nx, ny, INK.acceleration, 'a', 3);
      }
      label(ctx, s.taut ? 'seen from the side' : 'string slack: the ball is in free fall', 10, 14, s.taut ? INK.dim : INK.heat);
    },
    [tick, radius, mass, showForces],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1, predictedBottom * 1.15);
      const plot = makePlot(width, height, [0, 360], [0, top], { left: 50, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, 90, 180, 270, 360], niceTicks(0, top, 4), {
        xLabel: 'angle from the bottom (degrees)',
        yLabel: 'tension (N)',
      });
      // Prediction from energy conservation: T = m(v_b²/r − 2g + 3g cos θ), where it is positive.
      const predicted: [number, number][] = [];
      for (let deg = 0; deg <= 360; deg += 2) {
        const angle = (deg * Math.PI) / 180;
        const v2 = bottomSpeed * bottomSpeed - 2 * G_EARTH * radius * (1 - Math.cos(angle));
        predicted.push([deg, v2 > 0 ? Math.max(0, verticalCircleTension(mass, Math.sqrt(v2), radius, angle)) : 0]);
      }
      drawCurve(ctx, plot, predicted, INK.exact, 1.5, [6, 4]);
      // Measured points, drawn as dots so a wrap from 360° to 0° leaves no line.
      ctx.fillStyle = INK.force;
      for (const [x, y] of trace.current) ctx.fillRect(plot.x(x) - 1, plot.y(y) - 1, 2, 2);
      const wrapped = (((s.angle % TWO_PI) + TWO_PI) % TWO_PI) / (Math.PI / 180);
      disc(ctx, plot.x(wrapped), plot.y(tension), 4, INK.body);
      label(ctx, 'top', plot.x(180), plot.top - 10, INK.dim, 'center');
      label(ctx, 'bottom', plot.x(0) + 2, plot.top - 10, INK.dim);
    },
    [tick, radius, mass, bottomSpeed],
  );

  const l = lap.current;
  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`A ball on a string of length ${radius} metres whirled in a vertical circle. Its speed is ${fixed(speed, 2)} metres per second and the tension is ${fixed(tension, 2)} newtons`}
        />
        <canvas
          ref={plotRef}
          className="h-[300px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Tension in the string against the ball’s angle round the loop: greatest at the bottom, least at the top, following the predicted curve"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => advance(1 / 60)}
          onReset={() => {
            restart();
            redraw();
          }}
          resetLabel="Launch again"
          slow={slow}
          onSlow={setSlow}
        >
          <ToggleButton pressed={showForces} onPressedChange={setShowForces} tone="rose">
            Forces
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Speed at the bottom"
            value={bottomSpeed}
            displayValue={`${fixed(bottomSpeed, 1)} m/s`}
            min={3}
            max={10}
            step={0.1}
            onValueChange={(v) => {
              setBottomSpeed(v);
              restart(v, radius);
            }}
          />
          <LabeledSlider
            label="Length of string"
            value={radius}
            displayValue={`${fixed(radius, 2)} m`}
            min={0.4}
            max={1.2}
            step={0.05}
            onValueChange={(v) => {
              setRadius(v);
              restart(bottomSpeed, v);
            }}
          />
          <LabeledSlider
            label="Mass of the ball"
            value={mass}
            displayValue={`${fixed(mass, 2)} kg`}
            min={0.1}
            max={1}
            step={0.05}
            onValueChange={(v) => {
              setMass(v);
              trace.current = [];
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(speed, 3)} m/s`} label="speed now" />
          <DemoStat value={`${fixed(tension, 3)} N`} label={`tension now (weight is ${fixed(mass * G_EARTH, 2)} N)`} tone="rose" alarming={!s.taut} />
          <DemoStat value={`${fixed(mass * l.lastGreatest, 2)} N`} label={`greatest on the last lap; predicted m(v²/r + g) = ${fixed(predictedBottom, 2)} N`} tone="rose" />
          <DemoStat
            value={`${fixed(mass * l.lastLeast, 2)} N`}
            label={reachesTop ? `least on the last lap; predicted m(v²/r − g) = ${fixed(predictedTop, 2)} N` : 'least on the last lap'}
            tone="rose"
          />
          <DemoStat value={`${fixed(minTopSpeed(radius), 3)} m/s`} label="slowest speed at the top with the string taut, √(gr)" tone="teal" />
          <DemoStat value={`${fixed(Math.sqrt(5) * minTopSpeed(radius), 3)} m/s`} label="speed at the bottom that just manages it, √(5gr)" tone="teal" />
          <DemoStat value={`${fixed(topSpeed, 3)} m/s`} label="predicted speed at the top, from energy" tone="teal" />
          <DemoStat value={`${fixed(energy, 3)} J`} label={`kinetic + potential energy (started with ${fixed(energyStart, 3)} J)`} tone="emerald" />
        </div>
        <DemoCallout tone={reachesTop ? undefined : 'rose'}>
          {reachesTop ? (
            <>
              At the bottom the string must hold the ball up <em>and</em> turn it, so the tension is the weight plus mv²/r. At
              the top the weight already points at the centre and does part of the turning, so the string needs only mv²/r
              minus the weight. The difference between the two is always six times the weight ({fixed(6 * mass * G_EARTH, 2)} N
              here), whatever the speed.
            </>
          ) : bottomSpeed * bottomSpeed <= 2 * G_EARTH * radius ? (
            <>
              Starting at {fixed(bottomSpeed, 1)} m/s the ball does not even get above the level of the hand: it swings back
              and forth as a pendulum and the string stays taut. It takes {fixed(Math.sqrt(5) * minTopSpeed(radius), 2)} m/s at
              the bottom to get round the loop.
            </>
          ) : (
            <>
              Not fast enough. Starting at {fixed(bottomSpeed, 1)} m/s the ball would need a string that <em>pushes</em> before
              it reaches the top, and a string cannot push. The tension falls to zero, the string goes slack and the ball
              falls as a projectile, inside the circle, until the string jerks tight again (which costs some energy). It takes{' '}
              {fixed(Math.sqrt(5) * minTopSpeed(radius), 2)} m/s at the bottom to get round.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>ball</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>forces on the ball: tension and weight</Key>
          <Key colour={INK.acceleration}>acceleration (along the net force)</Key>
          <Key colour={INK.exact} dashed>
            predicted tension
          </Key>
        </Legend>
        <DemoNote>
          Idealised: a point mass on a massless string that cannot stretch, and no air resistance. The motion is stepped with the
          velocity Verlet method every 1/480 s, so the energy readout wobbles in its last digits but does not drift while the
          string stays taut.
        </DemoNote>
      </DemoControls>
    </>
  );
}
