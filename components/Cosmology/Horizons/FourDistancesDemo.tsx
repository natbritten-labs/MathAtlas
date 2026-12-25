'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { distances, LY, OURS, timeline } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, layout, Legend, Pair, Panel, SMALL, Stage, trace, type Axes } from '../shared/kit';

const T = timeline(OURS)!;
const LINES = [
  { key: 'now', name: 'distance today', colour: INK.here },
  { key: 'travel', name: 'way the light went', colour: INK.light },
  { key: 'angular', name: 'distance by apparent size, and when the light left', colour: INK.model },
  { key: 'luminosity', name: 'distance by apparent brightness', colour: INK.gas },
] as const;
const AXES: Axes = { x: [0.02, 1100], y: [0.2, 200], logX: true, logY: true, xTicks: [0.1, 1, 10, 100, 1000], yTicks: [1, 10, 100], xName: 'redshift', yName: 'billions of light years', left: 34 };
const CURVES = LINES.map((l) => trace((z) => distances(T, z)[l.key], 0.02, 1100, 180, true));
/** Where a galaxy looks smallest. */
const SMALLEST = CURVES[2].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
/** Four ways to say how far a galaxy is, and what the galaxy looks like. */
export function FourDistancesDemo() {
  const [logz, setLogz] = useState(0);
  const z = 10 ** logz;
  const d = useMemo(() => distances(T, z), [z]);
  // A galaxy like the Milky Way, 100,000 light years across.
  const size = ((100000 / (d.angular * 1e9)) * 180 * 3600) / Math.PI;
  const dim = (distances(T, 0.1).luminosity / d.luminosity) ** 2;
  const mpc = (v: number) => `${Number((v * 1000) / LY).toLocaleString('en-GB', { maximumFractionDigits: 0 })} Mpc`;
  const drag = (x: number, w: number, h: number) => setLogz(clamp(Math.log10(layout(w, h, AXES).atX(x)), -1.5, 3.03));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Four distances">
          <Stage<true>
            label="Four kinds of distance against redshift"
            height={(w) => clamp(w * 0.85, 300, 400)}
            pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              CURVES.forEach((pts, i) => c.curve(pts, LINES[i].colour, 2.4, i === 1 ? [6, 3] : []));
              c.upright(z, INK.axis, [], 1.4);
              LINES.forEach((l) => c.dot(z, d[l.key], l.colour, 5));
            }}
          />
        </Panel>
        <Panel title="A galaxy as wide as ours, seen from here">
          <Stage
            label="The galaxy as it would look at this redshift"
            height={(w) => clamp(w * 0.85, 300, 400)}
            draw={(ctx, w, h) => {
              const [cx, cy] = [w / 2, h / 2 - 8];
              // The field of view is 20 seconds of arc.
              const r = Math.min(4 * w, ((size / 20) * w) / 2);
              const bright = clamp(0.5 + 0.13 * Math.log10(dim), 0.12, 1);
              const k = clamp(Math.log10(1 + z) * 1.1, 0, 1);
              const colour = (a: number) => `rgba(255, ${Math.round(236 - 170 * k)}, ${Math.round(215 - 205 * k)}, ${a})`;
              const n = Math.round(clamp(r * 8, 60, 1600));
              for (let i = 0; i < n; i++) {
                const s = Math.sqrt((i + 0.5) / n);
                const q = 5.4 * s + (i % 2) * Math.PI + 0.45 * Math.sin(i * 12.99);
                ctx.fillStyle = colour(bright * (1.1 - 0.8 * s));
                const e = Math.max(1, r / 60);
                ctx.fillRect(cx + r * s * Math.cos(q), cy + 0.55 * r * s * Math.sin(q), e, e);
              }
              disc(ctx, cx, cy, Math.max(1, r * 0.12), colour(Math.min(1, 0.35 + bright * 1.5)));
              ctx.fillStyle = INK.here;
              ctx.fillRect(14, h - 14, w / 4, 2);
              label(ctx, '5 seconds of arc', 14, h - 25, INK.dim, 'left', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>{LINES.map((l, i) => <Key key={l.key} colour={l.colour} dashed={i === 1}>{l.name}</Key>)}</Legend>
        <LabeledSlider label="Redshift" value={logz} min={-1.5} max={3.03} step={0.01} displayValue={`z = ${fmt(z, z < 1 ? 2 : z < 20 ? 1 : 0)}`} onValueChange={setLogz} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogz(Math.log10(SMALLEST))}>Where it looks smallest</ActionButton>
          <ActionButton onClick={() => setLogz(Math.log10(14.44))}>As far as MoM-z14</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(d.now, 1)} bn ly`} label={`today, ${mpc(d.now)}`} />
          <DemoStat value={`${fmt(d.travel, 1)} bn ly`} label="covered by the light, in as many years" />
          <DemoStat value={d.angular < 0.1 ? `${fmt(d.angular * 1000, 0)} m ly` : `${fmt(d.angular, 1)} bn ly`} label="by its size, and also its distance then" />
          <DemoStat value={`${Number(d.luminosity.toPrecision(3)).toLocaleString('en-GB')} bn ly`} label="by its brightness" />
        </div>
        <Callout>
          {z < 0.12 ? <>So near, all four agree within {fmt((100 * (d.luminosity - d.angular)) / d.angular, 0)}%, and nobody needs to ask which one is meant.</> : z < SMALLEST * 0.93 ? <>The four part company. None is wrong. They answer different questions, and a news story that says “{fmt(d.travel, 0)} billion light years away” usually means the way the light went.</> : z < SMALLEST * 1.07 ? <>Here a galaxy looks as small as it ever will: about {fmt(size, 1)} seconds of arc.</> : <>Past z = {fmt(SMALLEST, 1)} the galaxy looks larger again as it gets farther away. When its light left, everything was closer together, and it stood only {d.then < 0.1 ? `${fmt(1000 * d.then, 0)} million` : `${fmt(d.then, 1)} billion`} light years from us. It is also dreadfully faint.{z > 30 ? ' There were no galaxies yet at this redshift: the picture shows the geometry only.' : ''}</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
