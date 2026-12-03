'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  kineticEnergy,
  makeCrate,
  makeProfile,
  profileForce,
  profileWork,
  stepCrate,
  type CrateState,
  type ForceProfile,
  type ProfileKind,
} from '@/lib/mechanics/energy';
import {
  INK,
  arrow,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, clamp, useStepBudget } from './shared';

/**
 * Push a crate along a floor with a force that varies with position. The
 * reader draws the force–distance graph; the area under it is compared with
 * the change in kinetic energy measured from the simulation (`stepCrate`).
 */

const LENGTH = 10; // metres of floor
const F_MAX = 40; // newtons, top of the graph
const COUNT = 41;
const DT = 1e-3;
const MARGIN = { left: 46, right: 14, top: 16, bottom: 38 };

const PRESETS: { value: ProfileKind; label: string }[] = [
  { value: 'constant', label: 'Steady push' },
  { value: 'ramp', label: 'Ramping up' },
  { value: 'spring', label: 'Like a spring, F = kx' },
  { value: 'fading', label: 'A shove that fades' },
];

export function CratePanel() {
  const [kind, setKind] = useState<ProfileKind | 'drawn'>('constant');
  const [profile, setProfile] = useState<ForceProfile>(() => makeProfile('constant', LENGTH, 30, COUNT));
  const [angle, setAngle] = useState(0);
  const [friction, setFriction] = useState(0);
  const [mass, setMass] = useState(10);
  const [v0, setV0] = useState(0);
  const [running, setRunning] = useState(true);
  const [frame, setFrame] = useState(0);
  const crate = useRef<CrateState>(makeCrate(0));
  const lastIndex = useRef<number | null>(null);
  const budget = useStepBudget(DT);

  const theta = (angle * Math.PI) / 180;
  const params = { mass, profile, angle: theta, friction };
  const cos = Math.cos(theta);
  const rub = (x: number) => friction * Math.max(0, mass * G_EARTH - profileForce(profile, x) * Math.sin(theta));

  const restart = (speed = v0, run = true) => {
    crate.current = makeCrate(speed);
    setRunning(run);
    setFrame((f) => f + 1);
  };

  const advance = (steps: number) => {
    for (let i = 0; i < steps && !crate.current.done; i++) stepCrate(crate.current, params, DT);
    setFrame((f) => f + 1);
  };
  useAnimationLoop((dt) => advance(budget(dt)), running && !crate.current.done);

  const c = crate.current;
  const force = profileForce(profile, c.x);
  const area = profileWork(profile, c.x) * cos;
  const gained = kineticEnergy(mass, c.v) - kineticEnergy(mass, v0);
  const net = area - c.heat;

  // --- The crate on its floor ------------------------------------------------------------

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const floor = height - 30;
      const px = (x: number) => 34 + ((width - 96) * x) / LENGTH;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, floor);
      ctx.lineTo(width - 8, floor);
      ctx.stroke();
      for (let m = 0; m <= LENGTH; m += 2) {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px(m), floor);
        ctx.lineTo(px(m), floor + 5);
        ctx.stroke();
        label(ctx, `${m} m`, px(m), floor + 16, INK.dim, 'center');
      }
      const w = 38;
      const h = 30;
      const cx = px(c.x);
      const cy = floor - h / 2;
      ctx.fillStyle = INK.bodySoft;
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 2;
      ctx.fillRect(cx - w / 2, floor - h, w, h);
      ctx.strokeRect(cx - w / 2, floor - h, w, h);
      label(ctx, `${fixed(mass, 0)} kg`, cx, cy, INK.text, 'center');

      const perNewton = Math.min(2, (width - 96) / 160);
      if (!c.done && force > 0) {
        const fx = force * cos * perNewton;
        const fy = -force * Math.sin(theta) * perNewton;
        // The push, and the part of it along the motion: only that part does work.
        arrow(ctx, cx, cy, fx, fy, INK.forceSoft, 2);
        if (angle > 0) label(ctx, 'push', cx + fx + 6, cy + fy - 6, INK.force);
        arrow(ctx, cx, cy, fx, 0, INK.force, 3);
        label(ctx, angle > 0 ? 'the part along the motion' : 'push', cx + fx + 6, cy + 10, INK.force);
        if (friction > 0 && c.v > 0) arrow(ctx, cx, floor - 3, -rub(c.x) * perNewton, 0, INK.heat, 2);
      }
      const perSpeed = Math.min(8, (width - 96) / 80);
      if (c.v > 0) {
        arrow(ctx, cx, floor - h - 10, c.v * perSpeed, 0, INK.velocity, 2.5);
        label(ctx, `${fixed(c.v, 2)} m/s`, cx, floor - h - 24, INK.velocity, 'center');
      }
    },
    [frame, profile, angle, friction, mass],
  );

  // --- The force–distance graph ----------------------------------------------------------

  const graphRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, LENGTH], [0, F_MAX], MARGIN);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [0, 10, 20, 30, 40], {
        xLabel: 'distance along the floor, m',
        yLabel: 'force, N',
      });
      const nodes: number[] = [];
      for (let i = 0; i < COUNT; i++) {
        const x = (LENGTH * i) / (COUNT - 1);
        if (x < c.x) nodes.push(x);
      }
      nodes.push(c.x);
      const shade = (value: (x: number) => number, colour: string) => {
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        for (const x of nodes) ctx.lineTo(plot.x(x), plot.y(value(x)));
        ctx.lineTo(plot.x(c.x), plot.y(0));
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.fill();
      };
      shade((x) => profileForce(profile, x) * cos, 'rgba(251, 113, 133, 0.38)');
      if (friction > 0 && c.x > 0) shade(rub, 'rgba(239, 68, 68, 0.55)');
      const all = Array.from({ length: COUNT }, (_, i) => (LENGTH * i) / (COUNT - 1));
      if (angle > 0) {
        drawCurve(ctx, plot, all.map((x) => [x, profileForce(profile, x)]), INK.forceSoft, 2);
        label(ctx, 'the whole push F', plot.x(0.2), plot.y(profileForce(profile, 0.2)) - 10, INK.dim);
      }
      drawCurve(ctx, plot, all.map((x) => [x, profileForce(profile, x) * cos]), INK.force, 2.5);
      if (friction > 0) drawCurve(ctx, plot, all.map((x) => [x, rub(x)]), INK.heat, 1.5, [5, 4]);
      // Where the crate is.
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(c.x), plot.top);
      ctx.lineTo(plot.x(c.x), plot.top + plot.height);
      ctx.stroke();
      if (c.x > 1.2) label(ctx, `area ${fixed(area, 1)} J`, plot.x(c.x / 2), plot.y(Math.max(2.5, (force * cos) / 3)), INK.text, 'center');
      if (c.x === 0) label(ctx, 'drag to draw your own force', plot.left + plot.width - 8, plot.top + 12, INK.dim, 'right');
    },
    [frame, profile, angle, friction, mass],
  );

  const sketch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [0, LENGTH], [0, F_MAX], MARGIN);
    const index = clamp(Math.round((plot.xInv(mx) / LENGTH) * (COUNT - 1)), 0, COUNT - 1);
    const value = clamp(Math.round(F_MAX * (1 - (my - plot.top) / plot.height) * 2) / 2, 0, F_MAX);
    const from = lastIndex.current ?? index;
    const samples = [...profile.samples];
    const fromValue = samples[from];
    const lo = Math.min(from, index);
    const hi = Math.max(from, index);
    for (let i = lo; i <= hi; i++) {
      samples[i] = hi === lo ? value : fromValue + ((value - fromValue) * Math.abs(i - from)) / (hi - lo);
    }
    samples[index] = value;
    lastIndex.current = index;
    setProfile({ length: LENGTH, samples });
    setKind('drawn');
    restart(v0, false);
  };

  return (
    <>
      <canvas
        ref={sceneRef}
        className="h-[150px] w-full"
        role="img"
        aria-label={`A ${fixed(mass, 0)} kilogram crate ${fixed(c.x, 1)} metres along a ten metre floor, moving at ${fixed(c.v, 2)} metres per second`}
      />
      <canvas
        ref={graphRef}
        className="h-[240px] w-full cursor-crosshair touch-none border-t"
        role="img"
        aria-label={`Graph of the pushing force against distance, with the area under it shaded up to the crate: ${fixed(area, 1)} joules so far`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          lastIndex.current = null;
          sketch(e);
        }}
        onPointerMove={(e) => {
          if (lastIndex.current !== null) sketch(e);
        }}
        onPointerUp={() => {
          if (lastIndex.current !== null) setRunning(true);
          lastIndex.current = null;
        }}
        onPointerCancel={() => {
          lastIndex.current = null;
        }}
      />

      <DemoControls>
        <OptionGroup
          options={PRESETS}
          value={kind as ProfileKind}
          onValueChange={(next) => {
            setKind(next);
            setProfile(makeProfile(next, LENGTH, 30, COUNT));
            // A force that is zero at the start never gets a crate at rest going: give it a nudge.
            const speed = next === 'spring' && v0 === 0 ? 0.5 : v0;
            setV0(speed);
            restart(speed);
          }}
          aria-label="Shape of the force"
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (c.done ? restart() : setRunning((r) => !r))}>
            {c.done ? 'Push again' : running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              advance(100);
            }}
            disabled={c.done}
          >
            Step 0.1 s
          </ActionButton>
          <ActionButton onClick={() => restart(v0, false)}>Reset</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider
            label="Angle of the push above the floor"
            value={angle}
            displayValue={`${angle}°`}
            min={0}
            max={90}
            step={5}
            onValueChange={(v) => {
              setAngle(v);
              restart();
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Friction coefficient μ"
            value={friction}
            displayValue={friction === 0 ? 'none' : fixed(friction, 2)}
            min={0}
            max={0.4}
            step={0.02}
            onValueChange={(v) => {
              setFriction(v);
              restart();
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Mass of the crate"
            value={mass}
            displayValue={`${mass} kg`}
            min={5}
            max={40}
            step={1}
            onValueChange={(v) => {
              setMass(v);
              restart();
            }}
          />
          <LabeledSlider
            label="Speed it already has"
            value={v0}
            displayValue={`${fixed(v0, 1)} m/s`}
            min={0}
            max={4}
            step={0.5}
            onValueChange={(v) => {
              setV0(v);
              restart(v);
            }}
            tone="blue"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(area, 3)} J`} label="work done by the push: the shaded area" tone="rose" />
          <DemoStat value={`${fixed(c.heat, 3)} J`} label="work against friction, now heat" tone="rose" alarming={c.heat > 0} />
          <DemoStat value={`${fixed(net, 3)} J`} label="net work on the crate" tone="teal" />
          <DemoStat
            value={`${fixed(gained, 3)} J`}
            label="change in kinetic energy, ½mv² now less ½mv² at the start, measured"
            tone="amber"
          />
        </div>

        <DemoCallout tone={c.stuck ? 'rose' : undefined}>
          {(c.stuck && c.x === 0) || (angle === 90 && v0 === 0) ? (
            <>
              The crate has not moved. {angle === 90 ? 'A push straight up has no part along the floor' : 'The push along the floor is no larger than the friction that can oppose it'}, so the
              distance is zero and so is the work, however tiring it is to keep pushing.
            </>
          ) : c.stuck ? (
            <>
              Friction stopped the crate at {fixed(c.x, 2)} m. Everything put in, {fixed(area, 1)} J of work
              {v0 > 0 ? ` and the ${fixed(kineticEnergy(mass, v0), 1)} J it started with` : ''}, has become heat.
            </>
          ) : angle === 90 ? (
            <>
              The push is at right angles to the motion, so it does no work and the speed does not change. A force
              like that can only change the direction of a motion that is free to turn: the string on a whirling
              ball pulls hard and never speeds the ball up.
            </>
          ) : (
            <>
              The net work and the change in kinetic energy agree to {fixed(Math.abs(net - gained) * 1000, 3)}{' '}
              thousandths of a joule: that is the work–energy theorem. {angle > 0 ? `At ${angle}° only F cos θ, ${fixed(cos * 100, 0)}% of the push, lies along the motion. ` : ''}
              {friction > 0 ? 'Friction does negative work on the crate, and that energy is now heat.' : 'The shape of the graph does not matter, only its area.'}
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.force}>the part of the push along the motion, and its work</Key>
          <Key colour={INK.heat} dashed>
            friction force, and the heat it makes
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          Forces in newtons, distances in metres, so areas on the graph are in joules (1 J = 1 N·m). A push tilted
          upwards also lightens the crate on the floor, so the friction is μ(mg − F sin θ). The crate is a point on
          a level floor with one friction coefficient for sticking and sliding; the motion is computed in 1 ms steps
          and both works are added up along the way, not assumed.
        </DemoNote>
      </DemoControls>
    </>
  );
}
