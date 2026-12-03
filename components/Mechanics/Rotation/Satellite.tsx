'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { G_NEWTON } from '@/lib/mechanics/integrators';
import {
  MOON_DISTANCE,
  M_EARTH,
  R_EARTH,
  centripetalAcceleration,
  circularOrbitPeriod,
  circularOrbitSpeed,
  gravityAt,
} from '@/lib/mechanics/rotation';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, namedArrow, ring, useSimulation } from './shared';

/**
 * A satellite in a circular orbit: gravity is the string. Setting the
 * gravitational pull GMm/r² equal to the mv²/r the circle needs gives the
 * one speed that works at each distance (`circularOrbitSpeed`). The picture
 * is to scale; the clock is not.
 */

const LAP_SECONDS = 8; // one orbit on screen takes this long, whatever its real period

const PRESETS: { name: string; radius: number }[] = [
  { name: 'Space station, 400 km up', radius: R_EARTH + 400e3 },
  { name: 'Navigation satellites, 20,200 km up', radius: R_EARTH + 20.2e6 },
  { name: 'Geostationary, 35,786 km up', radius: R_EARTH + 35.786e6 },
  { name: 'The Moon’s distance', radius: MOON_DISTANCE },
];

const LOG_MIN = Math.log10((R_EARTH + 200e3) / R_EARTH);
const LOG_MAX = Math.log10(MOON_DISTANCE / R_EARTH);

function duration(seconds: number): string {
  if (seconds < 2 * 3600) return `${fixed(seconds / 60, 1)} min`;
  if (seconds < 3 * 86400) return `${fixed(seconds / 3600, 2)} h`;
  return `${fixed(seconds / 86400, 2)} days`;
}

export function Satellite() {
  const [radius, setRadius] = useState(PRESETS[0].radius);
  const [running, setRunning] = useState(true);
  const angle = useRef(0);
  const { tick, advance, redraw } = useSimulation(
    (h) => {
      angle.current += (2 * Math.PI * h) / LAP_SECONDS;
    },
    running,
  );

  const speed = circularOrbitSpeed(M_EARTH, radius);
  const period = circularOrbitPeriod(M_EARTH, radius);
  const gravity = gravityAt(M_EARTH, radius);
  const needed = centripetalAcceleration(speed, radius);
  const altitude = radius - R_EARTH;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const orbit = Math.min(width, height) * 0.36;
      const earth = Math.max(2, (R_EARTH / radius) * orbit);
      ring(ctx, cx, cy, orbit, INK.grid, 1.5);
      disc(ctx, cx, cy, earth, '#1d4ed8');
      ring(ctx, cx, cy, earth, '#93c5fd', 1);
      label(ctx, 'Earth', cx, cy + earth + 12, INK.dim, 'center');
      const sx = cx + orbit * Math.cos(angle.current);
      const sy = cy - orbit * Math.sin(angle.current);
      disc(ctx, sx, sy, 5, INK.body);
      const tx = -Math.sin(angle.current);
      const ty = Math.cos(angle.current);
      namedArrow(ctx, sx, sy, tx * 56, -ty * 56, INK.velocity, 'v', 2.5);
      const pull = Math.min(orbit - earth - 8, 62);
      namedArrow(ctx, sx, sy, -Math.cos(angle.current) * pull, Math.sin(angle.current) * pull, INK.force, 'gravity', 3);
      label(ctx, `to scale; one lap on screen is ${duration(period)}`, 10, 14, INK.dim);
    },
    [tick, radius],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[320px] w-full"
          role="img"
          aria-label={`A satellite in a circular orbit ${fixed(altitude / 1000, 0)} kilometres above the Earth, drawn to scale. Its velocity is along the orbit and gravity pulls it towards the Earth. Speed ${fixed(speed / 1000, 2)} kilometres per second, period ${duration(period)}`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => advance(1 / 10)}
          onReset={() => {
            angle.current = 0;
            redraw();
          }}
        />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <ActionButton key={preset.name} primary={Math.abs(radius - preset.radius) < 1} onClick={() => setRadius(preset.radius)}>
              {preset.name}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="Distance from the centre of the Earth"
          value={Math.log10(radius / R_EARTH)}
          displayValue={`${fixed(radius / 1e6, radius < 2e7 ? 2 : 0)} thousand km (${fixed(radius / R_EARTH, 2)} Earth radii)`}
          min={LOG_MIN}
          max={LOG_MAX}
          step={(LOG_MAX - LOG_MIN) / 400}
          onValueChange={(v) => setRadius(R_EARTH * 10 ** v)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(speed / 1000, 3)} km/s`} label="orbital speed, √(GM ÷ r)" />
          <DemoStat value={duration(period)} label="time for one orbit, 2πr ÷ v" />
          <DemoStat value={`${fixed(gravity, 4)} m/s²`} label="gravity’s pull per kilogram there, GM ÷ r²" tone="rose" />
          <DemoStat value={`${fixed(needed, 4)} m/s²`} label="acceleration the circle needs, v² ÷ r" tone="violet" />
        </div>
        <DemoCallout>
          Nothing holds a satellite up, and gravity has not gone away: {fixed(altitude / 1000, 0)} km above the ground it is
          still {sig(gravity, 3)} m/s², {sig((100 * gravity) / gravityAt(M_EARTH, R_EARTH), 3)}% of its value at the surface.
          The satellite is falling the whole time. It is also moving sideways at {fixed(speed / 1000, 2)} km/s, exactly fast
          enough that the ground curves away beneath it as quickly as it falls. Gravity plays the part of the string, and the
          speed is the one for which v² ÷ r equals gravity’s pull.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>satellite</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>gravity, the only force on it</Key>
        </Legend>
        <DemoNote>
          Computed from G = {(G_NEWTON * 1e11).toFixed(4)} × 10⁻¹¹ N·m²/kg², the Earth’s mass 5.9722 × 10²⁴ kg and its mean radius
          6371 km, for a circular orbit round a fixed, perfectly round Earth with no air. The Moon’s real period against the
          stars is 27.32 days; the small difference is mostly because the Moon is heavy enough to move the Earth as well.
        </DemoNote>
      </DemoControls>
    </>
  );
}
