'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { cycloidPoint, layeredPath } from '@/lib/mechanics/action';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, line, polyline } from './shared';

/**
 * Johann Bernoulli's solution of the brachistochrone: light bending through
 * layers in which its speed is that of a falling bead follows the cycloid.
 */

const R = 1;
const DEPTH = 1.9;
const END = Math.acos(1 - DEPTH / R);
const HOLD = 0.7;
const COUNTS = [2, 4, 8, 16, 60].map((value) => ({ value, label: `${value} layers` }));

export function LayersPanel() {
  const [n, setN] = useState(4);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(true);
  const [clock, setClock] = useState(0);

  const { path, speeds, times } = useMemo(() => {
    const p = layeredPath(R, DEPTH, n);
    const v = p.slice(1).map((q, i) => Math.sqrt(2 * G_EARTH * ((p[i].y + q.y) / 2)));
    const t = [0];
    for (let i = 0; i < n; i++) t.push(t[i] + Math.hypot(p[i + 1].x - p[i].x, p[i + 1].y - p[i].y) / v[i]);
    return { path: p, speeds: v, times: t };
  }, [n]);
  const exactTime = END * Math.sqrt(R / G_EARTH);
  const exactX = cycloidPoint({ r: R, turn: END }, END).x;
  const total = times[n];
  const longest = Math.max(total, exactTime);
  const sine = (i: number) => (path[i + 1].x - path[i].x) / Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);

  useAnimationLoop((dt) => setClock((t) => (t + dt * (slow ? 0.25 : 1)) % (longest + HOLD)), running);

  const ref = useCanvas(
    (ctx, width, height) => {
      const scale = Math.min((width - 60) / 3.2, (height - 36) / 2);
      const left = Math.max(24, width / 2 - 1.6 * scale);
      const at = (p: Vec2): [number, number] => [left + p.x * scale, 18 + p.y * scale];
      const h = DEPTH / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.3 - 0.26 * Math.sqrt((i + 0.5) / n)})`;
        ctx.fillRect(0, 18 + i * h * scale, width, h * scale);
        if (n <= 16) {
          line(ctx, 0, 18 + i * h * scale, width, 18 + i * h * scale, INK.grid, 1);
          label(ctx, `${fixed(speeds[i], 2)} m/s`, width - 10, 18 + (i + 0.5) * h * scale, INK.dim, 'right');
        }
      }
      const curve = Array.from({ length: 121 }, (_, i) => at(cycloidPoint({ r: R, turn: END }, (i / 120) * END)));
      polyline(ctx, curve, INK.exact, 2, [7, 5]);
      polyline(ctx, path.map(at), INK.velocity, 2.5);
      // A pulse of light in the layers and a bead on the cycloid, released together.
      let i = 0;
      while (i < n - 1 && times[i + 1] < clock) i++;
      const f = clamp((clock - times[i]) / (times[i + 1] - times[i]), 0, 1);
      disc(ctx, ...at(vec2(path[i].x + f * (path[i + 1].x - path[i].x), path[i].y + f * (path[i + 1].y - path[i].y))), 6, INK.velocity);
      disc(ctx, ...at(cycloidPoint({ r: R, turn: END }, Math.min(END, clock * Math.sqrt(G_EARTH / R)))), 6, INK.body);
      label(ctx, `${fixed(Math.min(clock, longest), 2)} s`, 12, height - 14, INK.text);
    },
    [n, clock],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Light passing through ${n} layers, faster in each lower one, beside the cycloid`}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => setClock((t) => (t + 0.02) % (longest + HOLD))} slow={slow} onSlow={setSlow} />
        <OptionGroup options={COUNTS} value={n} onValueChange={setN} aria-label="Number of layers" />
        <LabeledSlider label="Number of layers" value={n} min={1} max={60} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(sine(0) / speeds[0], 5)} s/m`} label="sin θ ÷ speed in the top layer" />
          <DemoStat value={`${fixed(sine(n - 1) / speeds[n - 1], 5)} s/m`} label="sin θ ÷ speed in the bottom layer" />
          <DemoStat value={`${fixed(path[n].x, 3)} m`} label={`sideways distance (cycloid: ${fixed(exactX, 3)} m)`} tone="blue" />
          <DemoStat value={`${fixed(total, 3)} s`} label={`light’s time (bead on the cycloid: ${fixed(exactTime, 3)} s)`} tone="blue" />
        </div>
        <DemoCallout>
          {n < 30 ? (
            <>At each boundary the light bends by Snell’s law, so that sin θ ÷ speed never changes. Add layers.</>
          ) : (
            <>
              With many thin layers the path of quickest light is the cycloid, the wire of quickest descent. In one stroke
              Bernoulli had turned a problem about beads into one about light.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.velocity}>light through the layers</Key>
          <Key colour={INK.exact} dashed>
            cycloid
          </Key>
          <Key colour={INK.body}>bead on the cycloid</Key>
        </Legend>
        <DemoNote>
          The speed in each layer is √(2g × depth) at its middle: what a bead has after falling that far. Light this slow is
          imaginary; only its way of choosing a path is borrowed. The wheel drawing the cycloid has radius {fixed(R, 0)} m, and
          the last bit, near the lowest point where light would turn back upwards, is left out.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
