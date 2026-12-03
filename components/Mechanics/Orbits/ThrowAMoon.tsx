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
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  EARTH_RADIUS_KM,
  GM_EARTH,
  MOON_DISTANCE_KM,
  centralAcceleration,
  circularSpeed,
  conicPoints,
  effectivePotential,
  escapeSpeed,
  newOrbitClock,
  orbitAngularMomentum,
  orbitElements,
  orbitEnergy,
  orbitStep,
  powerForce,
  symplecticStep,
  tickOrbitClock,
  turningPoints,
  type CentralForce,
  type OrbitClock,
  type OrbitKind,
} from '@/lib/mechanics/orbits';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import {
  DEG,
  Key,
  Legend,
  ORBIT_INK,
  SimButtons,
  type View,
  clamp,
  drawSignedBars,
  line,
  namedArrow,
  strokePath,
  toX,
  toY,
  useRedraw,
} from './shared';

/**
 * Newton's cannon. A ball is thrown sideways from high above the Earth and
 * followed with a fourth-order symplectic stepper (`symplecticStep`), in
 * kilometres and seconds. The exponent of the force law can be changed; the
 * pull at the launch point is kept the same. Energies are per kilogram of
 * ball (1 km²/s² = 1 MJ/kg), so for a 1 kg ball they are simply megajoules.
 */

type Place = 'mountain' | 'leo' | 'moon';
const PLACES: { value: Place; label: string; r: number }[] = [
  { value: 'mountain', label: 'A mountain 1,600 km high', r: EARTH_RADIUS_KM + 1600 },
  { value: 'leo', label: '300 km up', r: EARTH_RADIUS_KM + 300 },
  { value: 'moon', label: 'The Moon’s distance', r: MOON_DISTANCE_KM },
];

type ShotKind = OrbitKind | 'lands' | 'other';
const KIND_NAMES: Record<ShotKind, string> = {
  lands: 'falls back to the Earth',
  circle: 'a circle',
  ellipse: 'an ellipse',
  parabola: 'a parabola (escape)',
  hyperbola: 'a hyperbola (escape)',
  other: 'a rosette that never closes',
};

const MAX_FACTOR = 1.7;
const ARROW_PX = 95; // launch arrow, pixels per circular speed
const SHOTS_KEPT = 8;

interface Shot {
  points: Vec2[];
  kind: ShotKind;
}

interface Flight extends Shot {
  q: number[];
  v: number[];
  h: number;
  force: CentralForce;
  clock: OrbitClock;
  status: 'flying' | 'landed' | 'gone';
  startEnergy: number;
  launchedLow: boolean;
  inner: number;
  outer: number;
  eccentricity: number;
  predictedPeriod: number;
  /** Range round the ground, km, once landed. */
  range: number;
  /** The predicted conic, for an inverse-square pull. */
  conic: Vec2[];
}

function launch(r0: number, n: number, factor: number, angle: number): Flight {
  const force = powerForce(GM_EARTH, n, r0);
  const speed = factor * circularSpeed(force, r0);
  const q = [0, r0];
  const v = [speed * Math.cos(angle), speed * Math.sin(angle)];
  const el = orbitElements(GM_EARTH, q, v);
  const energy = orbitEnergy(force, q, v).total;
  const L = orbitAngularMomentum(q, v);
  const free = Math.abs(energy) < 1e-9 * Math.abs(force.potential(r0)) || energy > 0;
  const turning = turningPoints(force, free ? 1e-9 * Math.abs(force.potential(r0)) : energy, L, r0);
  const comesDown = turning.inner < EARTH_RADIUS_KM && (!free || v[1] < 0);
  let kind: ShotKind = n === 2 ? el.kind : free ? 'hyperbola' : Math.abs(turning.outer / turning.inner - 1) < 1e-6 ? 'circle' : 'other';
  if (comesDown) kind = 'lands';
  return {
    points: [vec2(0, r0)],
    kind,
    q,
    v,
    h: orbitStep(GM_EARTH, Math.max(turning.inner, EARTH_RADIUS_KM), 900),
    force,
    clock: newOrbitClock(q, v),
    status: 'flying',
    startEnergy: energy,
    launchedLow: angle === 0 && factor > 1,
    inner: turning.inner,
    outer: free ? Infinity : turning.outer,
    eccentricity: el.eccentricity,
    predictedPeriod: n === 2 ? el.period : Infinity,
    range: 0,
    conic: n === 2 ? conicPoints(el, 60 * r0, 400) : [],
  };
}

/** Advance by one step; stop at the ground, or far away. */
function advance(f: Flight, r0: number): void {
  symplecticStep(centralAcceleration(f.force), f.q, f.v, f.h);
  tickOrbitClock(f.clock, f.q, f.v, f.h);
  const r = Math.hypot(f.q[0], f.q[1]);
  if (r < EARTH_RADIUS_KM) {
    f.status = 'landed';
    f.range = Math.abs(f.clock.angle) * EARTH_RADIUS_KM;
    f.q[0] *= EARTH_RADIUS_KM / r;
    f.q[1] *= EARTH_RADIUS_KM / r;
  } else if (r > 90 * r0) {
    f.status = 'gone';
  }
  const last = f.points[f.points.length - 1];
  if (f.status !== 'flying' || Math.hypot(f.q[0] - last.x, f.q[1] - last.y) > 0.015 * r) {
    f.points.push(vec2(f.q[0], f.q[1]));
    if (f.points.length > 3500) f.points.splice(0, 500);
  }
}

function duration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 3 * 3600) return `${fixed(seconds / 60, 2)} min`;
  if (seconds < 3 * 86400) return `${fixed(seconds / 3600, 3)} h`;
  return `${fixed(seconds / 86400, 3)} days`;
}

const thousands = (km: number) => (Number.isFinite(km) ? Math.round(km).toLocaleString('en-GB') : '—');

export function ThrowAMoon() {
  const [place, setPlace] = useState<Place>('mountain');
  const [factor, setFactor] = useState(1.18);
  const [angleDeg, setAngleDeg] = useState(0);
  const [anyAngle, setAnyAngle] = useState(false);
  const [n, setN] = useState(2);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [showVelocity, setShowVelocity] = useState(true);
  const [showGravity, setShowGravity] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);
  const [tick, redraw] = useRedraw();

  const r0 = PLACES.find((p) => p.value === place)!.r;
  const force = useMemo(() => powerForce(GM_EARTH, n, r0), [n, r0]);
  const vCircle = circularSpeed(force, r0);
  const vEscape = escapeSpeed(force, r0);
  const escapeFactor = vEscape / vCircle;

  const flight = useRef<Flight | null>(null);
  if (!flight.current) flight.current = launch(r0, n, factor, 0);
  const shots = useRef<Shot[]>([]);
  const viewRadius = useRef(1.5 * r0);
  const farthest = useRef(r0);
  const carry = useRef(0);
  const aiming = useRef(false);

  const fire = (f = factor, a = angleDeg, keep = true, at = r0, exponent = n) => {
    const old = flight.current;
    if (keep && old && old.points.length > 2) shots.current = [...shots.current.slice(-(SHOTS_KEPT - 1)), { points: old.points, kind: old.kind }];
    if (!keep) shots.current = [];
    flight.current = launch(at, exponent, f, a * DEG);
    farthest.current = at;
    if (!keep) viewRadius.current = 1.5 * at;
    carry.current = 0;
    setRunning(true);
    redraw();
  };

  const circleTime = (2 * Math.PI * r0) / vCircle;
  const run = (dt: number) => {
    const f = flight.current!;
    if (f.status === 'flying') {
      // A circular lap takes 9 s on screen; longer orbits are played a little faster.
      const pace = clamp(f.predictedPeriod / 14, circleTime / 9, circleTime / 2.5);
      carry.current += (dt * rate * (Number.isFinite(pace) ? pace : circleTime / 4)) / f.h;
      let guard = 0;
      while (carry.current >= 1 && f.status === 'flying' && guard++ < 6000) {
        carry.current -= 1;
        advance(f, r0);
      }
      if (guard >= 6000) carry.current = 0;
      farthest.current = Math.max(farthest.current, f.clock.farthest);
    }
    const target = clamp(farthest.current * 1.15, 1.5 * r0, 42 * r0);
    viewRadius.current += (target - viewRadius.current) * Math.min(1, dt * 2.5);
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!aiming.current) run(dt);
  }, running);

  const f = flight.current;
  const [x, y] = f.q;
  const r = Math.hypot(x, y);
  const speed = Math.hypot(f.v[0], f.v[1]);
  const energy = orbitEnergy(f.force, f.q, f.v);
  const L = Math.abs(orbitAngularMomentum(f.q, f.v));
  const depth = Math.abs(force.potential(r0)); // the energy scale of the picture, MJ/kg
  const decimals = depth > 10 ? 4 : 6;
  const periapses = f.clock.periapses;
  const apsidal =
    periapses.length >= 2
      ? Math.abs(periapses[periapses.length - 1].angle - periapses[periapses.length - 2].angle)
      : periapses.length === 1 && f.launchedLow
        ? Math.abs(periapses[0].angle)
        : NaN;
  const showApsidal = f.kind === 'ellipse' || f.kind === 'other';

  const makeView = (width: number, height: number): View => ({
    cx: width / 2,
    cy: height / 2,
    scale: Math.min(width, height) / 2 / viewRadius.current,
  });

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height);
      const top = { x: view.cx, y: view.cy - r0 * view.scale };
      const R = Math.max(2, EARTH_RADIUS_KM * view.scale);

      // The Earth, with its mountain.
      if (place !== 'moon') {
        const half = 0.06 + 0.18 * (r0 / EARTH_RADIUS_KM - 1);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(view.cx - R * Math.sin(half), view.cy - R * Math.cos(half));
        ctx.lineTo(top.x, top.y + 2);
        ctx.lineTo(view.cx + R * Math.sin(half), view.cy - R * Math.cos(half));
        ctx.closePath();
        ctx.fill();
      }
      const shade = ctx.createRadialGradient(view.cx - R * 0.3, view.cy - R * 0.3, R * 0.1, view.cx, view.cy, R);
      shade.addColorStop(0, '#3b82f6');
      shade.addColorStop(1, '#1e3a8a');
      disc(ctx, view.cx, view.cy, R, '#1e3a8a');
      ctx.fillStyle = shade;
      ctx.fill();
      if (R > 30) label(ctx, 'Earth', view.cx, view.cy + R * 0.45, INK.text, 'center');
      else label(ctx, 'Earth', view.cx + R + 6, view.cy + R + 6, INK.dim);

      for (const shot of shots.current) {
        ctx.globalAlpha = 0.45;
        strokePath(ctx, view, shot.points, ORBIT_INK[shot.kind], 1.25);
        ctx.globalAlpha = 1;
      }
      if (showPrediction && f.conic.length) {
        ctx.globalAlpha = 0.7;
        strokePath(ctx, view, f.conic, INK.exact, 1.25, [6, 5]);
        ctx.globalAlpha = 1;
      }
      strokePath(ctx, view, [...f.points, vec2(x, y)], ORBIT_INK[f.kind], 2.25);

      // The launch arrow stays at the top of the mountain, to be dragged.
      const dx = factor * ARROW_PX * Math.cos(angleDeg * DEG);
      const dy = -factor * ARROW_PX * Math.sin(angleDeg * DEG);
      ctx.globalAlpha = aiming.current ? 1 : 0.55;
      arrow(ctx, top.x, top.y, dx, dy, INK.velocity, aiming.current ? 3 : 2);
      disc(ctx, top.x + dx, top.y + dy, 8, 'rgba(56, 189, 248, 0.3)');
      ctx.globalAlpha = 1;
      if (aiming.current) {
        const text = `${fixed(factor * vCircle, 2)} km/s`;
        label(ctx, text, top.x + dx, top.y + dy - 16, INK.velocity, 'center');
        // The straight line the ball would follow with no gravity.
        line(ctx, top.x, top.y, top.x + dx * 8, top.y + dy * 8, INK.muted, 1, [2, 6]);
      }

      const bx = toX(view, vec2(x, y));
      const by = toY(view, vec2(x, y));
      if (f.status !== 'landed') {
        if (showGravity) {
          const g = (70 * f.force.pull(r)) / force.pull(r0);
          namedArrow(ctx, bx, by, (-x / r) * g, (y / r) * g, INK.force, 'gravity', 2.5, 100);
        }
        if (showVelocity) {
          const k = (ARROW_PX * 0.7) / vCircle;
          namedArrow(ctx, bx, by, f.v[0] * k, -f.v[1] * k, INK.velocity, 'v', 2.5);
        }
      }
      disc(ctx, bx, by, 6, INK.body);
      if (f.status === 'landed') label(ctx, 'lands here', bx + 10, by + 4, INK.body);
      label(ctx, 'drag the blue arrow at the top and let go to fire', 10, 14, INK.dim);
      label(ctx, `${thousands(viewRadius.current * 2)} km across`, 10, height - 12, INK.dim);
    },
    [tick, place, factor, angleDeg, n, showVelocity, showGravity, showPrediction],
  );

  const hillRef = useCanvas(
    (ctx, width, height) => {
      const reach = clamp(Number.isFinite(f.outer) ? (f.outer / r0) * 1.15 : 8, 2.2, 45) * r0;
      const toE: [number, number] = [Math.min(-0.75 * depth, energy.total - 0.15 * depth), Math.max(0.3 * depth, energy.total + 0.2 * depth)];
      const plot = makePlot(width, height, [0, reach], toE, { left: 60, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, reach, 5), niceTicks(toE[0], toE[1], 5), {
        xLabel: 'distance from the Earth’s centre (thousand km)',
        yLabel: 'energy (MJ for 1 kg)',
        fmtX: (v) => fixed(v / 1000, 0),
        fmtY: (v) => (depth > 10 ? fixed(v, 0) : fixed(v, 1)),
      });
      const eff: [number, number][] = [];
      const bare: [number, number][] = [];
      const barrier: [number, number][] = [];
      for (let i = 1; i <= 400; i++) {
        const s = (reach * i) / 400;
        eff.push([s, effectivePotential(f.force, L, s)]);
        bare.push([s, f.force.potential(s)]);
        barrier.push([s, (L * L) / (2 * s * s)]);
      }
      ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
      ctx.fillRect(plot.left, plot.top, plot.x(EARTH_RADIUS_KM) - plot.left, plot.height);
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, bare, INK.potential, 1.25, [5, 4]);
      drawCurve(ctx, plot, barrier, INK.momentum, 1.25, [2, 4]);
      drawCurve(ctx, plot, eff, INK.text, 2.25);
      const ey = plot.y(energy.total);
      line(ctx, plot.left, ey, plot.left + plot.width, ey, INK.conserved, 2);
      for (const [name, at] of [
        ['nearest', f.inner],
        ['farthest', f.outer],
      ] as const) {
        if (!(at > 0 && at < reach)) continue;
        line(ctx, plot.x(at), ey - 12, plot.x(at), ey + 12, INK.exact, 2);
        if (f.kind !== 'circle') label(ctx, name, plot.x(at) + (name === 'nearest' ? 2 : -2), ey - 18, INK.exact, name === 'nearest' ? 'left' : 'right');
      }
      if (r < reach) {
        const floor = plot.y(Math.max(toE[0], effectivePotential(f.force, L, r)));
        line(ctx, plot.x(r), ey, plot.x(r), floor, INK.kinetic, 3);
        disc(ctx, plot.x(r), ey, 5.5, INK.body);
      }
      label(ctx, energy.total < -1e-9 * depth ? 'total energy: below zero, so bound' : Math.abs(energy.total) <= 1e-9 * depth ? 'total energy: exactly zero' : 'total energy: above zero, so free', plot.left + plot.width - 6, plot.top + 10, INK.conserved, 'right');
    },
    [tick, n, place],
  );

  const barsRef = useCanvas(
    (ctx, width) => {
      drawSignedBars(
        ctx,
        16,
        14,
        width - 32,
        [
          { name: 'kinetic, ½mv^2', value: energy.kinetic, colour: INK.kinetic },
          { name: n === 2 ? 'potential, −GMm/r' : 'potential', value: energy.potential, colour: INK.potential },
          { name: 'total', value: energy.total, colour: INK.conserved },
        ],
        1.5 * depth,
        'MJ',
        decimals,
      );
    },
    [tick, n, place],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const view = makeView(canvas.clientWidth, canvas.clientHeight);
    const [mx, my] = pointerPos(e);
    const topX = view.cx;
    const topY = view.cy - r0 * view.scale;
    if (e.type === 'pointerdown') {
      const tipX = topX + factor * ARROW_PX * Math.cos(angleDeg * DEG);
      const tipY = topY - factor * ARROW_PX * Math.sin(angleDeg * DEG);
      if (Math.min(Math.hypot(mx - tipX, my - tipY), Math.hypot(mx - topX, my - topY)) > 44) return;
      canvas.setPointerCapture(e.pointerId);
      aiming.current = true;
    }
    if (!aiming.current) return;
    const dx = (mx - topX) / ARROW_PX;
    const dy = (topY - my) / ARROW_PX;
    let a = 0;
    let s = dx;
    if (anyAngle) {
      a = clamp(Math.atan2(dy, Math.max(dx, 1e-6)) / DEG, -60, 75);
      s = Math.hypot(dx, dy);
      if (Math.abs(a) < 3) a = 0;
    }
    s = clamp(s, 0.05, MAX_FACTOR);
    // The two special speeds are easy to land on exactly.
    if (Math.abs(s - 1) < 0.014) s = 1;
    else if (Math.abs(s - escapeFactor) < 0.014) s = escapeFactor;
    else s = Math.round(s * 200) / 200;
    setFactor(s);
    setAngleDeg(Math.round(a));
    redraw();
  };
  const onRelease = () => {
    if (!aiming.current) return;
    aiming.current = false;
    fire();
  };

  const choose = (s: number) => {
    setFactor(s);
    fire(s);
  };

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          options={PLACES}
          value={place}
          onValueChange={(value) => {
            setPlace(value);
            fire(factor, angleDeg, false, PLACES.find((p) => p.value === value)!.r);
          }}
          aria-label="Where the ball is thrown from"
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[440px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A ball thrown sideways above the Earth. Its path is ${KIND_NAMES[f.kind]}. Drag the launch arrow and let go to throw another.`}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onRelease}
          onPointerCancel={() => {
            aiming.current = false;
          }}
        />
        <div className="grid md:grid-cols-[1.4fr_1fr]">
          <canvas
            ref={hillRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="Effective potential energy against distance, with the total energy as a horizontal line and the ball on it between its nearest and farthest distances"
          />
          <canvas
            ref={barsRef}
            className="h-[140px] w-full md:h-[250px]"
            role="img"
            aria-label={`Kinetic energy ${fixed(energy.kinetic, 1)}, potential energy ${fixed(energy.potential, 1)} and total energy ${fixed(energy.total, 1)} megajoules`}
          />
        </div>
      </div>
      <DemoControls>
        <div>
          <LabeledSlider
            label="Launch speed"
            value={factor}
            displayValue={`${fixed(factor * vCircle, 3)} km/s = ${fixed(factor, 3)} × circular`}
            min={0.05}
            max={MAX_FACTOR}
            step={0.005}
            onValueChange={setFactor}
          />
          <div className="relative h-8 text-[10px] text-muted-foreground">
            {[
              { at: 1, name: 'circular', v: vCircle },
              { at: escapeFactor, name: 'escape', v: vEscape },
            ].map((mark) => (
              <span
                key={mark.name}
                className="absolute -translate-x-1/2 whitespace-nowrap text-center leading-tight"
                style={{ left: `${clamp(((mark.at - 0.05) / (MAX_FACTOR - 0.05)) * 100, 8, 90)}%`, color: INK.exact }}
              >
                ▲ {mark.name}
                <br />
                {fixed(mark.v, 2)} km/s
              </span>
            ))}
          </div>
        </div>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => run(1 / 15)} rate={rate} onRate={setRate}>
          <ActionButton primary onClick={() => fire()}>
            Fire
          </ActionButton>
          <ActionButton onClick={() => fire(factor, angleDeg, false)}>Clear old paths</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Throw at</span>
          <ActionButton onClick={() => choose(0.5)}>half circular</ActionButton>
          <ActionButton onClick={() => choose(1)}>circular</ActionButton>
          <ActionButton onClick={() => choose(1.2)}>1.2 × circular</ActionButton>
          <ActionButton onClick={() => choose(escapeFactor)}>escape speed</ActionButton>
          <ActionButton onClick={() => choose(1.55)}>faster still</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Show</span>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={showGravity} onPressedChange={setShowGravity} tone="rose">
            Gravity
          </ToggleButton>
          <ToggleButton pressed={showPrediction} onPressedChange={setShowPrediction} tone="teal">
            Predicted path
          </ToggleButton>
          <ToggleButton
            pressed={anyAngle}
            onPressedChange={(on) => {
              setAnyAngle(on);
              if (!on) setAngleDeg(0);
            }}
          >
            Aim at any angle
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(speed, 3)} km/s`} label="speed now" tone="blue" />
          <DemoStat value={`${thousands(r)} km`} label={`from the centre, ${thousands(r - EARTH_RADIUS_KM)} km above the ground`} tone="orange" />
          <DemoStat value={`${fixed(energy.total, decimals)} MJ`} label={`total energy (at launch ${fixed(f.startEnergy, decimals)})`} tone="emerald" />
          <DemoStat value={fixed(L / 1000, 4)} label="angular momentum, 10⁹ kg·m²/s: constant" tone="fuchsia" />
          <DemoStat value={`${fixed(vCircle, 3)} km/s`} label={n === 2 ? 'circular speed here, √(GM/r)' : 'circular speed here'} tone="teal" />
          <DemoStat
            value={`${fixed(vEscape, 3)} km/s`}
            label={n === 2 ? 'escape speed here, √(2GM/r)' : `escape speed here, ${fixed(escapeFactor, 3)} × circular`}
            tone="teal"
          />
          <DemoStat value={n === 2 ? duration(f.predictedPeriod) : '—'} label="predicted time for one lap, 2π√(a³/GM)" tone="teal" />
          <DemoStat value={duration(f.clock.period)} label="stopwatch: the last full lap" tone="orange" />
        </div>
        <DemoCallout>
          <strong>{KIND_NAMES[f.kind][0].toUpperCase() + KIND_NAMES[f.kind].slice(1)}.</strong>{' '}
          {f.kind === 'lands' &&
            (f.status === 'landed' ? (
              <>It came down {thousands(f.range)} km round the Earth from the foot of the mountain. Throw it harder and the ground curves away further before it arrives.</>
            ) : (
              <>It is falling all the way, but the ground is curving away beneath it.</>
            ))}
          {f.kind === 'circle' && (
            <>The ball falls towards the Earth every second, and the ground curves away by just as much. It never gets any closer and never speeds up.</>
          )}
          {f.kind === 'ellipse' && (
            <>
              Too fast for the circle, so it climbs, slows, and falls back to the same point to go round again: nearest {thousands(f.inner)} km,
              farthest {thousands(f.outer)} km, eccentricity {fixed(f.eccentricity, 4)}. The total energy is below zero, so it can never leave.
            </>
          )}
          {f.kind === 'parabola' && (
            <>
              The total energy is exactly zero, which is √2 times the circular speed: gravity slows it for ever and never quite stops it. One
              metre per second less and it would come back, after a very long time.
            </>
          )}
          {f.kind === 'hyperbola' && <>The total energy is above zero: gravity bends its path and slows it, but it will never come back.</>}
          {f.kind === 'other' && (
            <>With this force law the ball still swings between a nearest and a farthest distance, but it does not return to the same direction, so the orbit never closes.</>
          )}
          {f.status === 'gone' && <> It is now more than 90 times its launch distance away.</>}
        </DemoCallout>
        <div className="rounded-lg border p-3">
          <LabeledSlider
            label="For the curious: pull falls off as 1 ÷ distance to the power"
            value={n}
            displayValue={fixed(n, 2)}
            min={1.8}
            max={2.3}
            step={0.01}
            onValueChange={(value) => {
              setN(value);
              fire(factor, angleDeg, false, r0, value);
            }}
          />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <DemoStat
              value={showApsidal && Number.isFinite(apsidal) ? `${fixed(apsidal / DEG, 3)}°` : '—'}
              label="measured: turn from one nearest approach to the next"
              tone="orange"
            />
            <DemoStat value={`${fixed(360 / Math.sqrt(3 - n), 3)}°`} label="formula for nearly circular orbits, 360°/√(3 − n)" tone="teal" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            At exactly 2 the ball comes back to its nearest point after a full 360°, whatever the orbit, so the ellipse closes. At 2.1 the
            nearest point creeps forward on every lap. Try it from the mountain at 1.18 × circular.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[1.9, 2, 2.1].map((value) => (
              <ActionButton
                key={value}
                onClick={() => {
                  setN(value);
                  setFactor(1.18);
                  setAngleDeg(0);
                  fire(1.18, 0, false, r0, value);
                }}
              >
                power {fixed(value, 1)}
              </ActionButton>
            ))}
          </div>
        </div>
        <Legend>
          <Key colour={ORBIT_INK.lands}>falls back</Key>
          <Key colour={ORBIT_INK.circle}>circle</Key>
          <Key colour={ORBIT_INK.ellipse}>ellipse</Key>
          <Key colour={ORBIT_INK.parabola}>parabola</Key>
          <Key colour={ORBIT_INK.hyperbola}>hyperbola</Key>
          <Key colour={INK.exact} dashed>
            predicted
          </Key>
          <Key colour={INK.text}>effective potential</Key>
          <Key colour={INK.potential} dashed>
            gravity’s part
          </Key>
          <Key colour={INK.momentum} dashed>
            angular momentum’s part
          </Key>
          <Key colour={INK.kinetic}>energy of moving in or out</Key>
        </Legend>
        <DemoNote>
          A 1 kg ball, GM = 398,600 km³/s², a round Earth of radius 6371 km with no air, no spin and no pull from the Moon or Sun; the ball’s
          own pull on the Earth is far too small to matter. Distances are to scale. Stepped with a fourth-order symplectic method, which keeps
          the angular momentum to rounding error and the energy to about one part in 10⁸. The energy graph is Reading the Hill again: because the angular
          momentum is fixed, the distance alone slides between the two marks where the energy line meets the curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
