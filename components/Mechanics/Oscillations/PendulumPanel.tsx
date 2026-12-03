'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH, verletStep } from '@/lib/mechanics/integrators';
import {
  newPeriodTimer,
  pendulumAcceleration,
  pendulumEnergy,
  pendulumLengthForPeriod,
  pendulumPeriodRatio,
  smallAnglePeriod,
  timePeriod,
} from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, type Shown, SimButtons, Trace, VectorToggles, clamp, drawBars, drawStrip, line, useRedraw, useStepBudget } from './shared';

/**
 * A pendulum (a point mass on a rigid, massless rod) dragged to any angle
 * and released. The stopwatch reading is set beside the small-angle formula
 * 2π√(l/g) and the exact period, and every timing is plotted against its
 * amplitude. Conservative, so stepped with velocity Verlet.
 */

const H = 1 / 960;
const PPM = 44; // pixels per metre
const PIVOT_Y = 128;
const WINDOW = 8;
const THETA_MAX = 170 * DEG;

type World = 'earth' | 'mars' | 'moon';
const GRAVITY: Record<World, number> = { earth: G_EARTH, mars: 3.71, moon: 1.62 };
const WORLDS: { value: World; label: string }[] = [
  { value: 'earth', label: 'Earth, 9.81 m/s²' },
  { value: 'mars', label: 'Mars, 3.71' },
  { value: 'moon', label: 'Moon, 1.62' },
];

export function PendulumPanel() {
  const [length, setLength] = useState(2);
  const [mass, setMass] = useState(1);
  const [world, setWorld] = useState<World>('earth');
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [shown, setShown] = useState<Shown>({ force: true, velocity: true, acceleration: false });
  const [points, setPoints] = useState<{ degrees: number; ratio: number }[]>([]);
  const [tick, redraw] = useRedraw();

  const sim = useRef({ q: [30 * DEG], v: [0], t: 0, amplitude: 30 * DEG });
  const timer = useRef(newPeriodTimer());
  const trace = useRef(new Trace(3));
  const guides = useRef<{ t: number; peak: boolean }[]>([]);
  const dragging = useRef(false);
  const sampled = useRef(0);
  const budget = useStepBudget(H);

  const g = GRAVITY[world];
  const small = smallAnglePeriod(length, g);

  const restart = (theta0: number) => {
    sim.current = { q: [theta0], v: [0], t: 0, amplitude: Math.abs(theta0) };
    timer.current = newPeriodTimer();
    trace.current.clear();
    guides.current = [];
    redraw();
  };

  const step = (steps: number) => {
    const s = sim.current;
    for (let i = 0; i < steps; i++) {
      const q0 = s.q[0];
      const v0 = s.v[0];
      verletStep((q, out) => {
        out[0] = pendulumAcceleration(length, g, q[0]);
      }, s.q, s.v, H);
      s.t += H;
      if (v0 > 0 && s.v[0] <= 0) guides.current.push({ t: s.t, peak: true });
      if (q0 > 0 && s.q[0] <= 0) guides.current.push({ t: s.t, peak: false });
      if (timePeriod(timer.current, s.t, s.q[0]) && timer.current.laps === 1) {
        const point = { degrees: s.amplitude / DEG, ratio: timer.current.period / small };
        setPoints((list) => [...list.slice(-39), point]);
      }
      if (++sampled.current % 8 === 0) trace.current.push(s.t, s.q[0], s.v[0], pendulumAcceleration(length, g, s.q[0]));
    }
    if (guides.current.length > 40) guides.current.splice(0, guides.current.length - 40);
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!dragging.current) step(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const s = sim.current;
  const theta = s.q[0];
  const omega = s.v[0];
  const amplitude = s.amplitude;
  const energy = pendulumEnergy(mass, length, g, theta, omega);
  const ratio = pendulumPeriodRatio(amplitude);
  const measured = timer.current.period;

  const sceneRef = useCanvas(
    (ctx, width) => {
      const px = width / 2;
      const r = length * PPM;
      const bx = px + r * Math.sin(theta);
      const by = PIVOT_Y + r * Math.cos(theta);
      // The beam, the vertical and the arc the bob travels.
      line(ctx, px - 40, PIVOT_Y, px + 40, PIVOT_Y, INK.axis, 2);
      line(ctx, px, PIVOT_Y, px, PIVOT_Y + r + 14, INK.muted, 1, [3, 4]);
      ctx.strokeStyle = INK.bodySoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, PIVOT_Y, r, Math.PI / 2 - amplitude, Math.PI / 2 + amplitude);
      ctx.stroke();
      line(ctx, px, PIVOT_Y, bx, by, INK.text, 1.5);
      disc(ctx, px, PIVOT_Y, 3, INK.text);
      // Restoring force: the part of the weight along the arc. Velocity: along the arc too.
      const tx = Math.cos(theta);
      const ty = -Math.sin(theta);
      const force = -mass * g * Math.sin(theta);
      const fpx = clamp(force * 3.6, -110, 110);
      const vpx = clamp(length * omega * 9, -110, 110);
      const bob = 8 + 3 * Math.cbrt(mass);
      if (shown.velocity) arrow(ctx, bx, by, tx * vpx, ty * vpx, INK.velocity, 2);
      if (shown.force) arrow(ctx, bx, by, tx * fpx, ty * fpx, INK.force, 3.5);
      if (shown.acceleration) {
        // Drawn just beyond the bob, so that it does not lie on top of the force.
        const apx = clamp((force / mass) * 5, -110, 110);
        const out = bob + 6;
        arrow(ctx, bx + out * Math.sin(theta), by + out * Math.cos(theta), tx * apx, ty * apx, INK.acceleration, 2);
      }
      disc(ctx, bx, by, bob, INK.body);
      label(ctx, `θ = ${fixed(theta / DEG, 1)}°`, 12, 14, INK.text, 'left');
      label(ctx, `force along the arc ${fixed(force, 2)} N`, 12, 30, INK.force, 'left');
      drawBars(
        ctx,
        14,
        254,
        width - 28,
        [
          { name: 'kinetic', value: energy.kinetic, colour: INK.kinetic },
          { name: 'potential', value: energy.potential, colour: INK.potential },
          { name: 'total', value: energy.total, colour: INK.conserved },
        ],
        Math.max(energy.total, 1e-9) * 1.02,
        'J',
        4,
      );
    },
    [tick, length, mass, world, shown],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const a = Math.max(amplitude, 1e-6);
      const top = Math.sqrt(((2 * g) / length) * (1 - Math.cos(a)));
      const px = drawStrip(ctx, { x: 10, y: 8, w: width - 20, h: height - 34 }, trace.current, Math.max(WINDOW, s.t), WINDOW, [
        { channel: 0, colour: INK.body, scale: a, name: 'angle' },
        { channel: 1, colour: INK.velocity, scale: top, name: 'angular velocity' },
        { channel: 2, colour: INK.acceleration, scale: (g / length) * Math.sin(Math.min(a, Math.PI / 2)), name: 'acceleration' },
      ]);
      const t0 = Math.max(WINDOW, s.t) - WINDOW;
      for (const guide of guides.current) {
        if (guide.t < t0) continue;
        line(ctx, px(guide.t), 22, px(guide.t), height - 26, guide.peak ? INK.accent : INK.dim, 1, guide.peak ? [5, 3] : [1, 4]);
      }
    },
    [tick, length, world],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 175], [0.95, 2.6], { left: 44, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 30, 60, 90, 120, 150], [1, 1.5, 2, 2.5], {
        xLabel: 'amplitude of the swing (degrees)',
        yLabel: 'period ÷ 2π√(l/g)',
        fmtX: (value) => `${value}°`,
        fmtY: (value) => fixed(value, 1),
      });
      const exact: [number, number][] = [];
      const series: [number, number][] = [];
      for (let d = 0; d <= 172; d += 2) {
        exact.push([d, pendulumPeriodRatio(d * DEG)]);
        series.push([d, 1 + (d * DEG) ** 2 / 16]);
      }
      drawCurve(ctx, plot, [[0, 1], [175, 1]], INK.muted, 1, [2, 4]);
      drawCurve(ctx, plot, series, INK.dim, 1.25, [5, 4]);
      drawCurve(ctx, plot, exact, INK.exact, 2);
      line(ctx, plot.x(amplitude / DEG), plot.top, plot.x(amplitude / DEG), plot.top + plot.height, INK.accent, 1, [4, 4]);
      for (const point of points) disc(ctx, plot.x(point.degrees), plot.y(clamp(point.ratio, 0.95, 2.6)), 3.5, INK.other);
      label(ctx, 'exact', plot.x(140), plot.y(pendulumPeriodRatio(140 * DEG)) - 12, INK.exact, 'right');
      label(ctx, '1 + θ_0^2/16', plot.x(150), plot.y(1 + (150 * DEG) ** 2 / 16) + 13, INK.dim, 'left');
    },
    [points, tick],
  );

  const pointerAngle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const px = e.currentTarget.clientWidth / 2;
    const r = length * PPM;
    const bx = px + r * Math.sin(sim.current.q[0]);
    const by = PIVOT_Y + r * Math.cos(sim.current.q[0]);
    return {
      theta: clamp(Math.atan2(x - px, y - PIVOT_Y), -THETA_MAX, THETA_MAX),
      near: Math.hypot(x - bx, y - by) < 40,
    };
  };

  return (
    <div className="min-w-0">
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[305px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A pendulum ${fixed(length, 2)} metres long with a ${fixed(mass, 1)} kilogram bob, swinging with amplitude ${fixed(amplitude / DEG, 0)} degrees. Drag the bob to any angle and release it.`}
          onPointerDown={(e) => {
            const p = pointerAngle(e);
            if (!p.near) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            restart(p.theta);
          }}
          onPointerMove={(e) => {
            if (dragging.current) restart(pointerAngle(e).theta);
          }}
          onPointerUp={() => {
            if (!dragging.current) return;
            dragging.current = false;
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <canvas
          ref={stripRef}
          className="h-[170px] w-full"
          role="img"
          aria-label="Angle, angular velocity and angular acceleration of the pendulum against time"
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => step(16)} slow={slow} onSlow={setSlow} />
        <VectorToggles shown={shown} onChange={setShown} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Release from</span>
          {[5, 30, 90, 150].map((degrees) => (
            <ActionButton
              key={degrees}
              onClick={() => {
                restart(degrees * DEG);
                setRunning(true);
              }}
            >
              {degrees}°
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Length"
            value={length}
            displayValue={`${fixed(length, 2)} m`}
            min={0.5}
            max={2.5}
            step={0.05}
            onValueChange={(value) => {
              setLength(value);
              restart(amplitude);
            }}
          />
          <LabeledSlider
            label="Mass of the bob"
            value={mass}
            displayValue={`${fixed(mass, 1)} kg`}
            min={0.2}
            max={5}
            step={0.2}
            onValueChange={(value) => {
              setMass(value);
              restart(amplitude);
            }}
          />
        </div>
        <OptionGroup
          options={WORLDS}
          value={world}
          onValueChange={(value) => {
            setWorld(value);
            restart(amplitude);
          }}
          aria-label="Strength of gravity"
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(measured) ? `${fixed(measured, 4)} s` : '—'} label="stopwatch: the last full swing" tone="orange" />
          <DemoStat value={`${fixed(small, 4)} s`} label="small-swing formula: 2π√(l/g)" tone="teal" />
          <DemoStat value={`${fixed(small * ratio, 4)} s`} label={`exact period at ${fixed(amplitude / DEG, 0)}°`} tone="teal" />
          <DemoStat
            value={Number.isFinite(measured) ? fixed(measured / small, 4) : '—'}
            label={`timed ÷ small-swing formula (exact: ${fixed(ratio, 4)})`}
            tone="orange"
          />
          <DemoStat value={`${fixed(energy.total, 4)} J`} label="total energy" tone="emerald" />
          <DemoStat value={`${fixed(pendulumLengthForPeriod(2, g), 4)} m`} label="length that swings in exactly 2 s here" tone="teal" />
        </div>
        <div style={{ background: INK.background }} className="rounded-lg">
          <canvas
            ref={plotRef}
            className="h-[220px] w-full"
            role="img"
            aria-label="Period divided by the small-swing formula, against amplitude: flat near 1 for small swings, 1.18 at 90 degrees, 1.76 at 150 degrees, with each timed swing marked"
          />
        </div>
        <DemoCallout>
          {amplitude < 15.5 * DEG ? (
            <>
              At {fixed(amplitude / DEG, 0)}° the period is within {fixed((ratio - 1) * 100, 2)}% of the small-swing formula: small
              swings of different sizes all take the same time. Now release it from 90° or 150°.
            </>
          ) : (
            <>
              From {fixed(amplitude / DEG, 0)}° the swing takes {fixed(ratio, 3)} times as long as the formula says. The formula
              is an approximation for small swings; the mass still makes no difference at any angle.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>exact period</Key>
          <Key colour={INK.dim} dashed>
            first correction
          </Key>
          <Key colour={INK.other}>your timings</Key>
          <Key colour={INK.force}>restoring force</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration along the arc</Key>
        </Legend>
      </DemoControls>
    </div>
  );
}
