'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DAY, EARTH_RADIUS, GPS_RADIUS, LIGHT, agreeingOrbit, microsecondsPerDay, orbitingClock } from '@/lib/mechanics/limits';
import { INK, arrow, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, handle, line, plotCurve, ring, useRedraw } from '../Action/shared';
import { horizontalAt, verticalAt } from './shared';

/** A clock in a circular orbit: slowed by its speed, quickened by its height. */

const R_MAX = 45e6;
const R_MIN = EARTH_RADIUS + 2e5;
/** Simulated days per second of animation. */
const PACE = 0.35;

const PLACES = [
  { id: 'iss', label: 'Space Station', r: EARTH_RADIUS + 4.1e5 },
  { id: 'agree', label: 'Where they agree', r: agreeingOrbit() },
  { id: 'gps', label: 'GPS', r: GPS_RADIUS },
  { id: 'geo', label: 'TV satellites', r: 42.164e6 },
];

const signed = (value: number, digits: number) => `${value > 0 ? '+' : ''}${fixed(value, digits)}`;

export function ClocksPanel() {
  const [r, setR] = useState(GPS_RADIUS);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const days = useRef(0);
  /** Microseconds gained so far; it keeps its value when the orbit is changed mid-run. */
  const gained = useRef(0);
  const angle = useRef(0.7);
  const dragging = useRef(false);

  const clock = orbitingClock(r);
  const speed = microsecondsPerDay(clock.velocity);
  const height = microsecondsPerDay(clock.gravity);
  const net = microsecondsPerDay(clock.net);
  const place = PLACES.find((p) => Math.abs(p.r - r) < 2e4);

  const step = (dt: number) => {
    const d = dt * PACE;
    days.current += d;
    gained.current += d * net;
    angle.current += ((clock.speed / r) * DAY * d) / 4;
    redraw();
  };
  useAnimationLoop(step, running);

  const view = (width: number, h: number) => ({ cx: width / 2, cy: h / 2, scale: (Math.min(width, h) / 2 - 12) / R_MAX });

  const sceneRef = useCanvas(
    (ctx, width, h) => {
      const { cx, cy, scale } = view(width, h);
      for (const p of PLACES) ring(ctx, cx, cy, p.r * scale, INK.grid, 1, [3, 5]);
      const glow = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, EARTH_RADIUS * scale);
      glow.addColorStop(0, '#93c5fd');
      glow.addColorStop(1, '#1d4ed8');
      disc(ctx, cx, cy, EARTH_RADIUS * scale, '#1d4ed8');
      ctx.fillStyle = glow;
      ctx.fill();
      ring(ctx, cx, cy, r * scale, INK.body, 1.5);
      const x = cx + r * scale * Math.cos(angle.current);
      const y = cy - r * scale * Math.sin(angle.current);
      arrow(ctx, x, y, -Math.sin(angle.current) * clock.speed * 0.0075, -Math.cos(angle.current) * clock.speed * 0.0075, INK.velocity, 2.5);
      handle(ctx, x, y, INK.body, 7);
      label(ctx, `${fixed(clock.speed / 1000, 2)} km/s`, 12, 16, INK.velocity);
      label(ctx, `${fixed((r - EARTH_RADIUS) / 1e6, 2)} thousand km up`, 12, 34, INK.body);
      const drift = gained.current;
      label(ctx, `day ${fixed(days.current, 1)}`, width - 12, 16, INK.text, 'right');
      label(ctx, `${signed(drift, 1)} µs`, width - 12, 34, drift < 0 ? INK.force : INK.conserved, 'right');
      label(ctx, 'drag the satellite in or out', cx, h - 12, INK.dim, 'center');
    },
    [tick, r],
  );

  const chartRef = useCanvas(
    (ctx, width, h) => {
      const plot = makePlot(width, h, [EARTH_RADIUS / 1e6, R_MAX / 1e6], [-40, 64], { left: 54, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [10, 20, 30, 40], [-40, -20, 0, 20, 40, 60], {
        xLabel: 'distance from the Earth’s centre, thousand km',
        yLabel: 'microseconds a day',
        fmtY: (v) => signed(v, 0),
      });
      horizontalAt(ctx, plot, 0, INK.axis, []);
      const curve = (f: (c: ReturnType<typeof orbitingClock>) => number): [number, number][] =>
        Array.from({ length: 161 }, (_, i): [number, number] => {
          const at = EARTH_RADIUS + ((R_MAX - EARTH_RADIUS) * i) / 160;
          return [at / 1e6, microsecondsPerDay(f(orbitingClock(at)))];
        });
      plotCurve(ctx, plot, curve((c) => c.velocity), INK.velocity, 2);
      plotCurve(ctx, plot, curve((c) => c.gravity), INK.potential, 2);
      plotCurve(ctx, plot, curve((c) => c.net), INK.body, 3);
      verticalAt(ctx, plot, r / 1e6, INK.muted);
      const px = plot.x(r / 1e6);
      line(ctx, px, plot.y(0), px, plot.y(net), INK.body, 2);
      disc(ctx, px, plot.y(speed), 4, INK.velocity);
      disc(ctx, px, plot.y(height), 4, INK.potential);
      disc(ctx, px, plot.y(net), 5, INK.body);
    },
    [r],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cx, cy, scale } = view(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const next = Math.max(R_MIN, Math.min(R_MAX, Math.hypot(px - cx, py - cy) / scale));
    angle.current = Math.atan2(cy - py, px - cx);
    const near = PLACES.find((p) => Math.abs(p.r - next) < 4e5);
    setR(near ? near.r : next);
    redraw();
  };

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[320px] w-full cursor-grab touch-none"
          role="img"
          aria-label="A satellite orbiting the Earth, to scale. Drag it to change the size of its orbit."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            drag(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) drag(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <canvas ref={chartRef} className="h-[320px] w-full" role="img" aria-label="Microseconds a day gained or lost by a satellite clock against orbit size: speed, gravity and the total" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => step(0.5)}>
          <ActionButton
            onClick={() => {
              days.current = 0;
              gained.current = 0;
              redraw();
            }}
          >
            Synchronise the clocks
          </ActionButton>
        </SimButtons>
        <OptionGroup
          options={PLACES.map((p) => ({ value: p.id, label: p.label }))}
          value={place?.id ?? ''}
          onValueChange={(id: string) => {
            const p = PLACES.find((q) => q.id === id);
            if (p) setR(p.r);
          }}
          aria-label="Orbits"
        />
        <LabeledSlider
          label="Orbit, from the Earth’s centre"
          value={r}
          displayValue={`${fixed(r / 1000, 0)} km`}
          min={R_MIN}
          max={R_MAX}
          step={1e4}
          onValueChange={setR}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signed(speed, 1)} µs`} label="a day, because it moves" tone="blue" />
          <DemoStat value={`${signed(height, 1)} µs`} label="a day, because it is higher in the Earth’s gravity" tone="cyan" />
          <DemoStat value={`${signed(net, 1)} µs`} label="a day altogether, against a clock at sea level" tone="orange" />
          <DemoStat value={`${fixed((Math.abs(clock.net) * DAY * LIGHT) / 1000, 1)} km`} label="light travels that far in the daily error" tone="rose" />
        </div>
        <DemoCallout>
          {place?.id === 'gps'
            ? 'The speed costs about 7 microseconds a day and the height gains about 46, so a GPS clock runs fast by about 38.6. A receiver works by timing radio signals, and light covers 11.6 kilometres in that time. The satellites’ clocks are set slow before launch to allow for it.'
            : place?.id === 'iss'
              ? 'Low orbits are fast and barely higher than the ground, so speed wins: clocks on the Space Station lose about 25 microseconds a day.'
              : place?.id === 'agree'
                ? `At ${fixed(agreeingOrbit() / 1000, 0)} km, half as far out again as the surface, the two effects cancel and the clock keeps time with sea level.`
                : net > 0
                  ? 'Higher up, gravity’s effect wins and the clock gains.'
                  : 'Close in, the effect of speed wins and the clock loses.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.velocity}>speed: −v²/2c²</Key>
          <Key colour={INK.potential}>height: gravity’s effect</Key>
          <Key colour={INK.body}>the two together</Key>
        </Legend>
        <DemoNote>
          Circular orbits, speeds from Newton’s law of gravity; the satellite is drawn going round at a quarter of its true rate for the days shown. “Sea level”
          includes the Earth’s spin and bulge (the standard constant 6.969 × 10⁻¹⁰). One caution about a famous figure: 11.6 km a day is the
          error in each satellite’s distance. Since it is nearly the same for all of them, a receiver that solves for its own clock would
          absorb most of it, and it is the time GPS broadcasts that would be ruined first.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
