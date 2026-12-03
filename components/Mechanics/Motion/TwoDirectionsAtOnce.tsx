'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  aimAtFallingTarget,
  bestAngle,
  bestAngleNoAir,
  flightTime,
  greatestHeight,
  projectileAcceleration,
  range,
  safetyParabola,
  simulateFall,
  simulateProjectile,
  stateAt,
  terminalSpeed,
  type Flight,
} from '@/lib/mechanics/kinematics';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, arrow, disc, drawCurve, label, pointerPos, useCanvas } from '../shared/canvas';
import {
  ComparisonTable,
  DEG,
  Key,
  Legend,
  PlaybackButtons,
  clamp,
  cursorLine,
  rangeAround,
  timeAxes,
  usePlayback,
  withUnit,
  type Box,
} from './shared';

/**
 * Projectile motion as two independent motions: steady sideways, constant
 * acceleration downwards. The reader drags the launch velocity and fires;
 * the ball carries its velocity (and components) and its acceleration. A
 * dropped ball, a falling target ("monkey and hunter"), a fan of launch
 * angles, a raised launch point and quadratic air drag are switches.
 */

type Companion = 'none' | 'drop' | 'monkey';

const G = G_EARTH;
const MAX_SPEED = 25; // m/s
const MAX_ANGLE = 85; // degrees
const FAN = [15, 30, 45, 60, 75];
const TARGET = { x: 30, y: 22 }; // m, where the target hangs before it is let go
const HIT_RADIUS = 0.4; // m
const WORLD = { left: -4, right: 84, top: 45 }; // m, the least the view must take in

const COMPANIONS: { value: Companion; label: string }[] = [
  { value: 'none', label: 'One ball' },
  { value: 'drop', label: 'Drop a second ball' },
  { value: 'monkey', label: 'A target that drops' },
];

interface View {
  scale: number;
  px: (x: number) => number;
  py: (y: number) => number;
  /** Pixels per m/s for velocity arrows. */
  arrowScale: number;
}

function makeView(width: number, height: number): View {
  const ground = height - 26;
  const scale = Math.min(width / (WORLD.right - WORLD.left), (ground - 8) / WORLD.top);
  return {
    scale,
    px: (x) => (x - WORLD.left) * scale,
    py: (y) => ground - y * scale,
    arrowScale: width < 500 ? 3 : 4,
  };
}

function pathPoints(flight: Flight, upTo = Infinity): [number, number][] {
  const stride = Math.max(1, Math.round(flight.states.length / 240));
  const out: [number, number][] = [];
  for (let i = 0; i < flight.states.length && i * flight.dt <= upTo; i += stride) out.push([flight.states[i][0], flight.states[i][1]]);
  const end = stateAt(flight, Math.min(upTo, flight.duration));
  out.push([end[0], end[1]]);
  return out;
}

function strokePath(ctx: CanvasRenderingContext2D, view: View, points: [number, number][], colour: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(view.px(x), view.py(y)) : ctx.moveTo(view.px(x), view.py(y))));
  ctx.stroke();
  ctx.restore();
}

export function TwoDirectionsAtOnce() {
  const [speed, setSpeed] = useState(20);
  const [angleDeg, setAngleDeg] = useState(45);
  const [height, setHeight] = useState(0);
  const [air, setAir] = useState(false);
  const [dragPerMass, setDragPerMass] = useState(0.02);
  const [companion, setCompanion] = useState<Companion>('none');
  const [showFan, setShowFan] = useState(true);
  const [showVelocity, setShowVelocity] = useState(true);
  const [showComponents, setShowComponents] = useState(true);
  const [showAcceleration, setShowAcceleration] = useState(true);
  const [aiming, setAiming] = useState(false);
  const grab = useRef<'ball' | 'tip' | null>(null);

  const drag = air ? dragPerMass : 0;
  const angle = angleDeg * DEG;

  const flight = useMemo(() => simulateProjectile({ speed, angle, height, g: G, dragPerMass: drag }), [speed, angle, height, drag]);
  const fan = useMemo(
    () => FAN.map((degrees) => ({ degrees, flight: simulateProjectile({ speed, angle: degrees * DEG, height, g: G, dragPerMass: drag }, 0.01) })),
    [speed, height, drag],
  );
  const best = useMemo(() => bestAngle({ speed, height, g: G, dragPerMass: drag }) / DEG, [speed, height, drag]);
  const bestInVacuum = bestAngleNoAir(speed, G, height) / DEG;
  const bestFlight = useMemo(
    () => simulateProjectile({ speed, angle: best * DEG, height, g: G, dragPerMass: drag }, 0.01),
    [speed, best, height, drag],
  );

  // The second body: a ball dropped from the launch point, or a target let go at the instant of firing.
  const other = useMemo(() => {
    if (companion === 'drop') return simulateFall({ height, g: G, dragPerMass: drag });
    if (companion === 'monkey') return simulateFall({ height: TARGET.y, g: G, dragPerMass: drag });
    return null;
  }, [companion, height, drag]);
  const otherX = companion === 'monkey' ? TARGET.x : 0;
  const meeting = aimAtFallingTarget(speed, height, TARGET.x, TARGET.y, G);
  const closest = useMemo(() => {
    if (companion !== 'monkey' || !other) return null;
    let distance = Infinity;
    let time = 0;
    const end = Math.min(flight.duration, other.duration);
    const apart = (s: number) => {
      const ball = stateAt(flight, s);
      return Math.hypot(ball[0] - TARGET.x, ball[1] - stateAt(other, s)[0]);
    };
    const scan = (from: number, to: number, step: number) => {
      for (let s = Math.max(0, from); s <= Math.min(end, to); s += step) {
        const d = apart(s);
        if (d < distance) {
          distance = d;
          time = s;
        }
      }
    };
    // A coarse pass over the whole flight, then a fine one around the closest moment.
    scan(0, end, flight.dt);
    scan(time - flight.dt, time + flight.dt, flight.dt / 100);
    return { distance, time, hit: distance < HIT_RADIUS };
  }, [companion, other, flight]);

  const duration = closest?.hit ? closest.time : other && companion === 'drop' ? Math.max(flight.duration, other.duration) : flight.duration;
  const playback = usePlayback(duration, 1.2);
  const { t } = playback;
  const [x, y, vx, vy] = stateAt(flight, t);
  const flying = t < flight.duration;
  const otherY = other ? stateAt(other, t)[0] : 0;
  const [ax, ay] = projectileAcceleration(vx, vy, G, drag);

  const mainRef = useCanvas(
    (ctx, width, canvasHeight) => {
      const view = makeView(width, canvasHeight);
      const { px, py, arrowScale } = view;

      // Ground, distance marks and the launch platform.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, py(0));
      ctx.lineTo(width, py(0));
      ctx.stroke();
      ctx.lineWidth = 1;
      for (let m = 0; px(m) < width - 14; m += 10) {
        ctx.beginPath();
        ctx.moveTo(px(m), py(0));
        ctx.lineTo(px(m), py(0) + 5);
        ctx.stroke();
        label(ctx, m === 0 ? '0 m' : `${m}`, px(m), py(0) + 15, INK.dim, 'center');
      }
      if (height > 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.fillRect(px(WORLD.left), py(height), px(0) - px(WORLD.left), py(0) - py(height));
      }

      // Every path at this speed lies under the parabola of safety (no air only).
      if (showFan && drag === 0) {
        const edge: [number, number][] = [];
        const reach = range(speed, bestInVacuum * DEG, G, height);
        for (let i = 0; i <= 80; i++) edge.push([(reach * i) / 80, safetyParabola(speed, G, (reach * i) / 80, height)]);
        strokePath(ctx, view, edge, 'rgba(45, 212, 191, 0.45)', 1, [2, 5]);
      }
      if (showFan) {
        for (const member of fan) {
          const bright = member.degrees === 45;
          strokePath(ctx, view, pathPoints(member.flight), bright ? 'rgba(226, 232, 240, 0.6)' : 'rgba(148, 163, 184, 0.4)', bright ? 1.5 : 1);
          let top = member.flight.states[0];
          for (const state of member.flight.states) if (state[1] > top[1]) top = state;
          label(ctx, `${member.degrees}°`, px(top[0]), py(top[1]) - 9, bright ? INK.text : INK.dim, 'center');
        }
        strokePath(ctx, view, pathPoints(bestFlight), INK.exact, 1.5, [6, 4]);
        label(ctx, `best ${fixed(best, 1)}°`, px(bestFlight.range), py(0) - 10, INK.exact, px(bestFlight.range) > width - 70 ? 'right' : 'center');
      }

      // The path the present settings give (faint), and the part flown so far.
      strokePath(ctx, view, pathPoints(flight), INK.bodySoft, 2);
      strokePath(ctx, view, pathPoints(flight, t), INK.body, 2.5);
      for (let s = 0.25; s <= Math.min(t, flight.duration) + 1e-9; s += 0.25) {
        const [sx, sy] = stateAt(flight, s);
        disc(ctx, px(sx), py(sy), 2.5, INK.body);
      }

      // The second body.
      if (companion === 'monkey' && other) {
        ctx.save();
        ctx.strokeStyle = INK.muted;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(px(0), py(height));
        ctx.lineTo(px(TARGET.x), py(TARGET.y));
        ctx.stroke();
        ctx.strokeStyle = INK.other;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(px(TARGET.x), py(TARGET.y));
        ctx.lineTo(px(TARGET.x), py(otherY));
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = INK.other;
        ctx.beginPath();
        ctx.arc(px(TARGET.x), py(TARGET.y), 6, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, 'line of sight', px(TARGET.x * 0.5) + 6, py(height + (TARGET.y - height) * 0.5) + 10, INK.dim);
      }
      if (other) {
        if (companion === 'drop') {
          ctx.save();
          ctx.strokeStyle = INK.other;
          ctx.globalAlpha = 0.5;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(px(0), py(otherY));
          ctx.lineTo(px(x), py(otherY));
          ctx.stroke();
          ctx.restore();
        }
        disc(ctx, px(otherX), py(otherY), 6, INK.other);
        if (closest?.hit && t >= closest.time) {
          ctx.strokeStyle = INK.conserved;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px(x), py(y), 13, 0, 2 * Math.PI);
          ctx.stroke();
          label(ctx, 'hit', px(x) + 18, py(y), INK.conserved);
        }
      }

      // The ball, with its vectors.
      const bx = px(x);
      const by = py(y);
      if (t === 0 || aiming) {
        // Before launch: the launch velocity as a draggable arrow.
        const dx = speed * Math.cos(angle) * arrowScale;
        const dy = -speed * Math.sin(angle) * arrowScale;
        arrow(ctx, bx, by, dx, dy, INK.velocity, 3);
        disc(ctx, bx + dx, by + dy, 5, 'rgba(56, 189, 248, 0.35)');
        label(ctx, `${fixed(speed, 1)} m/s at ${fixed(angleDeg, 1)}°`, bx + dx + 10, by + dy - 8, INK.velocity);
      } else {
        // In flight: the launch arrow stays at the launch point, faint, so there is always something to drag.
        const lx = px(0);
        const ly = py(height);
        ctx.save();
        ctx.globalAlpha = 0.4;
        arrow(ctx, lx, ly, speed * Math.cos(angle) * arrowScale, -speed * Math.sin(angle) * arrowScale, INK.velocity, 2);
        ctx.restore();
      }
      if (!(t === 0 || aiming) && flying) {
        if (showComponents) {
          arrow(ctx, bx, by, vx * arrowScale, 0, INK.velocity, 1.25);
          arrow(ctx, bx, by, 0, -vy * arrowScale, INK.velocity, 1.25);
        }
        if (showVelocity) arrow(ctx, bx, by, vx * arrowScale, -vy * arrowScale, INK.velocity, 2.5);
        if (showAcceleration) arrow(ctx, bx, by, ax * 3, -ay * 3, INK.acceleration, 2.5);
      }
      disc(ctx, bx, by, 6.5, INK.body);
      if (t === 0 && !aiming) label(ctx, 'drag the arrow, or pull back from the ball, and let go', 10, 14, INK.dim);
    },
    [flight, fan, bestFlight, best, t, other, companion, closest, showFan, showVelocity, showComponents, showAcceleration, aiming, height, drag, speed, angleDeg],
  );

  // --- the two directions, each against time --------------------------------------------

  const graphs = useMemo(() => {
    const stride = Math.max(1, Math.round(flight.states.length / 240));
    const xs: [number, number][] = [];
    const ys: [number, number][] = [];
    for (let i = 0; i < flight.states.length; i += stride) {
      xs.push([i * flight.dt, flight.states[i][0]]);
      ys.push([i * flight.dt, flight.states[i][1]]);
    }
    xs.push([flight.duration, flight.final[0]]);
    ys.push([flight.duration, flight.final[1]]);
    const others: [number, number][] = [];
    if (other) {
      const step = Math.max(1, Math.round(other.states.length / 240));
      for (let i = 0; i < other.states.length; i += step) others.push([i * other.dt, other.states[i][0]]);
      others.push([other.duration, other.final[0]]);
    }
    return { xs, ys, others };
  }, [flight, other]);

  const graphRef = useCanvas(
    (ctx, width, canvasHeight) => {
      const stacked = canvasHeight > 260;
      const xBox: Box = stacked ? { x: 0, y: 0, w: width, h: canvasHeight / 2 } : { x: 0, y: 0, w: width / 2, h: canvasHeight };
      const yBox: Box = stacked
        ? { x: 0, y: canvasHeight / 2, w: width, h: canvasHeight / 2 }
        : { x: width / 2, y: 0, w: width / 2, h: canvasHeight };
      const tRange: [number, number] = [0, Math.max(duration, flight.duration, 0.1)];
      const xPlot = timeAxes(ctx, width, canvasHeight, xBox, tRange, rangeAround([flight.range], 1, false), 'horizontal position x (m)', INK.body, 'time t (s)');
      if (drag > 0) {
        drawCurve(
          ctx,
          xPlot,
          [
            [0, 0],
            [flight.duration, speed * Math.cos(angle) * flight.duration],
          ],
          INK.exact,
          1.25,
          [5, 4],
        );
      }
      drawCurve(ctx, xPlot, graphs.xs, INK.body, 2.5);
      cursorLine(ctx, xPlot, t);
      disc(ctx, xPlot.x(Math.min(t, flight.duration)), xPlot.y(x), 4, INK.body);
      label(ctx, drag > 0 ? 'bends: the air slows it' : 'a straight line', xPlot.left + xPlot.width - 4, xPlot.top + xPlot.height - 10, INK.dim, 'right');

      const top = Math.max(flight.apex, companion === 'monkey' ? TARGET.y : 0);
      const yPlot = timeAxes(ctx, width, canvasHeight, yBox, tRange, rangeAround([top], 1, false), 'height y (m)', INK.body, 'time t (s)');
      if (graphs.others.length) drawCurve(ctx, yPlot, graphs.others, INK.other, 4.5);
      drawCurve(ctx, yPlot, graphs.ys, INK.body, 2.5);
      cursorLine(ctx, yPlot, t);
      disc(ctx, yPlot.x(Math.min(t, flight.duration)), yPlot.y(y), 4, INK.body);
      label(ctx, drag > 0 ? 'no longer a parabola' : 'a parabola', yPlot.left + yPlot.width - 4, yPlot.top + 10, INK.dim, 'right');
    },
    [flight, graphs, t, duration, drag, companion, speed, angle],
  );

  // --- pointer: set the launch velocity ---------------------------------------------------

  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const view = makeView(canvas.clientWidth, canvas.clientHeight);
    const [mx, my] = pointerPos(e);
    const bx = view.px(0);
    const by = view.py(height);
    if (e.type === 'pointerdown') {
      const tipX = bx + speed * Math.cos(angle) * view.arrowScale;
      const tipY = by - speed * Math.sin(angle) * view.arrowScale;
      const toBall = Math.hypot(mx - bx, my - by);
      const toTip = Math.hypot(mx - tipX, my - tipY);
      grab.current = toTip <= toBall ? 'tip' : 'ball';
      canvas.setPointerCapture(e.pointerId);
      setAiming(true);
      playback.reset();
      if (grab.current === 'ball') return;
    }
    if (!grab.current) return;
    // Dragging the tip sets the velocity directly; pulling back from the ball sets its opposite, like a catapult.
    const sign = grab.current === 'tip' ? 1 : -1;
    const dx = (sign * (mx - bx)) / view.arrowScale;
    const dy = (sign * (by - my)) / view.arrowScale;
    if (Math.hypot(dx, dy) < 0.5) return;
    setSpeed(Number(clamp(Math.hypot(dx, dy), 1, MAX_SPEED).toFixed(1)));
    setAngleDeg(Number(clamp(Math.atan2(dy, Math.max(dx, 1e-9)) / DEG, 0, MAX_ANGLE).toFixed(1)));
  };

  const release = () => {
    if (!grab.current) return;
    grab.current = null;
    setAiming(false);
    playback.restart();
  };

  const change = (set: (value: number) => void) => (value: number) => {
    set(value);
    playback.restart();
  };

  const chooseCompanion = (next: Companion) => {
    setCompanion(next);
    if (next === 'drop') {
      setAngleDeg(0);
      if (height < 5) setHeight(10);
    } else if (next === 'monkey') {
      setAngleDeg(aimAtFallingTarget(speed, height, TARGET.x, TARGET.y, G).angle / DEG);
    }
    playback.restart();
  };

  const level = height === 0;
  const rows = [
    {
      key: 'time',
      what: 'time of flight',
      formula: level ? (
        <>
          2v<sub>0</sub> sin θ / g
        </>
      ) : (
        <>
          (v<sub>y</sub> + √(v<sub>y</sub>
          <sup>2</sup> + 2gh)) / g
        </>
      ),
      predicted: withUnit(flightTime(speed, angle, G, height), 4, 's'),
      measured: withUnit(flight.duration, 4, 's'),
    },
    {
      key: 'range',
      what: 'range',
      formula: level ? (
        <>
          v<sub>0</sub>
          <sup>2</sup> sin 2θ / g
        </>
      ) : (
        <>
          v<sub>0</sub> cos θ × time of flight
        </>
      ),
      predicted: withUnit(range(speed, angle, G, height), 4, 'm'),
      measured: withUnit(flight.range, 4, 'm'),
    },
    {
      key: 'height',
      what: 'greatest height',
      formula: level ? (
        <>
          (v<sub>0</sub> sin θ)<sup>2</sup> / 2g
        </>
      ) : (
        <>
          h + (v<sub>0</sub> sin θ)<sup>2</sup> / 2g
        </>
      ),
      predicted: withUnit(greatestHeight(speed, angle, G, height), 4, 'm'),
      measured: withUnit(flight.apex, 4, 'm'),
    },
  ];

  const landingAngle = Math.atan2(-flight.final[3], flight.final[2]) / DEG;
  const aimed = Math.abs(angleDeg - meeting.angle / DEG) < 0.06;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[380px] w-full cursor-crosshair touch-none sm:h-[440px]"
          role="img"
          aria-label={`A ball launched at ${fixed(speed, 1)} metres per second, ${fixed(angleDeg, 1)} degrees above the horizontal, from a height of ${height} metres${air ? ', with air resistance' : ''}. Drag the velocity arrow to aim and let go to fire; the sliders below do the same.`}
          onPointerDown={aim}
          onPointerMove={aim}
          onPointerUp={release}
          onPointerCancel={release}
        />
        <canvas
          ref={graphRef}
          className="h-[340px] w-full sm:h-[200px]"
          role="img"
          aria-label="Two graphs against time: the ball’s horizontal position, a straight line when there is no air, and its height, a parabola when there is no air"
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <PlaybackButtons playback={playback} startLabel="Fire" />
          <ActionButton
            onClick={() => {
              setAngleDeg(Number(best.toFixed(1)));
              playback.restart();
            }}
          >
            Use the best angle
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={COMPANIONS} value={companion} onValueChange={chooseCompanion} aria-label="A second body" />
          {companion === 'monkey' && (
            <ActionButton
              onClick={() => {
                setAngleDeg(meeting.angle / DEG);
                playback.restart();
              }}
            >
              Aim straight at the target
            </ActionButton>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={showComponents} onPressedChange={setShowComponents} tone="blue">
            Its two components
          </ToggleButton>
          <ToggleButton pressed={showAcceleration} onPressedChange={setShowAcceleration} tone="violet">
            Acceleration
          </ToggleButton>
          <ToggleButton pressed={showFan} onPressedChange={setShowFan}>
            Fan of angles
          </ToggleButton>
          <ToggleButton
            pressed={air}
            onPressedChange={(on) => {
              setAir(on);
              playback.restart();
            }}
          >
            Air resistance
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Launch speed v_0"
            value={speed}
            displayValue={withUnit(speed, 1, 'm/s')}
            min={1}
            max={MAX_SPEED}
            step={0.5}
            onValueChange={change(setSpeed)}
            tone="blue"
          />
          <LabeledSlider
            label="Launch angle θ"
            value={Number(angleDeg.toFixed(1))}
            displayValue={`${fixed(angleDeg, 1)}°`}
            min={0}
            max={MAX_ANGLE}
            step={1}
            onValueChange={change(setAngleDeg)}
            tone="blue"
          />
          <LabeledSlider
            label="Launch height h"
            value={height}
            displayValue={withUnit(height, 0, 'm')}
            min={0}
            max={15}
            step={1}
            onValueChange={change(setHeight)}
          />
          <LabeledSlider
            label="Drag strength k/m"
            value={dragPerMass}
            displayValue={
              air ? `${fixed(dragPerMass, 3)} per m (terminal speed ${fixed(terminalSpeed(1, G, dragPerMass), 1)} m/s)` : 'air is off'
            }
            min={0.001}
            max={0.06}
            step={0.001}
            onValueChange={change(setDragPerMass)}
            disabled={!air}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withUnit(vx, 3, 'm/s')} label={drag > 0 ? 'horizontal velocity now: the air wears it down' : 'horizontal velocity now: it never changes'} tone="blue" />
          <DemoStat value={withUnit(vy, 3, 'm/s')} label="vertical velocity now" tone="blue" />
          <DemoStat value={`${fixed(ax, 2)}, ${fixed(ay, 2)} m/s²`} label="acceleration now (across, up)" tone="violet" />
          <DemoStat value={withUnit(t, 2, 's')} label="time since launch" />
          <DemoStat value={`${fixed(bestInVacuum, 2)}°`} label="best angle with no air: arctan(v_0 / √(v_0² + 2gh))" tone="teal" />
          <DemoStat value={`${fixed(best, 2)}°`} label={drag > 0 ? 'best angle in this air, found by simulation' : 'best angle found by simulation'} tone="teal" />
          <DemoStat value={withUnit(bestFlight.range, 2, 'm')} label="range at the best angle" tone="teal" />
          <DemoStat value={`${fixed(landingAngle, 1)}°`} label={`angle below the horizontal at landing (launched at ${fixed(angleDeg, 1)}°)`} tone="orange" />
        </div>

        <ComparisonTable
          rows={rows}
          caption={air ? 'The no-air formulas beside the simulated flight in air' : 'The projectile formulas beside the simulated flight'}
        />

        {companion === 'drop' && other && (
          <DemoCallout tone="emerald">
            The fired ball lands after {fixed(flight.duration, 4)} s and the dropped ball after {fixed(other.duration, 4)} s
            {Math.abs(flight.duration - other.duration) < 5e-5 ? (
              <>
                : together. Fired horizontally, the ball starts with no vertical velocity, exactly like the dropped
                one, and its sideways speed makes no difference to how it falls. Change the speed: the landing time does
                not move. The dotted line shows the two balls level all the way down.
              </>
            ) : drag > 0 && angleDeg === 0 ? (
              <>
                , {fixed(Math.abs(flight.duration - other.duration), 4)} s apart. Air breaks the independence: drag
                depends on the total speed, so the fast-moving ball feels more of it in the vertical direction too.
              </>
            ) : (
              <>
                , {fixed(Math.abs(flight.duration - other.duration), 4)} s apart, because the fired ball was given
                some vertical velocity. Set the angle to 0° to fire it horizontally.
              </>
            )}
          </DemoCallout>
        )}
        {companion === 'monkey' && closest && (
          <DemoCallout tone="emerald">
            {drag > 0 ? (
              <>
                With air on, the ball and the target are slowed differently and the trick no longer works exactly: the
                closest they come is {fixed(closest.distance, 2)} m.
              </>
            ) : !aimed ? (
              <>
                The ball passes {fixed(closest.distance, 2)} m from the target at its closest. Press “Aim straight at the
                target”, as if the target were not going to move.
              </>
            ) : meeting.height < 0 ? (
              <>
                Aimed straight at the target, but too slow: the two would meet {fixed(-meeting.height, 1)} m below the
                ground. Raise the speed.
              </>
            ) : (
              <>
                Aimed straight at the target, the ball hits it: closest approach {fixed(closest.distance, 3)} m, after{' '}
                {fixed(closest.time, 3)} s (predicted: distance ÷ v<sub>0</sub> = {fixed(meeting.time, 3)} s),{' '}
                {fixed(meeting.height, 2)} m above the ground. Gravity pulls the ball below its line of sight by ½gt
                <sup>2</sup>, and pulls the target down by exactly the same amount. Change the speed and fire again: it
                always hits, only sooner or later.
              </>
            )}
          </DemoCallout>
        )}
        <DemoCallout>
          {drag > 0 ? (
            <>
              In air the range is {fixed(flight.range, 1)} m, where the no-air formula says{' '}
              {fixed(range(speed, angle, G, height), 1)} m. The path is no longer a parabola: it comes down at{' '}
              {fixed(landingAngle, 1)}°, steeper than it went up, and the acceleration arrow tilts backwards because drag
              points against the velocity. The best angle drops to {fixed(best, 1)}°.
            </>
          ) : (
            <>
              The acceleration arrow never changes: {fixed(G, 2)} m/s² straight down, at the top of the path as much as
              anywhere. So the horizontal part of the velocity stays at {fixed(speed * Math.cos(angle), 2)} m/s while the
              vertical part falls steadily.{' '}
              {level
                ? 'In the fan, 45° reaches furthest, and 30° and 60° land in the same place, as do 15° and 75°.'
                : `From ${height} m up, the best angle is ${fixed(bestInVacuum, 1)}°, below 45°: a flatter throw makes better use of the extra time in the air.`}
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>the ball and its path (a dot every 0.25 s)</Key>
          <Key colour={INK.velocity}>velocity and its components</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.other}>the second ball or target</Key>
          <Key colour={INK.exact} dashed>
            best angle; envelope of all paths
          </Key>
        </Legend>
        <DemoNote>
          Distances in metres, g = 9.81 m/s². The ball is a point: no spin, no lift, level ground. With air on, drag is
          k v² against the velocity. A drag strength k/m of 0.02 per metre is roughly a tennis ball (58 g, 6.7 cm
          across, drag coefficient about 0.55); 0.0014 is a 4 cm steel ball; 0.06 is something much lighter for its
          size. Stepped with fourth-order Runge–Kutta at 0.0025 s, with the landing instant found inside the last step;
          with no air this is exact up to rounding, which is why the two columns of the table agree.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
