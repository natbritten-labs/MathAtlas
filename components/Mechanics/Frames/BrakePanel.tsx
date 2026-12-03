'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type TrainSetup, type TrainWorld, fictitiousForce, seenFrom, startTrain, stepTrain, strapAngle } from '@/lib/mechanics/frames';
import { vec2 } from '@/lib/mechanics/vec';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, namedArrow, useSimulation } from '../Rotation/shared';
import { type View, dashedArrow, drawStrap, drawTrain, figure, heightScale, polyline } from './shared';

/**
 * The train brakes steadily. Everything is stepped in the platform's frame
 * with real forces only (`stepTrain`: exact for the bodies, RK4 for the damped
 * strap); the carriage view subtracts the train's motion, and the force −ma is
 * what an observer there must add to keep F = ma.
 */

const H = 1 / 480;
const LEAD_IN = 0.7; // s of steady running before the brakes
const LONGEST = 3.4; // s of braking shown
const MASS = 1;
const HAND = 1.2;
const BACK = -3.2;
const FRONT = 4.4;
const STOP = FRONT - 0.2; // where a body's middle is when it touches the front wall
const STRAP_AT = 2.6;
const STRAP = 0.6;
const TOSS = 4.5;

interface Run {
  w: TrainWorld;
  braked: boolean;
  trail: { train: number; x: number; y: number }[];
  puckTrail: { train: number; x: number }[];
  /** Loose puck's velocity in the carriage and the time, sampled while it slides freely, for measuring its acceleration. */
  slide: { t: number; v: number }[];
  lastBrakingAngle: number;
  hold: number;
}

const setupFor = (speed: number, brake: number): TrainSetup => ({
  speed,
  brake,
  back: BACK,
  front: STOP,
  hand: HAND,
  strapLength: STRAP,
  strapDamping: 4.5,
});

function fresh(speed: number): Run {
  const w = startTrain(setupFor(speed, 0), vec2(0, HAND), vec2(), 0.6);
  w.ball.state = 'held';
  return { w, braked: false, trail: [], puckTrail: [], slide: [], lastBrakingAngle: NaN, hold: 0 };
}

export function BrakePanel() {
  const [speed, setSpeed] = useState(8);
  const [brake, setBrake] = useState(2.5);
  const [toss, setToss] = useState(true);
  const [showFictitious, setShowFictitious] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const run = useRef<Run | null>(null);
  if (run.current === null) run.current = fresh(speed);

  const braking = Math.min(LONGEST, speed / brake);
  const end = LEAD_IN + braking + 0.8;

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = run.current!;
      const { w } = r;
      if (w.t >= end) {
        r.hold += h;
        if (r.hold > 1.5) run.current = fresh(speed);
        return;
      }
      if (!r.braked && w.t >= LEAD_IN) {
        r.braked = true;
        if (toss) {
          w.ball.state = 'air';
          w.ball.v = vec2(w.train.v, TOSS);
        }
      }
      stepTrain(setupFor(speed, r.braked ? brake : 0), w, h);
      if (r.braked) {
        const puck = w.puck.x - w.train.x;
        if (w.train.v > 0) {
          r.lastBrakingAngle = w.strap.angle;
          if (puck < STOP - 1e-6) r.slide.push({ t: w.t, v: w.puck.v - w.train.v });
        }
        if (w.ball.state !== 'held') r.trail.push({ train: w.train.x, x: w.ball.p.x, y: w.ball.p.y });
        r.puckTrail.push({ train: w.train.x, x: w.puck.x });
      }
    },
    running,
    slow ? 0.25 : 1,
    H,
  );

  const restart = (v = speed) => {
    run.current = fresh(v);
    setRunning(true);
    redraw();
  };

  const { w, braked, trail, puckTrail, slide, lastBrakingAngle } = run.current;
  const slowing = braked && w.train.v > 0;
  const fictitious = fictitiousForce(MASS, vec2(w.train.a, 0)).x;
  const puckRelative = w.puck.x - w.train.x;
  const againstWall = puckRelative > STOP - 1e-6;
  const first = slide[0];
  const last = slide[slide.length - 1];
  const measured = slide.length > 20 ? (last.v - first.v) / (last.t - first.t) : NaN;
  const travel = speed * LEAD_IN + speed * braking - 0.5 * brake * braking * braking;

  const bodies = (ctx: CanvasRenderingContext2D, px: (x: number, y: number) => [number, number], inCarriage: boolean) => {
    const strap = drawStrap(ctx, px, w, STRAP_AT, STRAP);
    const feet = px(w.train.x - 0.45, 0);
    figure(ctx, feet[0], feet[1], 1.65 * (px(1, 0)[0] - px(0, 0)[0]), INK.muted);
    const [bx, by] = px(w.ball.p.x, w.ball.p.y + 0.06);
    const [ux, uy] = px(w.puck.x, 0.07);
    const velocity = inCarriage ? w.train.v : 0;
    namedArrow(ctx, bx, by, (w.ball.v.x - velocity) * 7, -w.ball.v.y * 7, INK.velocity, '', 2.5);
    namedArrow(ctx, ux, uy, (w.puck.v - velocity) * 7, 0, INK.velocity, '', 2.5);
    if (inCarriage && showFictitious && slowing) {
      const push = fictitious * 14;
      if (w.ball.state !== 'held') dashedArrow(ctx, bx, by - 8, push, 0, INK.force, '−ma');
      dashedArrow(ctx, ux, uy - 10, push, 0, INK.force, '−ma');
      dashedArrow(ctx, strap[0], strap[1], push, 0, INK.force, '');
    }
    disc(ctx, bx, by, 7, INK.body);
    ctx.fillStyle = INK.other;
    ctx.fillRect(ux - 8, uy - 5, 16, 9);
  };

  const platformRef = useCanvas(
    (ctx, width, height) => {
      const scale = Math.min(heightScale(height), width / (travel + 8.4));
      const view: View = { scale, left: (travel + FRONT + BACK) / 2 - width / scale / 2, origin: 0 };
      const px = drawTrain(ctx, width, height, view, w.train, BACK, FRONT, 'From the platform: real forces only');
      polyline(
        ctx,
        trail.map((s) => px(s.x, s.y)),
        INK.body,
      );
      bodies(ctx, px, false);
      label(ctx, `train ${fixed(w.train.v, 2)} m/s`, width - 10, 12, slowing ? INK.force : INK.dim, 'right');
    },
    [tick, speed, brake, showFictitious],
  );

  const carriageRef = useCanvas(
    (ctx, width, height) => {
      const scale = Math.min(heightScale(height), width / 8);
      const view: View = { scale, left: (FRONT + BACK) / 2 - width / scale / 2, origin: w.train.x };
      const px = drawTrain(ctx, width, height, view, w.train, BACK, FRONT, 'From the carriage');
      // Where the strap is predicted to hang.
      if (slowing) {
        const [sx, sy] = px(w.train.x + STRAP_AT, 2.7);
        const theta = strapAngle(brake);
        const reach = STRAP * scale * 1.5;
        polyline(ctx, [[sx, sy], [sx + reach * Math.sin(theta), sy + reach * Math.cos(theta)]], INK.exact, 1.5, [4, 4]);
      }
      polyline(
        ctx,
        trail.map((s) => px(s.x - s.train + w.train.x, s.y)),
        INK.body,
      );
      polyline(
        ctx,
        puckTrail.map((s) => px(s.x - s.train + w.train.x, 0.07)),
        INK.other,
        1.5,
      );
      bodies(ctx, px, true);
      label(ctx, slowing ? 'brakes on' : braked ? 'stopped' : 'steady speed', width - 10, 12, slowing ? INK.force : INK.dim, 'right');
    },
    [tick, speed, brake, showFictitious],
  );

  const ballInCarriage = seenFrom({ p: w.ball.p, v: w.ball.v, a: vec2() }, { p: vec2(w.train.x, 0), v: vec2(w.train.v, 0), a: vec2(w.train.a, 0) });

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={platformRef}
          className="h-[180px] w-full"
          role="img"
          aria-label={`Platform view: the train brakes at ${fixed(brake, 1)} metres per second squared while the puck and the ball carry on at ${fixed(speed, 1)} metres per second`}
        />
        <canvas
          ref={carriageRef}
          className="h-[180px] w-full border-t border-white/10"
          role="img"
          aria-label={`Carriage view: the strap swings forward to ${fixed(strapAngle(brake) / DEG, 1)} degrees and the puck slides forward with nothing touching it`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.08 : 0.02)}
          onReset={() => restart()}
          resetLabel="Start again"
          slow={slow}
          onSlow={setSlow}
        >
          <ActionButton
            primary
            onClick={() => {
              const r = fresh(speed);
              // Skip the lead-in: the brakes go on at once.
              for (let i = 0; i < LEAD_IN * 480; i++) stepTrain(setupFor(speed, 0), r.w, H);
              run.current = r;
              setRunning(true);
              redraw();
            }}
          >
            Brake!
          </ActionButton>
          <ToggleButton pressed={toss} onPressedChange={setToss}>
            Throw the ball up as the brakes go on
          </ToggleButton>
          <ToggleButton pressed={showFictitious} onPressedChange={setShowFictitious} tone="rose">
            Fictitious force
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Speed before braking"
            value={speed}
            displayValue={`${fixed(speed, 1)} m/s (${fixed(speed * 3.6, 0)} km/h)`}
            min={4}
            max={12}
            step={0.5}
            onValueChange={(v) => {
              setSpeed(v);
              restart(v);
            }}
          />
          <LabeledSlider
            label="Deceleration"
            value={brake}
            displayValue={`${fixed(brake, 1)} m/s²`}
            min={1.5}
            max={5}
            step={0.1}
            onValueChange={(v) => {
              setBrake(v);
              restart();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(strapAngle(brake) / DEG, 2)}°`} label="strap angle while braking, predicted: arctan(a/g)" tone="teal" />
          <DemoStat
            value={Number.isFinite(lastBrakingAngle) ? `${fixed(lastBrakingAngle / DEG, 2)}°` : '—'}
            label={`strap angle, simulated${slowing ? ' (it swings, then settles)' : ', when the braking ended'}`}
          />
          <DemoStat value={`${fixed(w.puck.v, 3)} m/s`} label="puck’s velocity from the platform" tone="blue" />
          <DemoStat value={`${fixed(w.puck.v - w.train.v, 3)} m/s`} label="puck’s velocity in the carriage" tone="blue" />
          <DemoStat value={`${fixed(measured, 3)} m/s²`} label="puck’s acceleration in the carriage, measured" tone="purple" />
          <DemoStat value={`${fixed(brake, 3)} m/s²`} label="predicted: the train’s deceleration, reversed" tone="teal" />
          <DemoStat value={`${fixed(fictitious, 2)} N`} label={`fictitious force −ma on a ${MASS} kg body in the carriage frame`} tone="rose" />
          <DemoStat value={`${fixed(ballInCarriage.p.x, 2)} m`} label="how far the ball is ahead of the hand that threw it" />
        </div>
        <DemoCallout>
          {slowing ? (
            againstWall ? (
              <>The puck has reached the front wall, and now a real force, from the wall, slows it with the train.</>
            ) : (
              <>
                Seen from the platform, nothing pushes the puck: it keeps its {fixed(speed, 1)} m/s while the train slows beneath it, as the first law
                says. Seen from the carriage it speeds up with nothing touching it. To keep F = ma, a passenger must add a force −ma that no object
                exerts.
              </>
            )
          ) : braked ? (
            <>The train has stopped and the fictitious force has gone with the deceleration. The strap swings back to hang straight down.</>
          ) : (
            <>At steady speed the strap hangs straight, the puck stays put, and the carriage might as well be standing in the station.</>
          )}{' '}
          The frame was accelerating; that is the whole source of the push you feel when a train brakes.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>ball</Key>
          <Key colour={INK.other}>puck and strap</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force} dashed>
            fictitious force, carriage frame only
          </Key>
          <Key colour={INK.exact} dashed>
            predicted strap angle
          </Key>
        </Legend>
        <DemoNote>
          Idealised: brakes that act with constant strength, a frictionless floor, no air resistance, and a strap that is a light rod with a weight
          on the end and some damping. What hits the floor or the wall does not bounce. At most {LONGEST} s of braking is shown.
        </DemoNote>
      </DemoControls>
    </>
  );
}
