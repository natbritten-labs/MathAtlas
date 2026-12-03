'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Flight, aimShell, eastwardDrop, fly, shellDrift } from '@/lib/mechanics/frames';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { dot2, vec2, vec3 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, clamp, dashed, ring } from '../Rotation/shared';
import { figure, polyline } from './shared';

/**
 * A dropped stone and a fired shell on the turning Earth, each stepped with
 * RK4 in the ground's frame with gravity and the Coriolis acceleration
 * (`fly`), and compared with the first-order formulas. Sideways distances
 * are magnified in the drawings.
 */

const FLIGHT = 4; // s in which the shell's flight is replayed
const BLOW_UP = 40; // magnification of the shell's sideways drift

/** Position along a computed flight at time t. */
function at(flight: Flight, t: number) {
  const { path } = flight;
  if (t >= flight.time) return flight.landing;
  let lo = 0;
  let hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const s = (t - path[lo].t) / (path[hi].t - path[lo].t);
  const a = path[lo].p;
  const b = path[hi].p;
  return vec3(a.x + s * (b.x - a.x), a.y + s * (b.y - a.y), a.z + s * (b.z - a.z));
}

export function FallingPanel() {
  const [latitude, setLatitude] = useState(0);
  const [height, setHeight] = useState(100);
  const [speed, setSpeed] = useState(500);
  const [elevation, setElevation] = useState(45);
  const [bearing, setBearing] = useState(0);
  const [shellLatitude, setShellLatitude] = useState(48.85);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const clock = useRef(0);
  const [tick, setTick] = useState(0);
  const aiming = useRef(false);

  const phi = latitude * DEG;
  const shellPhi = shellLatitude * DEG;
  const drop = useMemo(() => fly(vec3(0, 0, height), vec3(), phi), [height, phi]);
  const shot = useMemo(() => aimShell(speed, elevation * DEG, bearing * DEG), [speed, elevation, bearing]);
  const shell = useMemo(() => fly(vec3(), shot.velocity, shellPhi), [shot, shellPhi]);
  const dropEast = eastwardDrop(height, phi);
  const drift = shellDrift(shot, shellPhi);
  const measuredDrift = dot2(vec2(shell.landing.x, shell.landing.y), shot.right);
  const range = Math.hypot(shell.landing.x, shell.landing.y);

  const cycle = Math.max(FLIGHT, drop.time) + 2;
  const advance = (dt: number) => {
    clock.current = (clock.current + dt) % cycle;
    setTick((n) => (n + 1) % 1_000_000);
  };
  useAnimationLoop((dt) => advance(dt * (slow ? 0.25 : 1)), running);
  const t = clock.current;

  const towerRef = useCanvas(
    (ctx, width, h) => {
      const top = 46;
      const ground = h - 58;
      const x0 = width * 0.3;
      const sy = (z: number) => ground - (z / height) * (ground - top);
      // Horizontal scale in centimetres, chosen so the formula's landing point sits well clear of the tower's foot.
      const most = Math.max(dropEast * 100, 0.05);
      const unit = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((u) => most / u <= 6) ?? 50;
      const k = (width * 0.6) / (7 * unit); // px per cm
      const sx = (x: number) => x0 + x * 100 * k;
      ctx.fillStyle = 'rgba(71, 85, 105, 0.45)';
      ctx.fillRect(x0 - 36, top, 30, ground - top);
      ctx.fillRect(x0 - 36, top - 6, 40, 6);
      ctx.fillStyle = INK.grid;
      ctx.fillRect(0, ground, width, 3);
      dashed(ctx, x0, top, x0, ground, INK.muted, 1, [3, 5]);
      for (let i = 0; i <= 6; i++) {
        ctx.fillStyle = INK.axis;
        ctx.fillRect(x0 + i * unit * k - 0.5, ground, 1, 8);
        if (i % 2 === 0) label(ctx, `${Number((i * unit).toPrecision(3))}`, x0 + i * unit * k, ground + 18, INK.dim, 'center');
      }
      label(ctx, 'distance east of the plumb line (cm)', width / 2, ground + 38, INK.dim, 'center');
      const now = Math.min(t, drop.time);
      polyline(
        ctx,
        drop.path.filter((s) => s.t <= now).map((s) => [sx(s.p.x), sy(s.p.z)] as [number, number]),
        INK.body,
        2,
      );
      // The formula's landing point.
      dashed(ctx, sx(dropEast), ground - 26, sx(dropEast), ground, INK.exact, 2, [4, 3]);
      const p = at(drop, now);
      disc(ctx, sx(p.x), sy(p.z), 6, INK.body);
      if (now > 0.05 && now < drop.time) {
        // Along the path as drawn, with its sideways part magnified like everything else here.
        const earlier = at(drop, now - 0.04);
        const dx = sx(p.x) - sx(earlier.x);
        const dy = sy(p.z) - sy(earlier.z);
        const unit = Math.min(46, G_EARTH * now * 1.2) / (Math.hypot(dx, dy) || 1);
        arrow(ctx, sx(p.x), sy(p.z), dx * unit, dy * unit, INK.velocity, 2);
      }
      label(ctx, `dropped from ${fixed(height, 0)} m; east is to the right`, 10, 14, INK.text);
      label(ctx, `${fixed(now, 2)} s`, width - 10, 14, INK.dim, 'right');
    },
    [tick, height, latitude],
  );

  const mapRef = useCanvas(
    (ctx, width, h) => {
      const cx = width / 2;
      const cy = h / 2 + 6;
      const reach = Math.min(width, h) / 2 - 34;
      const k = reach / ((1.02 * speed * speed) / G_EARTH);
      ring(ctx, cx, cy, range * k, INK.grid, 1);
      for (const [text, x, y] of [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]] as const)
        label(ctx, text, cx + x * (reach + 12), cy + y * (reach + 12), INK.dim, 'center');
      const forward = vec2(Math.sin(bearing * DEG), Math.cos(bearing * DEG));
      const place = (x: number, y: number): [number, number] => {
        const along = x * forward.x + y * forward.y;
        const side = (x * shot.right.x + y * shot.right.y) * BLOW_UP;
        // Magnified sideways, so cap the drawing at the edge of the picture.
        const s = clamp(side, -reach / k, reach / k);
        return [cx + (along * forward.x + s * shot.right.x) * k, cy - (along * forward.y + s * shot.right.y) * k];
      };
      const now = Math.min(t / FLIGHT, 1) * shell.time;
      const aim = [cx + forward.x * range * k, cy - forward.y * range * k] as const;
      dashed(ctx, cx, cy, aim[0], aim[1], INK.muted, 1.2, [4, 5]);
      ring(ctx, aim[0], aim[1], 7, INK.muted, 1.5);
      polyline(
        ctx,
        shell.path.filter((s) => s.t <= now).map((s) => place(s.p.x, s.p.y)),
        INK.body,
        2.5,
      );
      const predicted = place(forward.x * range + shot.right.x * drift, forward.y * range + shot.right.y * drift);
      ring(ctx, predicted[0], predicted[1], 9, INK.exact, 2, [4, 3]);
      const p = at(shell, now);
      const [px, py] = place(p.x, p.y);
      disc(ctx, px, py, 5, INK.body);
      figure(ctx, cx, cy + 8, 18, INK.text);
      label(ctx, 'fired: map from above', 10, 14, INK.text);
      label(ctx, `sideways ×${BLOW_UP}; drag to aim`, width - 10, 14, INK.dim, 'right');
      label(ctx, `height ${fixed(p.z / 1000, 1)} km`, 10, h - 10, INK.dim);
      label(ctx, `${fixed(now, 0)} s`, width - 10, h - 10, INK.dim, 'right');
    },
    [tick, speed, elevation, bearing, shellLatitude],
  );

  const aimAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const dx = x - e.currentTarget.clientWidth / 2;
    const dy = e.currentTarget.clientHeight / 2 + 6 - y;
    if (Math.hypot(dx, dy) < 12) return;
    setBearing((Math.round(Math.atan2(dx, dy) / DEG / 5) * 5 + 360) % 360);
    clock.current = 0;
  };
  const again = () => {
    clock.current = 0;
  };
  const changeLatitude = (set: (v: number) => void) => (v: number) => {
    set(v);
    again();
  };
  const north = (v: number) => `${fixed(Math.abs(v), 1)}°${v > 0 ? ' N' : v < 0 ? ' S' : ' (equator)'}`;

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={towerRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`A stone dropped from ${fixed(height, 0)} metres lands ${fixed(drop.landing.x * 100, 2)} centimetres east of the point below it`}
        />
        <canvas
          ref={mapRef}
          className="h-[340px] w-full cursor-crosshair touch-none border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label={`A shell fired on bearing ${bearing} degrees drifts ${fixed(Math.abs(measuredDrift), 1)} metres to the ${measuredDrift >= 0 ? 'right' : 'left'} of its line of fire. Drag to aim`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            aiming.current = true;
            aimAt(e);
          }}
          onPointerMove={(e) => aiming.current && aimAt(e)}
          onPointerUp={() => (aiming.current = false)}
          onPointerCancel={() => (aiming.current = false)}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.025 : 0.1)}
          onReset={() => {
            again();
            setRunning(true);
          }}
          resetLabel="Drop and fire again"
          slow={slow}
          onSlow={setSlow}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <LabeledSlider
              label="Height of the drop"
              value={height}
              displayValue={`${fixed(height, 0)} m`}
              min={10}
              max={500}
              step={10}
              onValueChange={(v) => {
                setHeight(v);
                again();
              }}
            />
            <LabeledSlider label="Latitude of the tower" value={latitude} displayValue={north(latitude)} min={-85} max={85} step={1} onValueChange={changeLatitude(setLatitude)} />
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={`${fixed(dropEast * 100, 3)} cm`} label="east, predicted: ⅓Ωgt³ cos(latitude)" tone="teal" />
              <DemoStat value={`${fixed(drop.landing.x * 100, 3)} cm`} label="east, simulated" />
            </div>
          </div>
          <div className="space-y-4">
            <LabeledSlider
              label="Speed of the shell"
              value={speed}
              displayValue={`${fixed(speed, 0)} m/s`}
              min={200}
              max={1000}
              step={10}
              onValueChange={(v) => {
                setSpeed(v);
                again();
              }}
            />
            <LabeledSlider
              label="Elevation of the gun"
              value={elevation}
              displayValue={`${elevation}°`}
              min={15}
              max={75}
              step={1}
              onValueChange={(v) => {
                setElevation(v);
                again();
              }}
            />
            <LabeledSlider
              label="Bearing, clockwise from north"
              value={bearing}
              displayValue={`${bearing}°`}
              min={0}
              max={355}
              step={5}
              onValueChange={(v) => {
                setBearing(v);
                again();
              }}
            />
            <LabeledSlider label="Latitude of the gun" value={shellLatitude} displayValue={north(shellLatitude)} min={-85} max={85} step={0.05} onValueChange={changeLatitude(setShellLatitude)} />
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={`${fixed(Math.abs(drift), 1)} m ${drift >= 0 ? 'right' : 'left'}`} label="drift, predicted to first order" tone="teal" />
              <DemoStat value={`${fixed(Math.abs(measuredDrift), 1)} m ${measuredDrift >= 0 ? 'right' : 'left'}`} label={`drift, simulated, over ${fixed(range / 1000, 1)} km`} />
            </div>
          </div>
        </div>
        <DemoCallout>
          The top of the tower is farther from the Earth’s axis than its foot, so it moves east a little faster, and a dropped stone keeps that extra speed all the way down: it lands east of
          the plumb line, in both hemispheres. A shell fired north from mid-northern latitudes is also carrying more eastward speed than the ground it flies over, and drifts right;
          in the south the drift is to the left.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>simulated path</Key>
          <Key colour={INK.exact} dashed>
            landing place from the formula
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          Sideways distances are magnified: the drop’s scale is in centimetres, and the shell’s drift is drawn {BLOW_UP} times too large and cut off at the edge. Idealised: no air resistance, which
          matters enormously for a real shell, and level ground with uniform gravity (on these ranges the Earth’s curvature matters too). The Coriolis effect is real but small beside wind. Near the equator a shell fired north at 45° drifts the other way, to the west, because it lags
          behind as it climbs. Stepped with RK4.
        </DemoNote>
      </DemoControls>
    </>
  );
}
