'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type PlaneState,
  centrifugal,
  coriolis,
  fromRotating,
  pathAcceleration,
  stepRotating,
  straightLine,
  throwAcross,
  toRotating,
} from '@/lib/mechanics/frames';
import { type Vec2, add2, length2, rotate2, scale2, sub2, vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, arcArrow, capLength, dashed, namedArrow, ring, useSimulation } from '../Rotation/shared';
import { dashedArrow, figure, polyline } from './shared';

/**
 * One frictionless ball on a turning platform, drawn twice: from above the
 * ground, where no force acts and it goes straight, and in the platform's own
 * frame. The platform view is the straight line transformed; the optional
 * overlay is stepped with RK4 (1/240 s) in the rotating frame from the
 * centrifugal and Coriolis forces alone.
 */

const R = 3; // platform radius, m
const FRIEND = 2.4; // radius at which the thrower and the friend stand, m
const EXTENT = 4.3; // half-width of each picture, m
const BALL = 1; // kg
const PERSON = 60; // kg
const STAND = 2; // m
const V_MAX = 9;
const DRAG = 3; // m/s of throw for each metre dragged

type Preset = 'friend' | 'centre' | 'rest' | 'stand' | 'own';
const PRESETS: { value: Preset; label: string }[] = [
  { value: 'friend', label: 'Throw to a friend opposite' },
  { value: 'centre', label: 'From the centre outward' },
  { value: 'rest', label: 'A ball at rest on the ground' },
  { value: 'stand', label: 'Stand on the platform' },
  { value: 'own', label: 'Your throw' },
];

/** How a throw starts: in the platform's frame or the ground's. */
interface Launch {
  frame: 'platform' | 'ground';
  s: PlaneState;
}

interface Run {
  /** Platform angle when the ball was released. */
  angle0: number;
  t: number;
  ground0: PlaneState;
  ground: PlaneState;
  /** Stepped in the rotating frame. */
  rotating: PlaneState;
  standing: boolean;
  groundTrail: Vec2[];
  platformTrail: Vec2[];
  rotatingTrail: Vec2[];
  gap: number;
  /** Distance round the rim by which a throw to the friend missed, positive to the thrower's right. */
  miss: number;
  hold: number;
}

function begin(preset: Preset, launch: Launch, omega: number, angle0: number): Run {
  const ground0 = launch.frame === 'platform' ? fromRotating(launch.s, omega, angle0) : { p: rotate2(launch.s.p, angle0), v: rotate2(launch.s.v, angle0) };
  const rotating = toRotating(ground0, omega, angle0);
  return {
    angle0,
    t: 0,
    ground0,
    ground: ground0,
    rotating,
    standing: preset === 'stand',
    groundTrail: [ground0.p],
    platformTrail: [rotating.p],
    rotatingTrail: [rotating.p],
    gap: 0,
    miss: NaN,
    hold: 0,
  };
}

function launchFor(preset: Preset, speed: number, own: Launch): Launch {
  switch (preset) {
    case 'friend':
      return { frame: 'platform', s: { p: vec2(-FRIEND, 0), v: vec2(speed, 0) } };
    case 'centre':
      return { frame: 'platform', s: { p: vec2(), v: vec2(speed, 0) } };
    case 'rest':
      return { frame: 'ground', s: { p: vec2(2, 0), v: vec2() } };
    case 'stand':
      return { frame: 'platform', s: { p: vec2(STAND, 0), v: vec2() } };
    default:
      return own;
  }
}

const OWN: Launch = { frame: 'platform', s: { p: vec2(0, -2), v: vec2(0, 4) } };

export function OnTheRoundabout() {
  const [preset, setPreset] = useState<Preset>('friend');
  const [omega, setOmega] = useState(0.6);
  const [speed, setSpeed] = useState(4);
  const [own, setOwn] = useState<Launch>(OWN);
  const [forces, setForces] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [velocity, setVelocity] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [letGo, setLetGo] = useState(false);

  const angle = useRef(0);
  const run = useRef<Run | null>(null);
  if (run.current === null) run.current = begin('friend', launchFor('friend', 4, OWN), 0.6, 0);
  const aim = useRef<{ view: 'ground' | 'platform'; from: Vec2; to: Vec2 } | null>(null);

  const restart = (which = preset, v = speed, launch = own, w = omega) => {
    run.current = begin(which, launchFor(which, v, launch), w, angle.current);
    setLetGo(false);
  };

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = run.current!;
      angle.current += omega * h;
      if (aim.current) return;
      if (length2(r.ground.p) > 1.42 * R) {
        r.hold += h;
        if (r.hold > (slow ? 0.4 : 1.2) && preset !== 'stand') restart();
        if (r.hold > 4) restart();
        return;
      }
      r.t += h;
      if (r.standing) {
        r.ground = fromRotating({ p: r.rotating.p, v: vec2() }, omega, angle.current);
        r.groundTrail.push(r.ground.p);
        if (r.groundTrail.length > 400) r.groundTrail.shift();
        return;
      }
      r.ground = straightLine(r.ground0, r.t);
      const seen = toRotating(r.ground, omega, angle.current);
      const before = r.platformTrail[r.platformTrail.length - 1];
      r.rotating = stepRotating(r.rotating, omega, h);
      r.gap = Math.max(r.gap, length2(sub2(seen.p, r.rotating.p)));
      r.platformTrail.push(seen.p);
      r.rotatingTrail.push(r.rotating.p);
      r.groundTrail.push(r.ground.p);
      if (r.platformTrail.length > 2400) {
        r.platformTrail.shift();
        r.rotatingTrail.shift();
        r.groundTrail.shift();
      }
      if (preset === 'friend' && Number.isNaN(r.miss) && r.t > 0.05 && length2(before) < FRIEND && length2(seen.p) >= FRIEND) {
        r.miss = -FRIEND * Math.atan2(seen.p.y, seen.p.x);
      }
    },
    running,
    slow ? 0.25 : 1,
  );

  const choose = (which: Preset) => {
    setPreset(which);
    restart(which);
    setRunning(true);
    redraw();
  };

  const r = run.current;
  const seen: PlaneState = r.standing ? { p: r.rotating.p, v: vec2() } : toRotating(r.ground, omega, angle.current);
  const mass = preset === 'stand' ? PERSON : BALL;
  const outward = scale2(centrifugal(omega, seen.p), mass);
  const sideways = scale2(coriolis(omega, seen.v), mass);
  const friction = r.standing ? scale2(outward, -1) : vec2();
  const sum = add2(add2(outward, sideways), friction);
  const measured = r.standing ? vec2() : pathAcceleration({ p: rotate2(r.ground.p, -angle.current), v: rotate2(r.ground.v, -angle.current) }, omega);
  const predictedMiss = throwAcross(FRIEND, omega, speed);
  const largest = Math.max(mass * (omega * omega * R + 2 * Math.abs(omega) * Math.max(1, length2(seen.v))), 1e-9);
  const forceScale = 34 / Math.max(largest * 0.4, mass * 0.4);

  /** Draw the world in one of the two frames. `turn` is the angle of the platform in this picture, `world` of the ground. */
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, frame: 'ground' | 'platform') => {
    const ppm = Math.min(width, height) / (2 * EXTENT);
    const sx = (p: Vec2): [number, number] => [width / 2 + p.x * ppm, height / 2 - p.y * ppm];
    const turn = frame === 'ground' ? angle.current : 0;
    const world = frame === 'ground' ? 0 : -angle.current;
    const place = (p: Vec2, by: number) => sx(rotate2(p, by));
    // Trees fixed to the ground.
    for (let i = 0; i < 8; i++) {
      const [x, y] = place(rotate2(vec2(3.85, 0), (i * Math.PI) / 4 + 0.39), world);
      disc(ctx, x, y, i === 0 ? 8 : 6, i === 0 ? 'rgba(52, 211, 153, 0.75)' : 'rgba(100, 116, 139, 0.6)');
    }
    // The platform, with coloured sectors so that its turning shows.
    const [cx, cy] = sx(vec2());
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      // Canvas angles run clockwise.
      ctx.arc(cx, cy, R * ppm, -(turn + ((i + 1) * Math.PI) / 4), -(turn + (i * Math.PI) / 4));
      ctx.closePath();
      ctx.fillStyle = i === 0 ? 'rgba(251, 146, 60, 0.2)' : i % 2 ? 'rgba(71, 85, 105, 0.32)' : 'rgba(51, 65, 85, 0.32)';
      ctx.fill();
    }
    ring(ctx, cx, cy, R * ppm, INK.axis, 1.5);
    disc(ctx, cx, cy, 3, INK.axis);
    if (frame === 'ground' && omega !== 0) arcArrow(ctx, cx, cy, R * ppm + 8, 1.2, Math.sign(omega) * 0.6, INK.dim, 2);
    if (frame === 'platform' && omega !== 0) arcArrow(ctx, cx, cy, 3.85 * ppm + 12, 1.2, -Math.sign(omega) * 0.4, INK.dim, 2);

    if (preset === 'friend' && !aim.current) {
      const [ax, ay] = place(vec2(-FRIEND, 0), turn);
      const [bx, by] = place(vec2(FRIEND, 0), turn);
      figure(ctx, ax, ay + 12, 24, INK.text);
      figure(ctx, bx, by + 12, 24, INK.other);
      if (frame === 'platform') dashed(ctx, ax, ay, bx, by, INK.muted, 1, [3, 5]);
    }

    if (aim.current) {
      if (aim.current.view === frame) {
        const [x, y] = sx(aim.current.from);
        const pull = scale2(sub2(aim.current.to, aim.current.from), DRAG);
        const v = length2(pull) > V_MAX ? scale2(pull, V_MAX / length2(pull)) : pull;
        arrow(ctx, x, y, (v.x / DRAG) * ppm, (-v.y / DRAG) * ppm, INK.velocity, 3);
        disc(ctx, x, y, 8, INK.body);
        label(ctx, `${fixed(length2(v), 1)} m/s`, x, y + 20, INK.velocity, 'center');
      }
    } else {
      const trail = frame === 'ground' ? r.groundTrail : r.platformTrail;
      if (frame === 'ground') {
        // The ball's trace as painted on the platform, turning with it.
        if (!r.standing) {
          polyline(
            ctx,
            r.platformTrail.filter((p, i) => i % 4 === 0 && length2(p) <= R).map((p) => place(p, turn)),
            INK.bodySoft,
            3,
          );
        }
      }
      polyline(
        ctx,
        trail.filter((_, i) => i % 3 === 0 || i === trail.length - 1).map((p) => sx(p)),
        INK.body,
        2.5,
      );
      if (frame === 'platform' && overlay && !r.standing) {
        polyline(
          ctx,
          r.rotatingTrail.filter((_, i) => i % 3 === 0 || i === r.rotatingTrail.length - 1).map((p) => sx(p)),
          INK.exact,
          3,
          [7, 7],
        );
      }
      const here = frame === 'ground' ? r.ground : seen;
      const [x, y] = sx(here.p);
      if (preset === 'stand') figure(ctx, x, y + 14, 28, INK.body);
      else disc(ctx, x, y, 8, INK.body);
      if (velocity) {
        const [vx, vy] = capLength(here.v.x * 12, -here.v.y * 12, 90);
        namedArrow(ctx, x, y, vx, vy, INK.velocity, 'v', 2.5);
      }
      if (forces) {
        const draw1 = (f: Vec2, text: string, real: boolean) => {
          const v = frame === 'ground' ? rotate2(f, angle.current) : f;
          const [dx, dy] = capLength(v.x * forceScale, -v.y * forceScale, 100);
          if (real) namedArrow(ctx, x, y, dx, dy, INK.force, text, 3);
          else dashedArrow(ctx, x, y, dx, dy, INK.force, text, 2.5);
        };
        if (r.standing) draw1(friction, 'friction', true);
        if (frame === 'platform') {
          // Beyond the rim the names would run off the picture.
          const named = length2(seen.p) < R;
          draw1(outward, named ? 'centrifugal' : '', false);
          draw1(sideways, named ? 'Coriolis' : '', false);
        }
      }
    }
    label(ctx, frame === 'ground' ? 'Seen from the ground' : 'Seen from the platform', 10, 14, INK.text);
    label(ctx, frame === 'ground' ? (r.standing ? 'one real force: friction' : 'no force on the ball') : 'the world outside turns', 10, 30, INK.dim);
  };

  const deps = [tick, omega, forces, overlay, velocity, preset, speed];
  const groundRef = useCanvas((ctx, width, height) => draw(ctx, width, height, 'ground'), deps);
  const platformRef = useCanvas((ctx, width, height) => draw(ctx, width, height, 'platform'), deps);

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const [x, y] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const ppm = Math.min(w, h) / (2 * EXTENT);
    return vec2((x - w / 2) / ppm, (h / 2 - y) / ppm);
  };
  const pointer = (view: 'ground' | 'platform') => ({
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const p = at(e);
      const from = length2(p) > 2.8 ? scale2(p, 2.8 / length2(p)) : p;
      aim.current = { view, from, to: from };
      redraw();
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!aim.current) return;
      aim.current.to = at(e);
      redraw();
    },
    onPointerUp: () => {
      const a = aim.current;
      if (!a) return;
      aim.current = null;
      const pull = scale2(sub2(a.to, a.from), DRAG);
      const size = length2(pull);
      // A tap without a drag lets the ball go at rest in that frame.
      const v = size < 0.4 ? vec2() : size > V_MAX ? scale2(pull, V_MAX / size) : pull;
      // Ground launches are stored relative to the platform's angle now, so that a replay starts from the same place on it.
      const turnBack = view === 'ground' ? -angle.current : 0;
      const launch: Launch = { frame: view, s: { p: rotate2(a.from, turnBack), v: rotate2(v, turnBack) } };
      setOwn(launch);
      setPreset('own');
      restart('own', speed, launch);
      setRunning(true);
      redraw();
    },
    onPointerCancel: () => {
      aim.current = null;
    },
  });

  const side = omega > 0 ? 'right' : 'left';
  const usesSpeed = preset === 'friend' || preset === 'centre';

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={groundRef}
          className="h-[350px] w-full cursor-crosshair touch-none"
          role="img"
          aria-label={`Seen from the ground: the platform turns at ${fixed(omega, 2)} radians per second and the ball goes in a straight line. Drag to throw`}
          {...pointer('ground')}
        />
        <canvas
          ref={platformRef}
          className="h-[350px] w-full cursor-crosshair touch-none border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Seen from the platform: the platform is still, the trees go round, and the ball follows a curve. Drag to throw"
          {...pointer('platform')}
        />
      </div>
      <DemoControls>
        <OptionGroup options={PRESETS} value={preset} onValueChange={choose} aria-label="What to try" />
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.12 : 0.03)}
          onReset={() => {
            restart();
            setRunning(true);
            redraw();
          }}
          resetLabel={preset === 'stand' ? 'Stand again' : 'Throw again'}
          slow={slow}
          onSlow={setSlow}
        >
          {preset === 'stand' && (
            <ActionButton
              primary
              disabled={letGo}
              onClick={() => {
                const now = run.current!;
                const ground = fromRotating({ p: now.rotating.p, v: vec2() }, omega, angle.current);
                run.current = begin('own', { frame: 'ground', s: { p: rotate2(ground.p, -angle.current), v: rotate2(ground.v, -angle.current) } }, omega, angle.current);
                setLetGo(true);
                setRunning(true);
                redraw();
              }}
            >
              Take the friction away
            </ActionButton>
          )}
          <ToggleButton pressed={velocity} onPressedChange={setVelocity} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={forces} onPressedChange={setForces} tone="rose">
            Forces
          </ToggleButton>
          <ToggleButton pressed={overlay} onPressedChange={setOverlay} tone="teal">
            Simulate in the rotating frame
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Rotation of the platform"
            value={omega}
            displayValue={
              omega === 0 ? 'not turning' : `${fixed(omega, 2)} rad/s (${fixed((2 * Math.PI) / Math.abs(omega), 1)} s a turn, ${omega > 0 ? 'anticlockwise' : 'clockwise'})`
            }
            min={-1.5}
            max={1.5}
            step={0.05}
            onValueChange={(v) => {
              setOmega(v);
              restart(preset, speed, own, v);
              redraw();
            }}
          />
          <LabeledSlider
            label="Throwing speed, relative to the platform"
            value={speed}
            displayValue={`${fixed(speed, 1)} m/s`}
            min={1.5}
            max={V_MAX}
            step={0.1}
            disabled={!usesSpeed}
            onValueChange={(v) => {
              setSpeed(v);
              restart(preset, v);
              redraw();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(length2(r.ground.v), 4)} m/s`} label={r.standing ? 'speed, seen from the ground' : 'speed seen from the ground: constant'} tone={r.standing ? 'blue' : 'emerald'} />
          <DemoStat value={`${fixed(length2(seen.v), 4)} m/s`} label="speed seen from the platform" tone="blue" />
          <DemoStat value={`${fixed(length2(outward), 3)} N`} label={`centrifugal mω²r (${mass} kg at ${fixed(length2(seen.p), 2)} m), outward`} tone="rose" />
          <DemoStat value={`${fixed(length2(sideways), 3)} N`} label="Coriolis 2mωv, at right angles to v" tone="rose" />
          <DemoStat value={`${fixed(length2(sum) / mass, 3)} m/s²`} label="acceleration those forces predict on the platform" tone="teal" />
          <DemoStat value={`${fixed(length2(measured), 3)} m/s²`} label="acceleration read off the path drawn there" tone="purple" />
          {preset === 'friend' ? (
            <>
              <DemoStat value={omega === 0 ? '0.00 m' : `${fixed(FRIEND * Math.abs(predictedMiss.angle), 2)} m ${side}`} label="miss, round the rim, predicted" tone="teal" />
              <DemoStat
                value={Number.isFinite(r.miss) ? (Math.abs(r.miss) < 0.005 ? '0.00 m' : `${fixed(Math.abs(r.miss), 2)} m ${r.miss > 0 ? 'right' : 'left'}`) : '—'}
                label="miss, measured as the ball reaches the rim"
              />
            </>
          ) : preset === 'stand' && r.standing ? (
            <>
              <DemoStat value={`${fixed(length2(friction), 1)} N`} label="friction on the person’s shoes, inward (both views)" tone="rose" />
              <DemoStat value={`${fixed(length2(sum), 1)} N`} label="total on the platform, with the centrifugal force" tone="emerald" />
            </>
          ) : (
            <DemoStat value={`${fixed(r.gap, 6)} m`} label="largest gap between the two simulations so far" tone="teal" className="col-span-2" />
          )}
        </div>
        <DemoCallout>
          {preset === 'friend' && (
            <>
              {omega === 0
                ? 'The platform is not turning, and the throw is caught. Now turn it.'
                : `Aimed straight at the friend, the ball always misses to the thrower’s ${side}, however fast it is thrown. From the ground the reason is plain: the ball goes straight, and the friend has moved. `}
              {omega !== 0 &&
                `At this moment a person on the platform would have to say that a Coriolis force of ${fixed(length2(sideways), 2)} N is pushing it sideways. Turn the platform the other way and the push reverses.`}
            </>
          )}
          {preset === 'centre' && (
            <>
              From the ground, a straight line out from the middle. On the platform, the same ball swerves to the {side} in a widening curve, though
              nothing has touched it.
            </>
          )}
          {preset === 'rest' && (
            <>
              On the ground the ball does nothing at all. From the platform it circles at {fixed(length2(seen.v), 2)} m/s, so it needs a force towards the
              centre. The centrifugal force, {fixed(length2(outward), 2)} N, points the wrong way; but the Coriolis force is inward and exactly twice as
              large, {fixed(length2(sideways), 2)} N, leaving {fixed(length2(sideways) - length2(outward), 2)} N inward: just mω²r, what that circle needs.
            </>
          )}
          {preset === 'stand' &&
            (r.standing ? (
              <>
                The same friction, two stories. From the ground, the person goes round in a circle, and friction of {fixed(length2(friction), 0)} N supplies
                the centripetal force. From the platform, the person is not moving, so friction must be balancing something: the outward centrifugal
                force. What you feel as being flung outward is your own body trying to go straight.
              </>
            ) : (
              <>
                With the friction gone nothing holds the person in the circle. Seen from the ground they leave along the tangent, in a straight line; nothing threw
                them outward. Only on the platform does it look like being flung.
              </>
            ))}
          {preset === 'own' && (
            <>
              Drag in either picture to throw from there: in the left one your throw is relative to the ground, in the right one to the platform. Tap
              without dragging to let the ball go at rest, and see that “at rest” means two different things.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>ball and its path</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>real force</Key>
          <Key colour={INK.force} dashed>
            fictitious force, platform frame only
          </Key>
          <Key colour={INK.exact} dashed>
            simulated with the fictitious forces alone
          </Key>
        </Legend>
        <DemoNote>
          Metres, seconds, newtons; arrows are scaled to fit and the longest are cut short. Idealised: the ball slides without friction and without air resistance, and the
          ground beyond the rim (radius {R} m) is level with the platform and as slippery. The faint track in the left picture is the line the ball
          would paint on the platform. The overlay is stepped with RK4 every 1/240 s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
