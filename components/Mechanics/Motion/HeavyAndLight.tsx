'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  AIR_DENSITY,
  SPHERE_DRAG_COEFFICIENT,
  dragConstant,
  fallTime,
  simulateFall,
  stateAt,
  terminalSpeed,
  type Trajectory,
} from '@/lib/mechanics/kinematics';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { INK, arrow, disc, drawCurve, label, useCanvas } from '../shared/canvas';
import { Key, Legend, PlaybackButtons, clamp, cursorLine, timeAxes, usePlayback, withUnit } from './shared';

/**
 * Two balls of different mass and size dropped side by side. With no air they
 * land together whatever their masses; with air (quadratic drag) the one
 * with less mass for its size lags, and each has a terminal speed √(mg/k).
 */

interface Ball {
  /** kg */
  mass: number;
  /** m */
  diameter: number;
}

const PRESETS: { id: string; label: string; a: Ball; b: Ball }[] = [
  {
    id: 'steel-tabletennis',
    label: 'Steel ball and table-tennis ball',
    a: { mass: 0.263, diameter: 0.04 },
    b: { mass: 0.0027, diameter: 0.04 },
  },
  {
    id: 'steel-balloon',
    label: 'Steel ball and party balloon',
    a: { mass: 0.263, diameter: 0.04 },
    b: { mass: 0.003, diameter: 0.25 },
  },
  {
    id: 'bowling-football',
    label: 'Bowling ball and football',
    a: { mass: 7, diameter: 0.22 },
    b: { mass: 0.43, diameter: 0.22 },
  },
];

const massText = (mass: number) => (mass < 1 ? `${sig(mass * 1000, 3)} g` : `${sig(mass, 3)} kg`);

function speedCurve(fall: Trajectory): [number, number][] {
  const stride = Math.max(1, Math.round(fall.states.length / 300));
  const out: [number, number][] = [];
  for (let i = 0; i < fall.states.length; i += stride) out.push([i * fall.dt, -fall.states[i][1]]);
  out.push([fall.duration, -fall.final[1]]);
  return out;
}

export function HeavyAndLight() {
  const [a, setA] = useState<Ball>(PRESETS[0].a);
  const [b, setB] = useState<Ball>(PRESETS[0].b);
  const [preset, setPreset] = useState<string>(PRESETS[0].id);
  const [air, setAir] = useState(false);
  const [height, setHeight] = useState(10);

  const g = G_EARTH;
  const kA = dragConstant(a.diameter);
  const kB = dragConstant(b.diameter);
  const fallA = useMemo(() => simulateFall({ height, g, dragPerMass: air ? kA / a.mass : 0 }), [height, g, air, kA, a.mass]);
  const fallB = useMemo(() => simulateFall({ height, g, dragPerMass: air ? kB / b.mass : 0 }), [height, g, air, kB, b.mass]);
  const duration = Math.max(fallA.duration, fallB.duration);
  const playback = usePlayback(duration);
  const { t } = playback;
  const stateA = stateAt(fallA, t);
  const stateB = stateAt(fallB, t);

  const vacuumTime = fallTime(height, g);
  const vacuumSpeed = g * vacuumTime;
  const terminalA = terminalSpeed(a.mass, g, kA);
  const terminalB = terminalSpeed(b.mass, g, kB);
  const gap = fallB.duration - fallA.duration;
  const curveA = useMemo(() => speedCurve(fallA), [fallA]);
  const curveB = useMemo(() => speedCurve(fallB), [fallB]);

  const canvasRef = useCanvas(
    (ctx, width, height_) => {
      const sceneWidth = Math.round(clamp(width * 0.36, 128, 220));
      const base = height_ - 28;
      const topY = 30;
      const scale = (base - topY) / height;
      const py = (h: number) => base - h * scale;
      const mid = sceneWidth / 2 + 8;

      // The ruler between the two balls.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid, py(0));
      ctx.lineTo(mid, py(height));
      ctx.stroke();
      const tick = height <= 6 ? 1 : height <= 12 ? 2 : 5;
      for (let m = 0; m <= height + 1e-9; m += tick) {
        ctx.beginPath();
        ctx.moveTo(mid - 4, py(m));
        ctx.lineTo(mid + 4, py(m));
        ctx.stroke();
        label(ctx, `${m}`, mid, py(m) - 8, INK.dim, 'center');
      }
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.moveTo(6, py(0));
      ctx.lineTo(sceneWidth - 2, py(0));
      ctx.stroke();
      label(ctx, 'height, m', mid, py(0) + 13, INK.dim, 'center');
      label(ctx, air ? 'in air' : 'no air', mid, 12, air ? INK.text : INK.dim, 'center');

      const spread = Math.min(46, sceneWidth / 2 - 22);
      const vScale = 60 / vacuumSpeed;
      const balls: [Ball, number[], Trajectory, string, number][] = [
        [a, stateA, fallA, INK.body, mid - spread],
        [b, stateB, fallB, INK.other, mid + spread],
      ];
      for (const [ball, state, fall, colour, x] of balls) {
        const radius = clamp(3 + ball.diameter * 55, 4, 17);
        const cy = py(state[0]) - radius;
        disc(ctx, x, cy, radius, colour);
        if (t < fall.duration) {
          const outward = x < mid ? -1 : 1;
          arrow(ctx, x, cy + radius + 2, 0, -state[1] * vScale, INK.velocity, 2.5);
          // Acceleration: g downwards, less whatever drag takes away.
          const drag = air ? (dragConstant(ball.diameter) / ball.mass) * state[1] * state[1] : 0;
          arrow(ctx, x + outward * (radius + 7), cy, 0, ((g - drag) / g) * 30, INK.acceleration, 2);
        }
      }

      // Speed against time for both, with the no-air line and the terminal speeds.
      const box = { x: sceneWidth, y: 0, w: width - sceneWidth, h: height_ };
      const vMax = vacuumSpeed * 1.1;
      const plot = timeAxes(ctx, width, height_, box, [0, Math.max(duration, vacuumTime) * 1.02], [0, vMax], 'speed (m/s)', INK.velocity, 'time since release (s)');
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [vacuumTime, vacuumSpeed],
        ],
        INK.exact,
        1.5,
        [5, 4],
      );
      label(ctx, 'no air: v = gt', plot.x(vacuumTime) - 6, plot.y(vacuumSpeed) + 12, INK.exact, 'right');
      if (air) {
        for (const [terminal, colour, name] of [
          [terminalA, INK.body, 'A'],
          [terminalB, INK.other, 'B'],
        ] as const) {
          if (terminal < vMax) {
            drawCurve(
              ctx,
              plot,
              [
                [0, terminal],
                [duration * 1.02, terminal],
              ],
              colour,
              1,
              [2, 4],
            );
            label(ctx, `terminal speed of ${name}`, plot.left + plot.width - 4, plot.y(terminal) - 8, colour, 'right');
          }
        }
      }
      drawCurve(
        ctx,
        plot,
        curveA.filter(([time]) => time <= t),
        INK.body,
        air ? 2.5 : 4,
      );
      drawCurve(
        ctx,
        plot,
        curveB.filter(([time]) => time <= t),
        INK.other,
        2,
      );
      cursorLine(ctx, plot, t);
      disc(ctx, plot.x(Math.min(t, fallA.duration)), plot.y(-stateA[1]), 4, INK.body);
      disc(ctx, plot.x(Math.min(t, fallB.duration)), plot.y(-stateB[1]), 4, INK.other);
    },
    [fallA, fallB, t, air, height, a, b],
  );

  const edit = (which: 'a' | 'b', next: Partial<Ball>) => {
    if (which === 'a') setA((prev) => ({ ...prev, ...next }));
    else setB((prev) => ({ ...prev, ...next }));
    setPreset('custom');
    playback.reset();
  };

  const ballControls = (which: 'a' | 'b', ball: Ball, name: string, tone: 'orange' | 'emerald') => (
    <div className="space-y-3 rounded-lg border p-3" data-accent={tone}>
      <div className="text-xs font-medium text-module">{name}</div>
      <LabeledSlider
        label="Mass"
        aria-label={`${name}: mass`}
        value={Number(Math.log10(ball.mass).toFixed(2))}
        displayValue={massText(ball.mass)}
        min={-3}
        max={1}
        step={0.01}
        onValueChange={(value) => edit(which, { mass: Number((10 ** value).toPrecision(3)) })}
      />
      <LabeledSlider
        label="Diameter"
        aria-label={`${name}: diameter`}
        value={Number((ball.diameter * 100).toFixed(1))}
        displayValue={withUnit(ball.diameter * 100, 1, 'cm')}
        min={1}
        max={30}
        step={0.5}
        onValueChange={(value) => edit(which, { diameter: value / 100 })}
      />
    </div>
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[400px] w-full"
          role="img"
          aria-label={`Two balls, ${massText(a.mass)} and ${massText(b.mass)}, dropped side by side from ${height} metres ${air ? 'in air' : 'with no air'}, and a graph of their speeds against time`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <PlaybackButtons playback={playback} startLabel="Drop" />
          <ToggleButton
            pressed={air}
            onPressedChange={(on) => {
              setAir(on);
              playback.restart();
            }}
          >
            Air
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((option) => (
            <ToggleButton
              key={option.id}
              pressed={preset === option.id}
              onPressedChange={() => {
                setA(option.a);
                setB(option.b);
                setPreset(option.id);
                playback.restart();
              }}
            >
              {option.label}
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {ballControls('a', a, 'Ball A (left)', 'orange')}
          {ballControls('b', b, 'Ball B (right)', 'emerald')}
        </div>
        <LabeledSlider
          label="Drop height"
          value={height}
          displayValue={withUnit(height, 0, 'm')}
          min={2}
          max={20}
          step={1}
          onValueChange={(value) => {
            setHeight(value);
            playback.reset();
          }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withUnit(fallA.duration, 4, 's')} label={`A (${massText(a.mass)}) lands after`} tone="orange" />
          <DemoStat value={withUnit(fallB.duration, 4, 's')} label={`B (${massText(b.mass)}) lands after`} tone="emerald" />
          <DemoStat value={withUnit(vacuumTime, 4, 's')} label="formula with no air: √(2h/g)" tone="teal" />
          <DemoStat value={withUnit(Math.abs(gap), 4, 's')} label="difference between the two landings" />
          <DemoStat value={withUnit(-fallA.final[1], 2, 'm/s')} label="A’s speed at the ground" tone="orange" />
          <DemoStat value={withUnit(-fallB.final[1], 2, 'm/s')} label="B’s speed at the ground" tone="emerald" />
          <DemoStat value={air ? withUnit(terminalA, 1, 'm/s') : '—'} label="A’s terminal speed √(mg/k)" tone="teal" />
          <DemoStat value={air ? withUnit(terminalB, 1, 'm/s') : '—'} label="B’s terminal speed √(mg/k)" tone="teal" />
        </div>

        <DemoCallout>
          {!air ? (
            <>
              With no air, a {massText(a.mass)} ball and a {massText(b.mass)} ball land at the same instant, after{' '}
              {fixed(vacuumTime, 4)} s. Change the masses as much as you like: mass does not appear in v = gt or in
              √(2h/g). Now switch on the air.
            </>
          ) : Math.abs(gap) < 0.0005 ? (
            <>In air these two still land together, because they have the same mass for their size. Change one of them.</>
          ) : (
            <>
              In air, ball {gap > 0 ? 'A' : 'B'} lands {fixed(Math.abs(gap), 3)} s before ball {gap > 0 ? 'B' : 'A'}. The
              air pushes back harder on a bigger, faster ball, and that push matters less to a ball with more mass.
              Each ball stops gaining speed when the drag balances its weight: its terminal speed. It is the air that
              separates them, not gravity. Make the two balls the same size and the heavier one wins; make the
              heavier one much wider and it can lose.
            </>
          )}
        </DemoCallout>
        <DemoCallout tone="teal">
          The experiment has been done where there is no air. In 1971, at the end of the last Apollo 15 moonwalk,
          David Scott held out a geological hammer and a falcon feather and let go of both together. They reached the
          lunar dust at the same moment.
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>ball A</Key>
          <Key colour={INK.other}>ball B</Key>
          <Key colour={INK.velocity}>velocity arrows</Key>
          <Key colour={INK.acceleration}>acceleration arrows</Key>
          <Key colour={INK.exact} dashed>
            the no-air formula
          </Key>
        </Legend>
        <DemoNote>
          On Earth, g = 9.81 m/s². The air’s drag is taken as k v² with k = ½ρC<sub>d</sub>A: air density ρ = {AIR_DENSITY}{' '}
          kg/m³, drag coefficient C<sub>d</sub> = {SPHERE_DRAG_COEFFICIENT} for a smooth sphere (a rough, everyday value) and
          A the ball’s cross-section. Buoyancy and spin are ignored, so the balloon is only a balloon-sized,
          balloon-weight ball. The balls are drawn larger than life, with their size differences reduced. Stepped with
          fourth-order Runge–Kutta at 0.001 s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
