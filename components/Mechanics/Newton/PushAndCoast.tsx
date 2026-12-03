'use client';

import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Motion1D, contactForces, frictionCurve, levelContact, stepContact } from '@/lib/mechanics/newton';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, SimButtons, box, clampLength, ground, namedArrow, useRedraw } from './shared';

/**
 * A puck on a long level surface. Hold to push it, let go and watch what the
 * velocity does: nothing at all on the air table (the first law), and a
 * steady decline wherever friction is still acting. Every push is measured
 * and entered in a table beside F/m (the second law). The second view raises
 * a steady push slowly to find where static friction gives way.
 *
 * The motion comes from `stepContact` in lib/mechanics/newton.ts, which is
 * exact for forces that are constant between events, so no integrator error
 * hides in the readouts.
 */

type Mode = 'hold' | 'steady';
type SurfaceId = 'air' | 'ice' | 'wood' | 'carpet';

const MODES: { value: Mode; label: string }[] = [
  { value: 'hold', label: 'Push and coast' },
  { value: 'steady', label: 'Find the sticking point' },
];

// Illustrative coefficients: real values depend on the two materials and their condition.
const SURFACES: { value: SurfaceId; label: string; muS: number; muK: number; tint: string }[] = [
  { value: 'air', label: 'Air table', muS: 0, muK: 0, tint: 'rgba(56, 189, 248, 0.35)' },
  { value: 'ice', label: 'Ice', muS: 0.1, muK: 0.03, tint: 'rgba(186, 230, 253, 0.5)' },
  { value: 'wood', label: 'Wood', muS: 0.4, muK: 0.3, tint: 'rgba(180, 120, 60, 0.6)' },
  { value: 'carpet', label: 'Carpet', muS: 0.7, muK: 0.5, tint: 'rgba(160, 60, 90, 0.6)' },
];

const WINDOW = 10; // seconds of history on the strip charts
const PPM = 56; // pixels per metre in the scene
const MAX_ROWS = 8;

interface Sample {
  t: number;
  net: number;
  a: number;
  v: number;
}

interface Trial {
  id: number;
  applied: number;
  friction: number;
  net: number;
  mass: number;
  duration: number;
  measured: number;
}

interface Segment {
  applied: number;
  friction: number;
  net: number;
  mass: number;
  t0: number;
  v0: number;
}

const ZERO_FORCES = { applied: 0, friction: 0, net: 0, a: 0, sliding: false };

export function PushAndCoast() {
  const [mode, setMode] = useState<Mode>('hold');
  const [force, setForce] = useState(4);
  const [mass, setMass] = useState(1);
  const [surfaceId, setSurfaceId] = useState<SurfaceId>('air');
  const [steady, setSteady] = useState(0);
  const [raising, setRaising] = useState(false);
  const [running, setRunning] = useState(true);
  const [showForces, setShowForces] = useState(true);
  const [showNet, setShowNet] = useState(true);
  const [showVelocity, setShowVelocity] = useState(true);
  const [showAcceleration, setShowAcceleration] = useState(true);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [tick, redraw] = useRedraw();

  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);
  const hold = useRef(0); // −1, 0 or +1 while the reader is pushing
  const auto = useRef(true); // one push on arrival, so the puck is already coasting
  const steadyRef = useRef(0);
  const history = useRef<Sample[]>([]);
  const trace = useRef<[number, number][]>([]);
  const last = useRef(ZERO_FORCES);
  const release = useRef<{ v: number; t: number } | null>(null);
  const segment = useRef<Segment | null>(null);
  const wasPushing = useRef(false);
  const trialId = useRef(0);

  const surface = SURFACES.find((s) => s.value === surfaceId) ?? SURFACES[0];
  const params = { mass, muS: surface.muS, muK: surface.muK };
  const contact = levelContact(params);

  const closeSegment = (v: number, t: number) => {
    const seg = segment.current;
    segment.current = null;
    if (!seg || t - seg.t0 < 0.2) return;
    const trial: Trial = {
      id: ++trialId.current,
      applied: seg.applied,
      friction: seg.friction,
      net: seg.net,
      mass: seg.mass,
      duration: t - seg.t0,
      measured: (v - seg.v0) / (t - seg.t0),
    };
    setTrials((rows) => [trial, ...rows].slice(0, MAX_ROWS));
  };

  const appliedNow = () => {
    if (mode === 'steady') return steadyRef.current;
    const s = sim.current;
    if (auto.current && s.t >= 1) auto.current = false;
    const direction = hold.current || (auto.current ? 1 : 0);
    return direction * force;
  };

  const substep = () => {
    const s = sim.current;
    if (mode === 'steady' && raising && !last.current.sliding) {
      steadyRef.current = Math.min(20, steadyRef.current + 0.6 * STEP);
    }
    const applied = appliedNow();
    const before = { v: s.v, t: s.t };
    const start = contactForces(contact, s.v, applied);

    // Measure each push: Δv/Δt over a stretch on which every force was constant.
    if (mode === 'hold') {
      const seg = segment.current;
      if (seg && (seg.applied !== applied || seg.mass !== mass || seg.friction !== start.friction)) closeSegment(before.v, before.t);
      if (applied !== 0 && !segment.current) {
        segment.current = { applied, friction: start.friction, net: start.net, mass, t0: before.t, v0: before.v };
      }
    }
    if (wasPushing.current && applied === 0) release.current = { v: s.v, t: s.t };
    if (applied !== 0) release.current = null;
    wasPushing.current = applied !== 0;

    stepContact(contact, s, applied, STEP);

    const end = contactForces(contact, s.v, applied);
    // The puck stopped or reversed part-way through this step: leave the step out of the measurement.
    if (segment.current && end.friction !== segment.current.friction) closeSegment(before.v, before.t);
    last.current = { applied, friction: end.friction, net: end.net, a: end.acceleration, sliding: end.sliding };

    if (mode === 'steady') {
      const points = trace.current;
      const point: [number, number] = [applied, Math.abs(end.friction)];
      const prev = points[points.length - 1];
      if (!prev || Math.abs(prev[0] - point[0]) > 0.02 || Math.abs(prev[1] - point[1]) > 0.02) {
        points.push(point);
        if (points.length > 4000) points.splice(0, 1000);
      }
    }
  };

  const advance = (dt: number) => {
    clock.current += dt;
    while (clock.current >= STEP) {
      clock.current -= STEP;
      substep();
    }
    const s = sim.current;
    const f = last.current;
    const samples = history.current;
    samples.push({ t: s.t, net: f.net, a: f.a, v: s.v });
    while (samples.length && samples[0].t < s.t - WINDOW - 0.5) samples.shift();
    if (mode === 'steady' && raising) {
      if (f.sliding || steadyRef.current >= 20) setRaising(false);
      setSteady(Math.round(steadyRef.current * 10) / 10);
    }
    redraw();
  };

  useAnimationLoop(advance, running);

  const reset = (keepAuto = false) => {
    sim.current = { x: 0, v: 0, t: 0 };
    clock.current = 0;
    hold.current = 0;
    auto.current = keepAuto;
    steadyRef.current = 0;
    history.current = [];
    trace.current = [];
    last.current = ZERO_FORCES;
    release.current = null;
    segment.current = null;
    wasPushing.current = false;
    setSteady(0);
    setRaising(false);
    redraw();
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    reset();
    setRunning(true);
    if (next === 'steady' && surfaceId === 'air') setSurfaceId('wood');
  };

  const startPush = (direction: number) => {
    auto.current = false;
    hold.current = direction;
    setRunning(true);
  };
  const endPush = () => {
    hold.current = 0;
  };

  // --- The puck -----------------------------------------------------------------------------

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const s = sim.current;
      const f = last.current;
      const floor = height - 44;
      const cx = width / 2;
      ctx.fillStyle = surface.tint;
      ctx.fillRect(0, floor, width, 5);
      ground(ctx, 0, width, floor + 5, s.x * PPM);

      // A distance scale fixed to the surface: it scrolls as the camera follows the puck.
      const span = cx / PPM + 1;
      const every = width < 480 ? 2 : 1;
      for (let m = Math.floor(s.x - span); m <= s.x + span; m++) {
        const px = cx + (m - s.x) * PPM;
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(px, floor + 5);
        ctx.lineTo(px, floor + 13);
        ctx.stroke();
        if (m % every === 0) label(ctx, `${m} m`, px, floor + 26, INK.dim, 'center');
      }

      const pw = 30 + 12 * Math.cbrt(mass);
      const ph = 24;
      const top = floor - ph;
      box(ctx, cx - pw / 2, top, pw, ph, INK.body, INK.bodySoft, `${fixed(mass, 1)} kg`);

      const reach = cx - 34;
      if (showForces) {
        namedArrow(ctx, cx, top + ph / 2, clampLength(f.applied * 5, reach), 0, INK.force, 'push', 2);
        namedArrow(ctx, cx, floor - 2, clampLength(f.friction * 5, reach), 0, INK.force, 'friction', 2);
      }
      if (showNet) namedArrow(ctx, cx, top - 14, clampLength(f.net * 5, reach), 0, INK.force, 'net force', 4.5);
      if (showVelocity) namedArrow(ctx, cx, top - 34, clampLength(s.v * 14, reach), 0, INK.velocity, 'velocity', 2);
      if (showAcceleration) namedArrow(ctx, cx, top - 54, clampLength(f.a * 7, reach), 0, INK.acceleration, 'acceleration', 2);

      if (mode === 'hold') {
        label(ctx, 'hold here to push →', 10, 14, INK.dim, 'left');
        label(ctx, '← hold here to push', width - 10, 14, INK.dim, 'right');
      } else {
        label(ctx, `steady push of ${fixed(f.applied, 1)} N: ${f.sliding ? 'sliding' : 'held by static friction'}`, 10, 14, INK.dim, 'left');
      }
    },
    [tick, mass, surfaceId, mode, showForces, showNet, showVelocity, showAcceleration],
  );

  // --- Strip charts, or friction against push ---------------------------------------------

  const chartRef = useCanvas(
    (ctx, width, height) => {
      if (mode === 'steady') {
        const limit = surface.muS * contact.normal;
        const kinetic = surface.muK * contact.normal;
        const yMax = Math.max(4, Math.min(limit, 20) * 1.3);
        const plot = makePlot(width, height, [0, 20], [0, yMax], { left: 50, right: 14, top: 26, bottom: 38 });
        drawAxes(ctx, plot, [0, 5, 10, 15, 20], niceTicks(0, yMax, 4), { xLabel: 'push (N)', yLabel: 'friction (N)' });
        const exact: [number, number][] = [];
        for (let i = 0; i <= 400; i++) exact.push([i / 20, frictionCurve(params, i / 20)]);
        drawCurve(ctx, plot, exact, INK.exact, 1.6, [6, 4]);
        drawCurve(ctx, plot, trace.current, INK.body, 2.2);
        const f = last.current;
        disc(ctx, plot.x(f.applied), plot.y(Math.min(Math.abs(f.friction), yMax)), 5, INK.body);
        if (limit <= yMax) label(ctx, `μ_s N = ${fixed(limit, 2)} N: the most static friction can supply`, plot.left + 6, plot.y(limit) - 10, INK.exact);
        if (kinetic > 0 && kinetic <= yMax) label(ctx, `μ_k N = ${fixed(kinetic, 2)} N while sliding`, plot.left + plot.width - 6, plot.y(kinetic) + 12, INK.exact, 'right');
        label(ctx, 'friction against push, traced as you raise it', plot.left + 2, 12, INK.dim);
        return;
      }
      const samples = history.current;
      const tEnd = Math.max(WINDOW, sim.current.t);
      const range: [number, number] = [tEnd - WINDOW, tEnd];
      let netMax = 5;
      let aMax = 5;
      let vLo = 0;
      let vHi = 2;
      for (const p of samples) {
        netMax = Math.max(netMax, Math.abs(p.net));
        aMax = Math.max(aMax, Math.abs(p.a));
        vLo = Math.min(vLo, p.v);
        vHi = Math.max(vHi, p.v);
      }
      const strips: { name: string; colour: string; lo: number; hi: number; get: (p: Sample) => number }[] = [
        { name: 'net force (N)', colour: INK.force, lo: -netMax * 1.15, hi: netMax * 1.15, get: (p) => p.net },
        { name: 'acceleration (m/s²)', colour: INK.acceleration, lo: -aMax * 1.15, hi: aMax * 1.15, get: (p) => p.a },
        { name: 'velocity (m/s)', colour: INK.velocity, lo: vLo * 1.15, hi: vHi * 1.15, get: (p) => p.v },
      ];
      const gap = 10;
      const bottom = 36;
      const stripHeight = (height - bottom - 8 - 2 * gap) / 3;
      const xTicks = niceTicks(range[0], range[1], 5);
      strips.forEach((strip, i) => {
        const top = 8 + i * (stripHeight + gap);
        const plot = makePlot(width, height, range, [strip.lo, strip.hi], {
          left: 50,
          right: 12,
          top,
          bottom: height - top - stripHeight,
        });
        // Shade the moments when a net force was acting, on all three strips.
        ctx.fillStyle = INK.forceSoft;
        for (let k = 1; k < samples.length; k++) {
          if (samples[k].net === 0) continue;
          const x0 = Math.max(plot.left, plot.x(samples[k - 1].t));
          const x1 = Math.min(plot.left + plot.width, plot.x(samples[k].t));
          if (x1 > x0) ctx.fillRect(x0, plot.top, x1 - x0 + 0.5, plot.height);
        }
        const last3 = i === strips.length - 1;
        drawAxes(ctx, plot, xTicks, niceTicks(strip.lo, strip.hi, 2), {
          xLabel: last3 ? 'time (s)' : undefined,
          fmtX: (v) => (last3 ? String(v) : ''),
        });
        drawCurve(ctx, plot, [[range[0], 0], [range[1], 0]], INK.axis, 1);
        drawCurve(ctx, plot, samples.map((p): [number, number] => [p.t, strip.get(p)]), strip.colour, 2);
        label(ctx, strip.name, plot.left + 6, plot.top + 10, strip.colour);
      });
    },
    [tick, mode, mass, surfaceId],
  );

  // --- The second law, from the reader's own pushes ----------------------------------------

  const reference = trials[0];
  const lawRef = useCanvas(
    (ctx, width, height) => {
      const half = width / 2;
      const margin = { left: 40, right: 8, top: 24, bottom: 34 };
      // Left: a against net force for pushes on the present mass.
      const sameMass = trials.filter((r) => r.mass === mass);
      let fLo = 0;
      let fHi = 5;
      for (const r of sameMass) {
        fLo = Math.min(fLo, r.net * 1.15);
        fHi = Math.max(fHi, r.net * 1.15);
      }
      ctx.save();
      const left = makePlot(half, height, [fLo, fHi], [fLo / mass, fHi / mass], margin);
      drawAxes(ctx, left, niceTicks(fLo, fHi, 3), niceTicks(fLo / mass, fHi / mass, 3), { xLabel: 'net force (N)' });
      drawCurve(ctx, left, [[fLo, fLo / mass], [fHi, fHi / mass]], INK.exact, 1.6, [6, 4]);
      for (const r of sameMass) disc(ctx, left.x(r.net), left.y(r.measured), 4, INK.acceleration);
      label(ctx, `a (m/s²) at m = ${fixed(mass, 1)} kg`, left.left, 11, INK.dim);
      ctx.restore();

      // Right: a against 1/m for pushes with the same net force as the latest one.
      const net = reference ? reference.net : force;
      const sameForce = trials.filter((r) => Math.abs(r.net - net) < 1e-9);
      const lo = Math.min(0, net * 2.2);
      const hi = Math.max(net * 2.2, net === 0 ? 1 : 0);
      ctx.save();
      ctx.translate(half, 0);
      const right = makePlot(half, height, [0, 2.2], [lo, hi], margin);
      drawAxes(ctx, right, [0, 0.5, 1, 1.5, 2], niceTicks(lo, hi, 3), { xLabel: '1 / mass (1/kg)' });
      drawCurve(ctx, right, [[0, 0], [2.2, net * 2.2]], INK.exact, 1.6, [6, 4]);
      for (const r of sameForce) disc(ctx, right.x(1 / r.mass), right.y(r.measured), 4, INK.acceleration);
      label(ctx, `a (m/s²) at net force ${fixed(net, 2)} N`, right.left, 11, INK.dim);
      ctx.restore();
    },
    [trials, mass, force, mode],
  );

  const s = sim.current;
  const f = last.current;
  const coasting = release.current;
  const limit = surface.muS * contact.normal;

  let story: React.ReactNode;
  if (mode === 'steady') {
    story = f.sliding ? (
      <>
        The puck has broken free. Friction has dropped to μ<sub>k</sub>N = {fixed(surface.muK * contact.normal, 2)} N and stays
        there however hard you push, so the net force is {fixed(f.net, 2)} N. Lower the push below that value and the puck
        slows, stops and sticks again.
      </>
    ) : (
      <>
        The puck is not moving, so the net force on it must be zero: static friction is pushing back with exactly{' '}
        {fixed(Math.abs(f.friction), 2)} N, the same as your push. It can supply at most μ<sub>s</sub>N = {fixed(limit, 2)} N.
        {limit > 20 && ' That is more than this slider can reach: lower the mass or change the surface.'}
      </>
    );
  } else if (f.applied !== 0) {
    story = f.sliding ? (
      <>
        A net force of {fixed(f.net, 2)} N is acting, so the velocity is changing, by {fixed(f.a, 2)} m/s every second.
      </>
    ) : (
      <>
        A push of {fixed(Math.abs(f.applied), 1)} N is not enough to start the puck on this surface: static friction matches
        it, up to {fixed(limit, 2)} N. Net force zero, so no change in velocity.
      </>
    );
  } else if (s.v === 0) {
    story = <>At rest, with no net force. Hold the pointer on either side of the puck to push it.</>;
  } else if (f.friction === 0) {
    story = (
      <>
        Nothing is pushing the puck and nothing is holding it back. Net force zero, so the velocity does not change: it
        was {coasting ? fixed(coasting.v, 6) : fixed(s.v, 6)} m/s when you let go and it is {fixed(s.v, 6)} m/s now,{' '}
        {coasting ? fixed(s.t - coasting.t, 1) : '0.0'} s later. It would carry on for ever.
      </>
    );
  } else {
    story = (
      <>
        You have let go, but a force is still acting: friction of {fixed(Math.abs(f.friction), 2)} N, against the motion. That
        is why the puck slows, by {fixed(Math.abs(f.a), 2)} m/s every second. It is not running out of push.
      </>
    );
  }

  const pushButton = (direction: number, text: string) => (
    <Button
      type="button"
      size="sm"
      className="touch-none select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        startPush(direction);
      }}
      onPointerUp={endPush}
      onPointerCancel={endPush}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') startPush(direction);
      }}
      onKeyUp={endPush}
      onBlur={endPush}
    >
      {text}
    </Button>
  );

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={MODES} value={mode} onValueChange={changeMode} aria-label="Which experiment to run" />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className={`h-[210px] w-full ${mode === 'hold' ? 'cursor-pointer touch-none' : ''}`}
          role="img"
          aria-label={`A ${fixed(mass, 1)} kilogram puck on a level ${surface.label.toLowerCase()} surface, moving at ${fixed(s.v, 2)} metres per second with a net force of ${fixed(f.net, 2)} newtons on it`}
          onPointerDown={(e) => {
            if (mode !== 'hold') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const [px] = pointerPos(e);
            startPush(px < e.currentTarget.clientWidth / 2 ? 1 : -1);
          }}
          onPointerUp={endPush}
          onPointerCancel={endPush}
        />
        <canvas
          ref={chartRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={
            mode === 'hold'
              ? 'Strip charts of net force, acceleration and velocity against time: the acceleration is non-zero exactly while the net force is, and the velocity changes only then'
              : 'Friction force against applied push: equal to the push up to a maximum, then a lower constant value once the puck slides'
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'hold' ? (
            <>
              {pushButton(1, 'Hold to push →')}
              {pushButton(-1, '← Hold to push')}
            </>
          ) : (
            <ActionButton
              primary
              onClick={() => {
                setRunning(true);
                setRaising((r) => !r);
              }}
            >
              {raising ? 'Stop raising' : 'Raise the push slowly'}
            </ActionButton>
          )}
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => advance(1 / 30)}
            onReset={() => reset()}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {mode === 'hold' ? (
            <LabeledSlider
              label="Size of the push"
              value={force}
              displayValue={`${fixed(force, 1)} N`}
              min={0}
              max={20}
              step={0.5}
              onValueChange={setForce}
            />
          ) : (
            <LabeledSlider
              label="Steady push"
              value={steady}
              displayValue={`${fixed(steady, 1)} N`}
              min={0}
              max={20}
              step={0.1}
              onValueChange={(value) => {
                steadyRef.current = value;
                setSteady(value);
                setRaising(false);
              }}
            />
          )}
          <LabeledSlider
            label="Mass of the puck"
            value={mass}
            displayValue={`${fixed(mass, 1)} kg`}
            min={0.5}
            max={10}
            step={0.5}
            onValueChange={setMass}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Surface</span>
          <OptionGroup
            options={SURFACES.map((option) => ({
              value: option.value,
              label: option.value === 'air' ? 'Air table (no friction)' : `${option.label} (μ_s ${option.muS}, μ_k ${option.muK})`,
            }))}
            value={surfaceId}
            onValueChange={setSurfaceId}
            aria-label="Surface under the puck"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Show</span>
          <ToggleButton pressed={showForces} onPressedChange={setShowForces} tone="rose">
            Push and friction
          </ToggleButton>
          <ToggleButton pressed={showNet} onPressedChange={setShowNet} tone="rose">
            Net force
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={showAcceleration} onPressedChange={setShowAcceleration} tone="violet">
            Acceleration
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(f.applied, 1)} N`} label="push" tone="rose" />
          <DemoStat value={`${fixed(f.friction, 2)} N`} label="friction" tone="rose" />
          <DemoStat value={`${fixed(f.net, 2)} N`} label="net force" tone="rose" />
          <DemoStat value={`${fixed(f.a, 3)} m/s²`} label="acceleration = net force ÷ mass" tone="violet" />
          <DemoStat value={`${fixed(s.v, 4)} m/s`} label="velocity now" tone="blue" />
          <DemoStat
            value={coasting ? `${fixed(coasting.v, 4)} m/s` : '—'}
            label="velocity when the push ended"
            tone="blue"
          />
          <DemoStat value={coasting ? `${fixed(s.t - coasting.t, 1)} s` : '—'} label="time since the push ended" />
          <DemoStat value={`${fixed(s.x, 2)} m`} label="position" tone="orange" />
        </div>

        <DemoCallout>{story}</DemoCallout>

        {mode === 'hold' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-muted-foreground">
                Your pushes, measured: change in velocity ÷ time taken, beside net force ÷ mass
              </div>
              <ActionButton onClick={() => setTrials([])} disabled={trials.length === 0}>
                Clear the table
              </ActionButton>
            </div>
            <div className="relative overflow-x-auto rounded-md border">
              <table className="w-full min-w-[520px] text-right font-mono text-xs tabular-nums">
                <thead className="bg-card font-sans text-muted-foreground">
                  <tr>
                    <th className="px-2 py-1 font-medium">push (N)</th>
                    <th className="px-2 py-1 font-medium">friction (N)</th>
                    <th className="px-2 py-1 font-medium">net force (N)</th>
                    <th className="px-2 py-1 font-medium">mass (kg)</th>
                    <th className="px-2 py-1 font-medium">for (s)</th>
                    <th className="px-2 py-1 font-medium">measured a (m/s²)</th>
                    <th className="px-2 py-1 font-medium">net force ÷ mass</th>
                  </tr>
                </thead>
                <tbody>
                  {trials.length === 0 && (
                    <tr className="border-t">
                      <td colSpan={7} className="px-2 py-2 text-center font-sans text-muted-foreground">
                        Push the puck for a moment and let go: each push adds a row.
                      </td>
                    </tr>
                  )}
                  {trials.map((row) => (
                    <tr key={row.id} className="border-t">
                      <td className="px-2 py-0.5">{fixed(row.applied, 1)}</td>
                      <td className="px-2 py-0.5">{fixed(row.friction, 2)}</td>
                      <td className="px-2 py-0.5">{fixed(row.net, 2)}</td>
                      <td className="px-2 py-0.5">{fixed(row.mass, 1)}</td>
                      <td className="px-2 py-0.5">{fixed(row.duration, 2)}</td>
                      <td className="px-2 py-0.5" style={{ color: INK.acceleration }}>
                        {fixed(row.measured, 6)}
                      </td>
                      <td className="px-2 py-0.5" style={{ color: INK.exact }}>
                        {fixed(row.net / row.mass, 6)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ background: INK.background }} className="overflow-hidden rounded-md">
              <canvas
                ref={lawRef}
                className="h-[210px] w-full"
                role="img"
                aria-label="Two plots of the measured accelerations: against net force at fixed mass, and against one over mass at fixed net force. Both are straight lines through the origin"
              />
            </div>
          </div>
        )}

        <Legend>
          <Key colour={INK.force}>forces (the net force is the thick arrow)</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration, measured</Key>
          <Key colour={INK.exact} dashed>
            prediction: a = F/m, or the friction law
          </Key>
        </Legend>
        <DemoNote>
          Forces in newtons, mass in kilograms, velocity in metres per second. Charts are shaded while a net force acts.
          The friction coefficients are illustrative round numbers, not measurements of particular materials, and the
          model is the simplest one: friction up to μ<sub>s</sub>N at rest and exactly μ<sub>k</sub>N while sliding,
          whatever the speed. There is no air resistance. An air table floats the puck on a cushion of air, which is
          as close to no friction as a classroom gets.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
