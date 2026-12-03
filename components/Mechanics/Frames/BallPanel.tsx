'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type TrainSetup, type TrainWorld, seenFrom, startTrain, steadyFrame, stepTrain } from '@/lib/mechanics/frames';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Vec2, scale2, sub2, vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, namedArrow, useSimulation } from '../Rotation/shared';
import { ObserverTable, type View, drawStrap, drawTrain, figure, heightScale, polyline } from './shared';

/**
 * One ball, three observers: on the platform, in the carriage, and moving at
 * any speed the reader likes. The motion is stepped once, in the platform's
 * frame, with gravity alone (constant acceleration, stepped exactly); the
 * other two views are that motion with the observer's position and velocity
 * subtracted, and the accelerations are read off each view separately.
 */

type Experiment = 'throw' | 'drop' | 'roll';
const EXPERIMENTS: { value: Experiment; label: string }[] = [
  { value: 'throw', label: 'Throw it up' },
  { value: 'drop', label: 'Drop it' },
  { value: 'roll', label: 'Slide it along the floor' },
];

const H = 1 / 480;
const MASS = 0.5;
const HAND = 1.2;
const DROP = 2.2;
const BACK = -4.5;
const FRONT = 4.5;
const STRAP_AT = 2.4;
const STRAP = 0.6;
const ROLL_TIME = 1.3;

const setupFor = (experiment: Experiment, speed: number): TrainSetup => ({
  speed,
  brake: 0,
  back: BACK,
  front: FRONT,
  // Only the thrown ball is caught again.
  hand: experiment === 'throw' ? HAND : -1,
  strapLength: STRAP,
  strapDamping: 5,
});

const launch = (experiment: Experiment, thrown: Vec2): { p: Vec2; v: Vec2 } =>
  experiment === 'throw' ? { p: vec2(0, HAND), v: thrown } : experiment === 'drop' ? { p: vec2(0, DROP), v: vec2() } : { p: vec2(-1.3, 0), v: vec2(2, 0) };

/** How long the event lasts, for framing the picture. */
function duration(experiment: Experiment, thrown: Vec2): number {
  if (experiment === 'roll') return ROLL_TIME;
  if (experiment === 'drop') return Math.sqrt((2 * DROP) / G_EARTH);
  const back = (2 * thrown.y) / G_EARTH;
  if (thrown.y > 0 && Math.abs(thrown.x * back) < 0.12) return back;
  return (thrown.y + Math.sqrt(thrown.y * thrown.y + 2 * G_EARTH * HAND)) / G_EARTH;
}

interface Run {
  w: TrainWorld;
  trail: { t: number; p: Vec2 }[];
  /** Change in velocity over the last step, m/s, as the platform sees it and the three times involved. */
  before: Vec2;
  after: Vec2;
  hold: number;
}

export function BallPanel() {
  const [experiment, setExperiment] = useState<Experiment>('throw');
  const [speed, setSpeed] = useState(8);
  const [observer, setObserver] = useState(4);
  const [thrown, setThrown] = useState<Vec2>(vec2(0, 4.5));
  const [arrows, setArrows] = useState({ velocity: true, acceleration: true });
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(true);
  const aim = useRef<Vec2 | null>(null);

  const begin = (which = experiment, v = speed, toss = thrown): Run => {
    const { p, v: rel } = launch(which, toss);
    const w = startTrain(setupFor(which, v), p, rel, 1.2);
    return { w, trail: [{ t: 0, p: w.ball.p }], before: w.ball.v, after: w.ball.v, hold: 0 };
  };
  const run = useRef<Run | null>(null);
  if (run.current === null) run.current = begin();

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = run.current!;
      if (aim.current) return;
      const over = experiment === 'roll' ? r.w.t >= ROLL_TIME : r.w.ball.state !== 'air';
      if (over) {
        r.hold += h;
        if (r.hold > (slow ? 0.3 : 0.9)) run.current = begin();
        return;
      }
      const before = r.w.ball.v;
      stepTrain(setupFor(experiment, speed), r.w, h);
      if (r.w.ball.state === 'air' || experiment === 'roll') {
        r.before = before;
        r.after = r.w.ball.v;
      }
      if (r.trail.length < 2 || r.w.t - r.trail[r.trail.length - 1].t > 0.008 || r.w.ball.state !== 'air') r.trail.push({ t: r.w.t, p: r.w.ball.p });
    },
    running,
    slow ? 0.25 : 1,
    H,
  );

  const restart = (which = experiment, v = speed, toss = thrown) => {
    run.current = begin(which, v, toss);
    redraw();
  };

  const { w, trail, before, after } = run.current;
  const T = duration(experiment, thrown);
  const start = launch(experiment, thrown);
  const gravity = experiment === 'roll' ? 0 : G_EARTH;

  /** The ball just now for an observer moving at u, and its acceleration from the last two velocities in that frame. */
  const ballFor = (u: number) => {
    const frame = steadyFrame(vec2(u, 0), w.t);
    const now = seenFrom({ p: w.ball.p, v: after, a: vec2() }, frame);
    const then = seenFrom({ p: w.ball.p, v: before, a: vec2() }, frame);
    return { p: now.p, v: now.v, a: w.t > 0 ? scale2(sub2(now.v, then.v), 1 / H) : vec2(0, -gravity) };
  };

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, u: number, title: string, hint = '') => {
    const reach = Math.max(Math.abs(speed + start.v.x), Math.abs(speed - u + start.v.x), Math.abs(speed - observer + start.v.x), Math.abs(start.v.x)) * T;
    const scale = Math.min(heightScale(height), width / (reach + 3));
    const view: View = {
      scale,
      left: start.p.x + ((speed - u + start.v.x) * T) / 2 - width / scale / 2,
      origin: u * w.t,
    };
    const px = drawTrain(ctx, width, height, view, w.train, BACK, FRONT, title);
    drawStrap(ctx, px, w, STRAP_AT, STRAP);
    const feet = px(w.train.x - 0.45 + (experiment === 'roll' ? start.p.x : 0), 0);
    figure(ctx, feet[0], feet[1], 1.65 * scale, INK.muted);
    // The exact path in this frame, and the path so far.
    const here = (x: number, y: number) => px(x + view.origin, y);
    const exact: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (T * i) / 40;
      exact.push(here(start.p.x + (speed - u + start.v.x) * t, start.p.y + start.v.y * t - 0.5 * gravity * t * t));
    }
    polyline(ctx, exact, INK.exact, 1.5, [5, 5]);
    polyline(
      ctx,
      trail.map(({ t, p }) => here(p.x - u * t, p.y)),
      INK.body,
      2.5,
    );
    const [bx, by] = px(w.ball.p.x, w.ball.p.y + 0.06);
    const seen = ballFor(u);
    if (aim.current && u === speed) {
      const [ax, ay] = px(w.train.x, HAND);
      disc(ctx, ax, ay, 7, INK.body);
      arrow(ctx, ax, ay, aim.current.x * 12, -aim.current.y * 12, INK.velocity, 3);
      return;
    }
    if (arrows.acceleration) namedArrow(ctx, bx, by, seen.a.x * 4, -seen.a.y * 4, INK.acceleration, 'a', 2.5);
    if (arrows.velocity) namedArrow(ctx, bx, by, seen.v.x * 7, -seen.v.y * 7, INK.velocity, 'v', 2.5);
    disc(ctx, bx, by, 7, INK.body);
    if (hint) label(ctx, hint, width - 10, 12, INK.dim, 'right');
  };

  const deps = [tick, speed, observer, thrown, arrows, experiment];
  const platformRef = useCanvas((ctx, width, height) => draw(ctx, width, height, 0, 'From the platform'), deps);
  const trainRef = useCanvas((ctx, width, height) => draw(ctx, width, height, speed, 'From the carriage', 'drag to throw'), deps);
  const observerRef = useCanvas(
    (ctx, width, height) => draw(ctx, width, height, observer, `From a car moving at ${fixed(observer, 1)} m/s`),
    deps,
  );

  const grab = useRef<[number, number]>([0, 0]);
  const platform = ballFor(0);
  const carriage = ballFor(speed);
  const yours = ballFor(observer);
  const columns = [platform, carriage, yours];

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={platformRef}
          className="h-[165px] w-full"
          role="img"
          aria-label={`Platform view: the train passes at ${fixed(speed, 1)} metres per second and the ball follows a ${experiment === 'roll' ? 'straight line' : 'parabola'}`}
        />
        <canvas
          ref={trainRef}
          className="h-[165px] w-full cursor-grab touch-none border-t border-white/10"
          role="img"
          aria-label="Carriage view: the carriage is still and the platform slides past. Drag from the ball to throw it in any direction"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = pointerPos(e);
            aim.current = vec2();
            setExperiment('throw');
            run.current = begin('throw');
            redraw();
          }}
          onPointerMove={(e) => {
            if (!aim.current) return;
            const [x, y] = pointerPos(e);
            aim.current = vec2(clamp((x - grab.current[0]) / 12, -3.5, 3.5), clamp((grab.current[1] - y) / 12, -3, 5.2));
            redraw();
          }}
          onPointerUp={() => {
            if (!aim.current) return;
            // Keep to the resolution of a hand: a tenth of a metre per second.
            const toss = vec2(Math.round(aim.current.x * 10) / 10, Math.round(aim.current.y * 10) / 10);
            aim.current = null;
            const next = toss.x === 0 && toss.y === 0 ? thrown : toss;
            setThrown(next);
            restart('throw', speed, next);
            setRunning(true);
          }}
          onPointerCancel={() => {
            aim.current = null;
          }}
        />
        <canvas
          ref={observerRef}
          className="h-[165px] w-full border-t border-white/10"
          role="img"
          aria-label={`The same ball seen by an observer moving along the track at ${fixed(observer, 1)} metres per second`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={EXPERIMENTS}
          value={experiment}
          onValueChange={(v) => {
            const toss = vec2(0, 4.5);
            setExperiment(v);
            setThrown(toss);
            restart(v, speed, toss);
            setRunning(true);
          }}
          aria-label="What to do with the ball in the carriage"
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.08 : 0.02)}
          onReset={() => {
            restart();
            setRunning(true);
          }}
          resetLabel="Again"
          slow={slow}
          onSlow={setSlow}
        >
          <ToggleButton pressed={arrows.velocity} onPressedChange={(velocity) => setArrows({ ...arrows, velocity })} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={arrows.acceleration} onPressedChange={(acceleration) => setArrows({ ...arrows, acceleration })} tone="purple">
            Acceleration
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Speed of the train"
            value={speed}
            displayValue={`${fixed(speed, 1)} m/s (${fixed(speed * 3.6, 0)} km/h)`}
            min={0}
            max={12}
            step={0.5}
            onValueChange={(v) => {
              setSpeed(v);
              restart(experiment, v);
            }}
          />
          <LabeledSlider
            label="Speed of the third observer, in a car beside the track"
            value={observer}
            displayValue={`${fixed(observer, 1)} m/s`}
            min={-6}
            max={18}
            step={0.5}
            onValueChange={setObserver}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Put the car</span>
          <ActionButton onClick={() => setObserver(0)}>at rest</ActionButton>
          <ActionButton onClick={() => setObserver(speed)}>level with the train</ActionButton>
          <ActionButton onClick={() => setObserver(Math.min(18, speed + 4))}>overtaking</ActionButton>
          <ActionButton onClick={() => setObserver(-4)}>going the other way</ActionButton>
        </div>
        <ObserverTable
          head={['platform', 'carriage', 'car']}
          rows={[
            { name: 'ball’s forward velocity (m/s)', cells: columns.map((c) => fixed(c.v.x, 3)) },
            { name: 'upward velocity (m/s)', cells: columns.map((c) => fixed(c.v.y, 3)) },
            { name: 'platform’s reading minus this', cells: columns.map((c) => fixed(platform.v.x - c.v.x, 3)), className: 'text-teal-500' },
            { name: 'observer’s own speed (m/s)', cells: [0, speed, observer].map((u) => fixed(u, 3)), className: 'text-teal-500' },
            { name: 'acceleration in this view (m/s²)', cells: columns.map((c) => fixed(Math.hypot(c.a.x, c.a.y), 3)) },
            { name: `net force, ${MASS} kg ball (N)`, cells: columns.map((c) => fixed(MASS * Math.hypot(c.a.x, c.a.y), 3)) },
          ]}
        />
        <DemoCallout>
          {experiment === 'throw'
            ? 'One ball, three paths. Which is the real one? All of them: each is correct for the observer who draws it. '
            : experiment === 'drop'
              ? 'In the carriage the ball drops straight down. From the platform it was already moving forward when it was let go, and nothing stopped it. '
              : 'No force acts along the floor, so every observer sees a steady velocity, though not the same one. '}
          Velocities differ by exactly the observer’s speed. The acceleration is the same for everyone, so F = ma works for everyone, and
          nothing done inside the carriage can reveal how fast it is going. Pull the car’s slider and watch the path bend while the violet arrow
          never changes.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>path of the ball</Key>
          <Key colour={INK.exact} dashed>
            exact path in that frame
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.other}>hanging strap</Key>
        </Legend>
        <DemoNote>
          Metres, seconds, newtons. Idealised: no air resistance (the air in the carriage travels with it in any case), a frictionless floor, and
          a hand that catches the ball where it was thrown. The lamp posts are 4 m apart on the platform and are drawn from each observer’s
          point of view.
        </DemoNote>
      </DemoControls>
    </>
  );
}
