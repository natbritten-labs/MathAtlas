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
import { INK, type PlotView, clear, drawArrow, drawScreenText, drawSegment, makeView, useAnimationFrame, useCanvas } from '../../shared/plot';
import {
  type KeplerOrbit as Orbit,
  ellipseCurvature,
  orbitState,
  orbitalPeriod,
  semiMinor,
  sweptArea,
} from '@/lib/calculus/orbits';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * A planet on its Kepler ellipse, positions from Kepler’s equation. Every
 * fixed interval of time the line from the sun sweeps a new sector, shaded
 * in alternating colours: the sectors look nothing alike but their areas,
 * measured directly, agree. Velocity and acceleration ride with the planet;
 * the acceleration, aimed at the sun, splits into a tangential part that
 * changes the speed and a normal part κ|v|² that bends the path.
 */

const HEIGHT = 440;
const A = 1;
const GM = 4 * Math.PI * Math.PI; // AU³/yr²: one-year period for a = 1 AU
const SECTOR_COLORS = ['rgba(129, 140, 248, 0.38)', 'rgba(251, 191, 36, 0.30)'];
const A_T = '#34d399';
const A_N = '#a78bfa';

export function KeplerOrbit() {
  const [e, setE] = useState(0.6);
  const [sectors, setSectors] = useState(12);
  const [rate, setRate] = useState(0.12);
  const [running, setRunning] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [split, setSplit] = useState(true);
  const tRef = useRef(0);
  const frame = useRef(0);
  const [readout, setReadout] = useState({ t: 0 });

  const orbit: Orbit = useMemo(() => ({ a: A, e, GM }), [e]);
  const T = orbitalPeriod(orbit);
  const b = semiMinor(orbit);
  const geometry = useMemo(() => {
    const dt = T / sectors;
    const polys: [number, number][][] = [];
    const areas: number[] = [];
    for (let k = 0; k < sectors; k++) {
      const pts: [number, number][] = [[0, 0]];
      for (let i = 0; i <= 48; i++) {
        const s = orbitState(orbit, k * dt + (dt * i) / 48);
        pts.push([s.x, s.y]);
      }
      polys.push(pts);
      areas.push(sweptArea(orbit, k * dt, (k + 1) * dt, 400));
    }
    // reference scales for the arrows: perihelion speed and acceleration
    const peri = orbitState(orbit, 0);
    return { polys, areas, vPeri: Math.hypot(peri.vx, peri.vy), aPeri: Math.hypot(peri.ax, peri.ay) };
  }, [orbit, T, sectors]);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const box = { xMin: -A * (1 + e) - 0.35, xMax: A * (1 - e) + 0.35, yMin: -b - 0.3, yMax: b + 0.3 };
      const view: PlotView = makeView(box, width, height, { equal: true, pad: 8 });
      clear(ctx, view);
      const t = tRef.current;
      const dt = T / sectors;
      const phase = ((t % T) + T) % T;
      const k = Math.floor(phase / dt);
      const lapStart = t - phase;

      const fill = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.closePath();
        ctx.fill();
      };
      for (let j = 0; j < k; j++) fill(geometry.polys[j], SECTOR_COLORS[j % 2]);
      // the sector being swept now
      const partial: [number, number][] = [[0, 0]];
      for (let i = 0; i <= 40; i++) {
        const s = orbitState(orbit, lapStart + k * dt + ((phase - k * dt) * i) / 40);
        partial.push([s.x, s.y]);
      }
      fill(partial, SECTOR_COLORS[k % 2]);

      // the orbit
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(view.sx(-A * e), view.sy(0), A * view.scaleX, b * view.scaleY, 0, 0, 2 * Math.PI);
      ctx.stroke();
      // the empty focus
      const fx = view.sx(-2 * A * e);
      const fy = view.sy(0);
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy);
      ctx.lineTo(fx + 4, fy);
      ctx.moveTo(fx, fy - 4);
      ctx.lineTo(fx, fy + 4);
      ctx.stroke();

      // the sun
      const sx = view.sx(0);
      const sy = view.sy(0);
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 26);
      glow.addColorStop(0, 'rgba(253, 230, 138, 0.95)');
      glow.addColorStop(0.35, 'rgba(251, 191, 36, 0.55)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, 2 * Math.PI);
      ctx.fill();

      const s = orbitState(orbit, t);
      drawSegment(ctx, view, 0, 0, s.x, s.y, { color: 'rgba(248, 250, 252, 0.55)', width: 1 });

      if (showVectors) {
        const kv = 0.6 / geometry.vPeri;
        drawArrow(ctx, view, s.x, s.y, s.x + kv * s.vx, s.y + kv * s.vy, { color: INK.df, width: 2.5 });
        // acceleration: length ∝ √|a| so it stays visible far from the sun; direction exact
        const am = Math.hypot(s.ax, s.ay);
        const ka = (0.55 * Math.sqrt(am / geometry.aPeri)) / am;
        const ax = ka * s.ax;
        const ay = ka * s.ay;
        drawArrow(ctx, view, s.x, s.y, s.x + ax, s.y + ay, { color: INK.ddf, width: 2.5 });
        if (split) {
          const v = Math.hypot(s.vx, s.vy);
          const tx = s.vx / v;
          const ty = s.vy / v;
          const along = ax * tx + ay * ty;
          const tX = along * tx;
          const tY = along * ty;
          drawArrow(ctx, view, s.x, s.y, s.x + tX, s.y + tY, { color: A_T, width: 2, head: 7 });
          drawArrow(ctx, view, s.x, s.y, s.x + ax - tX, s.y + ay - tY, { color: A_N, width: 2, head: 7 });
          drawSegment(ctx, view, s.x + tX, s.y + tY, s.x + ax, s.y + ay, { color: 'rgba(248,250,252,0.35)', width: 1, dash: [3, 3] });
          drawSegment(ctx, view, s.x + ax - tX, s.y + ay - tY, s.x + ax, s.y + ay, { color: 'rgba(248,250,252,0.35)', width: 1, dash: [3, 3] });
        }
      }
      const px = view.sx(s.x);
      const py = view.sy(s.y);
      ctx.fillStyle = INK.f;
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const legend: [string, string][] = showVectors
        ? [
            ['velocity v', INK.df],
            ['acceleration a', INK.ddf],
            ...(split ? ([['a_T (tangential)', A_T], ['a_N (normal)', A_N]] as [string, string][]) : []),
          ]
        : [];
      legend.forEach(([text, color], i) => drawScreenText(ctx, text, 10, 10 + i * 16, { color, font: '11px ui-sans-serif, system-ui' }));
      drawScreenText(ctx, `t = ${fmt(t % T, 2)} yr`, width - 10, 10, { align: 'right', color: INK.muted, font: '11px ui-monospace, monospace' });
    },
    [orbit, geometry, showVectors, split, sectors, T, b, e]
  );

  useAnimationFrame((dt) => {
    tRef.current += dt * rate;
    redraw();
    if (frame.current++ % 5 === 0) setReadout({ t: tRef.current });
  }, running);

  // readouts at the current time
  const t = readout.t;
  const s = orbitState(orbit, t);
  const r = Math.hypot(s.x, s.y);
  const v = Math.hypot(s.vx, s.vy);
  const h = s.x * s.vy - s.y * s.vx;
  const aT = (s.ax * s.vx + s.ay * s.vy) / v;
  const aN = Math.abs(s.vx * s.ay - s.vy * s.ax) / v;
  const dd = 1e-5;
  const dSpeed = (Math.hypot(orbitState(orbit, t + dd).vx, orbitState(orbit, t + dd).vy) - Math.hypot(orbitState(orbit, t - dd).vx, orbitState(orbit, t - dd).vy)) / (2 * dd);
  const kappa = ellipseCurvature(orbit, s.E);
  const phase = ((t % T) + T) % T;
  const done = Math.floor(phase / (T / sectors));
  const each = (Math.PI * A * b) / sectors;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A planet orbiting the sun on an ellipse; equal times sweep sectors of equal area, shaded in alternating colours. Velocity and acceleration arrows ride with the planet."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(r, 3)} label="distance to the sun r (AU)" />
          <DemoStat value={fmt(v, 2)} label="speed |v| (AU per year)" tone="fuchsia" />
          <DemoStat value={fmt(h, 4)} label="|r × v| (never changes)" />
          <DemoStat value={fmt(each, 4)} label={`each sector: πab/${sectors} (AU²)`} tone="indigo" />
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          {geometry.areas.slice(0, done).map((area, i) => (
            <span
              key={i}
              className="rounded border px-1.5 py-0.5 tabular-nums"
              style={{ background: SECTOR_COLORS[i % 2], borderColor: 'transparent' }}
            >
              {fmt(area, 4)}
            </span>
          ))}
          <span className="px-1.5 py-0.5 text-muted-foreground">
            {done === 0 ? 'measured sector areas appear here as each one is completed' : 'measured areas of the sectors so far'}
          </span>
        </div>
        <div className="space-y-1 rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
          <div>
            <span style={{ color: A_T }}>a<sub>T</sub></span> = a·v/|v| = {fmt(aT, 2)}, and d|v|/dt = {fmt(dSpeed, 2)}
          </div>
          <div>
            <span style={{ color: A_N }}>a<sub>N</sub></span> = |a × v|/|v| = {fmt(aN, 2)}, and κ|v|² = {fmt(kappa, 3)} × {fmt(v, 2)}² ={' '}
            {fmt(kappa * v * v, 2)}
          </div>
        </div>
        <DemoCallout>
          <MathText>{Math.abs(aT) < 0.02 * Math.hypot(s.ax, s.ay)
            ? `At ${phase < T / 4 || phase > (3 * T) / 4 ? 'perihelion' : 'aphelion'} the pull of the sun is exactly sideways to the motion: a_T = 0, so the speed is momentarily not changing, and all of the acceleration goes into bending the path.`
            : aT > 0
              ? 'Falling towards the sun: part of the pull points along the motion (a_T > 0), so the planet speeds up, and its sectors grow short and wide.'
              : 'Climbing away from the sun: part of the pull points backwards (a_T < 0), so the planet slows down, and its sectors grow long and thin.'}</MathText>
        </DemoCallout>
        <LabeledSlider label="Eccentricity e" value={e} min={0} max={0.9} step={0.01} onValueChange={setE} displayValue={e.toFixed(2)} />
        <LabeledSlider label="Years per second" value={rate} min={0.03} max={0.4} step={0.01} onValueChange={setRate} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<number>
            aria-label="Sectors per orbit"
            value={sectors}
            onValueChange={setSectors}
            options={[8, 12, 16].map((n) => ({ value: n, label: `${n} sectors` }))}
          />
          <ActionButton primary onClick={() => setRunning((x) => !x)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ToggleButton pressed={showVectors} onPressedChange={setShowVectors}>
            v and a
          </ToggleButton>
          <ToggleButton pressed={split} onPressedChange={setSplit} disabled={!showVectors}>
            Split a into a<sub>T</sub> + a<sub>N</sub>
          </ToggleButton>
        </div>
        <DemoNote>
          Units: AU and years, with GM = 4π² AU³/yr², so every orbit with a = 1 AU takes exactly one year,
          whatever its eccentricity (Kepler’s third law). Positions come from solving Kepler’s equation, and
          the sector areas are measured from the drawn polygons, not from the law. The velocity arrow is to
          scale; the acceleration arrow’s length grows like √|a| so that it stays visible far from the
          sun, but its direction and its split into a<sub>T</sub> and a<sub>N</sub> are exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
