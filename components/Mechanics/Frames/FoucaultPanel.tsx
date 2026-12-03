'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  OMEGA_EARTH,
  foucaultRate,
  measuredPlaneRate,
  newPlaneMeter,
  stepFoucault,
  watchPlane,
} from '@/lib/mechanics/frames';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Vec2, length2, rotate2, vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, ring } from '../Rotation/shared';
import { EarthInset } from './EarthInset';
import { polyline } from './shared';

/**
 * A 67 m pendulum seen from above, on the turning Earth: small swings with
 * the Coriolis term, stepped with RK4 (0.1 s; 1/60 s in real time) in axes
 * fixed to the floor. The direction of the plane is measured at each end of
 * the swing.
 */

const LENGTH = 67;
const AMPLITUDE = 3;
const FAST = 120;
const MARGIN = 34; // pixels round the swing, for the compass
const PARIS = 48.85;

type Earth = 'true' | 'fast';
const EARTHS: { value: Earth; label: string }[] = [
  { value: 'fast', label: `Earth turning ${FAST} times too fast` },
  { value: 'true', label: 'Earth at its true rate' },
];
const LAPSES = [
  { value: 1, label: 'Real time' },
  { value: 20, label: '20×' },
  { value: 600, label: '600×' },
  { value: 3000, label: '3000×' },
];
const PLACES: { name: string; latitude: number }[] = [
  { name: 'North Pole', latitude: 90 },
  { name: 'Paris', latitude: PARIS },
  { name: 'Equator', latitude: 0 },
  { name: 'Sydney', latitude: -33.87 },
  { name: 'South Pole', latitude: -90 },
];

const perHour = (rate: number) => (rate * 3600) / DEG;

/** "31 h 47 min" from seconds. */
function clockTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const h = Math.floor(minutes / 60);
  return h ? `${h} h ${minutes % 60} min` : `${minutes} min ${fixed(Math.floor(seconds % 60), 0)} s`;
}

interface Sim {
  y: number[];
  t: number;
  carry: number;
  /** Where the bob was let go. */
  from: Vec2;
  trail: Vec2[];
  /** Directions of past swings, kept every couple of degrees. */
  planes: number[];
  skip: number;
}

const release = (from: Vec2): Sim => ({ y: [from.x, from.y, 0, 0], t: 0, carry: 0, from, trail: [from], planes: [], skip: 0 });

export function FoucaultPanel() {
  const [latitude, setLatitude] = useState(PARIS);
  const [earth, setEarth] = useState<Earth>('fast');
  const [lapse, setLapse] = useState(20);
  const [hold, setHold] = useState(false);
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);
  const redraw = () => setTick((n) => (n + 1) % 1_000_000);

  const phi = latitude * DEG;
  const omega = earth === 'fast' ? FAST * OMEGA_EARTH : OMEGA_EARTH;
  const sim = useRef<Sim>(release(vec2(0, AMPLITUDE)));
  const meter = useRef(newPlaneMeter());
  const dragging = useRef(false);

  const restart = (from: Vec2 = vec2(0, AMPLITUDE)) => {
    sim.current = release(from);
    meter.current = newPlaneMeter();
    redraw();
  };

  const advance = (dt: number) => {
    const s = sim.current;
    const h = lapse === 1 ? 1 / 60 : 0.1;
    s.carry += dt * lapse;
    let steps = Math.min(1600, Math.floor(s.carry / h));
    s.carry -= steps * h;
    const keep = lapse === 1 ? 12 : 2;
    while (steps-- > 0) {
      const next = stepFoucault(s.y, LENGTH, phi, omega, h);
      const end = watchPlane(meter.current, s.t, s.y, next, h);
      if (end) {
        const last = s.planes[s.planes.length - 1];
        if (last === undefined || Math.abs(meter.current.angle - last) > 2 * DEG) {
          s.planes.push(meter.current.angle);
          if (s.planes.length > 180) s.planes.shift();
        }
      }
      s.y = next;
      s.t += h;
      if (++s.skip % keep === 0) s.trail.push(vec2(next[0], next[1]));
    }
    if (s.trail.length > 6000) s.trail.splice(0, s.trail.length - 5000);
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!dragging.current) advance(dt);
  }, running);

  const s = sim.current;
  const predicted = foucaultRate(phi, omega);
  const measured = measuredPlaneRate(meter.current);
  const trueRate = foucaultRate(phi);
  // In the "hold the swing" view the picture turns so that the predicted plane stays put.
  const turn = hold ? -predicted * s.t : 0;
  const period = 2 * Math.PI * Math.sqrt(LENGTH / G_EARTH);

  const floorRef = useCanvas(
    (ctx, width, height) => {
      const ppm = (Math.min(width, height) / 2 - MARGIN) / AMPLITUDE;
      const cx = width / 2;
      const cy = height / 2 + 6;
      const c = Math.cos(turn) * ppm;
      const n = Math.sin(turn) * ppm;
      const at = (p: Vec2): [number, number] => [cx + c * p.x - n * p.y, cy - n * p.x - c * p.y];
      // The floor, with its compass.
      const rim = AMPLITUDE * ppm + 10;
      ctx.fillStyle = 'rgba(51, 65, 85, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, rim, 0, 2 * Math.PI);
      ctx.fill();
      ring(ctx, cx, cy, rim, INK.axis, 1.5);
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI) / 36;
        const d = rotate2(vec2(Math.cos(a), Math.sin(a)), turn);
        const inner = i % 18 === 0 ? 10 : 5;
        polyline(ctx, [[cx + d.x * (rim - inner), cy - d.y * (rim - inner)], [cx + d.x * rim, cy - d.y * rim]], INK.axis, 1);
      }
      for (const [text, d] of [['N', vec2(0, 1)], ['E', vec2(1, 0)], ['S', vec2(0, -1)], ['W', vec2(-1, 0)]] as const) {
        const q = rotate2(d, turn);
        label(ctx, text, cx + q.x * (rim + 9), cy - q.y * (rim + 9), text === 'N' ? INK.text : INK.dim, 'center');
      }
      // Every recorded direction of the swing, then the trace.
      const reach = length2(s.from);
      for (const a of s.planes) {
        const d = vec2(Math.cos(a) * reach, Math.sin(a) * reach);
        polyline(ctx, [at(d), at(vec2(-d.x, -d.y))], 'rgba(251, 146, 60, 0.16)', 1.5);
      }
      // At the true rate the swings lie almost on top of one another, so only the latest few are drawn.
      polyline(
        ctx,
        (earth === 'fast' ? s.trail : s.trail.slice(-240)).map((p) => at(p)),
        'rgba(251, 146, 60, 0.6)',
        1.2,
      );
      // Predicted direction of the plane.
      const direction = Math.atan2(s.from.y, s.from.x) + predicted * s.t;
      const tip = vec2(Math.cos(direction) * reach, Math.sin(direction) * reach);
      polyline(ctx, [at(tip), at(vec2(-tip.x, -tip.y))], INK.exact, 1.5, [6, 5]);
      const bob = at(vec2(s.y[0], s.y[1]));
      const v = rotate2(vec2(s.y[2], s.y[3]), turn);
      arrow(ctx, bob[0], bob[1], v.x * 22, -v.y * 22, INK.velocity, 2);
      polyline(ctx, [[cx, cy], bob], 'rgba(226, 232, 240, 0.35)', 1);
      disc(ctx, bob[0], bob[1], 9, INK.body);
      label(ctx, hold ? 'turning with the swing: the floor turns' : 'standing on the floor', 8, 12, INK.text);
      label(ctx, clockTime(s.t), width - 8, 12, INK.dim, 'right');
    },
    [tick, latitude, earth, lapse, hold],
  );

  const fromPointer = (e: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const [x, y] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const ppm = (Math.min(w, h) / 2 - MARGIN) / AMPLITUDE;
    const p = vec2((x - w / 2) / ppm, (h / 2 + 6 - y) / ppm);
    const r = length2(p);
    return r > AMPLITUDE ? vec2((p.x * AMPLITUDE) / r, (p.y * AMPLITUDE) / r) : r < 0.5 ? vec2(0, 0.5) : p;
  };

  const sense = Math.abs(latitude) < 0.005 ? 'does not turn' : latitude > 0 ? 'turns clockwise' : 'turns anticlockwise';
  const fullTurn = Math.abs(latitude) < 0.005 ? Infinity : (2 * Math.PI) / Math.abs(trueRate);

  return (
    <>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={floorRef}
          className="h-[370px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A pendulum seen from above at latitude ${fixed(latitude, 1)} degrees; its plane of swing ${sense}. Drag the bob aside and let go`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            restart(fromPointer(e));
          }}
          onPointerMove={(e) => {
            if (dragging.current) restart(fromPointer(e));
          }}
          onPointerUp={() => {
            dragging.current = false;
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <div className="border-t border-white/10 sm:border-l sm:border-t-0">
          <EarthInset latitude={phi} />
          <p className="px-3 pb-3 text-xs text-slate-300">
            The floor’s patch on the globe. <span style={{ color: INK.momentum }}>Ω</span> is the Earth’s rotation; its{' '}
            <span style={{ color: INK.exact }}>vertical part</span> there, Ω sin(latitude), is what turns the floor. Drag to look round.
          </p>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((v) => !v)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton disabled={running} onClick={() => advance((lapse === 1 ? 0.25 : 4) / lapse)}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              restart();
              setRunning(true);
            }}
          >
            Release from the north
          </ActionButton>
          <ToggleButton pressed={hold} onPressedChange={setHold} tone="teal">
            Hold the swing still, let the floor turn
          </ToggleButton>
        </div>
        <OptionGroup
          options={EARTHS}
          value={earth}
          onValueChange={(v) => {
            setEarth(v);
            setLapse(v === 'fast' ? 20 : 600);
            restart();
          }}
          aria-label="How fast the Earth turns"
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Time-lapse</span>
          <OptionGroup options={LAPSES} value={lapse} onValueChange={setLapse} aria-label="Time-lapse" />
        </div>
        <LabeledSlider
          label="Latitude"
          value={latitude}
          displayValue={`${fixed(Math.abs(latitude), 2)}°${latitude > 0 ? ' N' : latitude < 0 ? ' S' : ''}`}
          min={-90}
          max={90}
          step={0.01}
          onValueChange={(v) => {
            setLatitude(v);
            restart();
          }}
        />
        <div className="flex flex-wrap gap-2">
          {PLACES.map((place) => (
            <ActionButton
              key={place.name}
              onClick={() => {
                setLatitude(place.latitude);
                restart();
                setRunning(true);
              }}
            >
              {place.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${fixed(Math.abs(perHour(predicted)), earth === 'fast' ? 1 : 3)}°/h`}
            label={earth === 'fast' ? `predicted here: ${FAST} × 15.04° × sin(latitude)` : 'predicted: 15.04° × sin(latitude)'}
            tone="teal"
          />
          <DemoStat
            value={Number.isFinite(measured) ? `${fixed(Math.abs(perHour(measured)), earth === 'fast' ? 1 : 3)}°/h` : '—'}
            label="measured from the simulated swings"
          />
          <DemoStat value={`${fixed(Math.abs(perHour(trueRate)), 2)}°/h`} label="on the real Earth" tone="teal" />
          <DemoStat value={Number.isFinite(fullTurn) ? `${fixed(fullTurn / 3600, 1)} h` : 'never'} label="time for a full turn on the real Earth" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(latitude) > 89.5 ? (
            <>
              At the pole the explanation is simple: the pendulum keeps its plane and the Earth turns underneath it, once in a sidereal day of 23 h
              56 min. Press “Hold the swing still” to see it that way.
            </>
          ) : Math.abs(latitude) < 0.005 ? (
            <>On the equator the Earth’s rotation has no vertical part. The floor is carried round and tipped over, but not turned, and the plane stays put.</>
          ) : (
            <>
              At {fixed(Math.abs(latitude), 1)}° {latitude > 0 ? 'north' : 'south'} the plane {sense}, taking {fixed(fullTurn / 3600, 1)} hours for a full turn. Only
              the part of the Earth’s rotation along the local vertical turns the floor.
              {Math.abs(latitude - PARIS) < 0.02 &&
                ' This is the Panthéon in Paris, where Léon Foucault hung a 67 m pendulum in 1851 and let people watch the Earth turn.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>bob and its trace on the floor</Key>
          <Key colour={INK.exact} dashed>
            predicted plane of swing
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          A {LENGTH} m pendulum, one swing there and back every {fixed(period, 1)} s, with the bob released from rest {AMPLITUDE} m out (real demonstrations burn through a thread so as
          not to push it). At the true rate the plane turns only a small fraction of a degree in each swing, so the rosette cannot be seen; turning the Earth {FAST} times too fast makes it
          visible without changing the rule. Idealised: no air resistance, small swings, a perfect suspension. Stepped with RK4.
        </DemoNote>
      </DemoControls>
    </>
  );
}
