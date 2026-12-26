'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { GIANTS } from '@/lib/chaos/solar';
import { Callout, chart, clamp, disc, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, sci, SMALL, Stage, tens, useRunning, useSimLoop, useTask } from '../shared/kit';

const YEARS = 200000;
/** A shift of Jupiter along its orbit, in degrees: about 14 metres. */
const NUDGE = 1e-9;
const WIDE = 48;
/** Make the giant planets heavier until they can no longer live together. */
export function HeavyPlanetsDemo() {
  const [times, setTimes] = useState(25);
  const [at, setAt] = useState(1);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const { result, busy, fresh } = useTask('giants', { times, years: YEARS, nudge: NUDGE }, String(times));
  const done = !!result && fresh && !busy;
  useSimLoop((dt) => setAt((v) => (v >= 1.25 ? 0 : v + dt / 9)), running && done, box);
  const rows = result?.rows ?? [];
  const row = rows[clamp(Math.round(Math.min(1, at) * (rows.length - 1)), 0, Math.max(0, rows.length - 1))];
  const end = Math.max(1, rows.length ? rows[rows.length - 1].t : 1);
  const scale = end >= 1000 ? 1000 : 1;
  const span = end / scale;
  const mid = Number((span / 2).toPrecision(2));
  const last = result?.gap[result.gap.length - 1]?.[1] ?? 0;
  const ending = (b: string | null | undefined, t: number) => (b ? `${b} after ${Math.round(t).toLocaleString('en-US')} years` : `all four are still there after ${YEARS.toLocaleString('en-US')} years`);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={row ? `The orbits after ${Math.round(row.t).toLocaleString('en-US')} years` : 'The orbits'}>
            <Stage
              label="Orbits of the four giant planets seen from above, size and stretch only"
              height={(w) => clamp(w * 0.9, 270, 400)}
              draw={(ctx, w, h) => {
                const s = Math.min(w, h) / 2 / WIDE;
                disc(ctx, w / 2, h / 2, 4, INK.two);
                if (!row) return;
                GIANTS.forEach((g, i) => {
                  const [a, e] = [row.a[i], row.e[i]];
                  if (!(a > 0) || !(e < 1) || a > 400) return;
                  // The band between nearest and farthest approach, since the ellipse turns with time.
                  ctx.globalAlpha = 0.28;
                  ctx.fillStyle = g.colour;
                  ctx.beginPath();
                  ctx.arc(w / 2, h / 2, a * (1 + e) * s, 0, 2 * Math.PI);
                  ctx.arc(w / 2, h / 2, a * (1 - e) * s, 0, 2 * Math.PI, true);
                  ctx.fill('evenodd');
                  ctx.globalAlpha = 1;
                  ctx.strokeStyle = g.colour;
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.arc(w / 2, h / 2, a * s, 0, 2 * Math.PI);
                  ctx.stroke();
                  if (a < WIDE) label(ctx, g.name, w / 2, h / 2 - a * s, g.colour, 'center', SMALL);
                });
              }}
            />
          </Panel>
          <Panel title="Their reach, from nearest to farthest, over time">
            <Stage
              label="Nearest and farthest distance from the Sun of each planet over time"
              height={(w) => clamp(w * 0.9, 270, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, span], y: [3, 100], logY: true, xTicks: [0, mid, 2 * mid <= span ? 2 * mid : span].filter((v, i, l) => l.indexOf(v) === i), xText: (v) => String(Number(v.toPrecision(3))), yTicks: [3, 10, 30, 100], xName: scale === 1000 ? 'thousands of years' : 'years', yName: 'distance from the Sun, AU', left: 32 });
                c.inside(() => {
                  GIANTS.forEach((g, i) => {
                    ctx.fillStyle = g.colour;
                    ctx.globalAlpha = 0.5;
                    const wideBar = Math.max(1.2, (c.right - c.left) / Math.max(1, rows.length));
                    for (const r of rows) {
                      const [a, e] = [r.a[i], r.e[i]];
                      if (!(a > 0) || !(e < 1)) continue;
                      const [y0, y1] = [c.Y(a * (1 + e)), c.Y(Math.max(0.5, a * (1 - e)))];
                      ctx.fillRect(c.X(r.t / scale), y0, wideBar, Math.max(1.2, y1 - y0));
                    }
                  });
                  ctx.globalAlpha = 1;
                });
                if (row) c.upright(row.t / scale, INK.theory, [3, 4]);
              }}
            />
          </Panel>
        </Pair>
        <Panel title="Distance between Jupiter and its twin, which began 14 metres ahead">
          <Stage
            label="Distance between Jupiter in two almost equal systems, on a logarithmic scale"
            height={(w) => clamp(w * 0.28, 170, 220)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, span], y: [1e-11, 100], logY: true, xTicks: [0, mid, 2 * mid <= span ? 2 * mid : span].filter((v, i, l) => l.indexOf(v) === i), xText: (v) => String(Number(v.toPrecision(3))), yTicks: [1e-10, 1e-7, 1e-4, 1e-1], yText: tens, yName: 'AU', left: 44, bottom: 24 });
              if (result) c.curve(result.gap.map(([t, d]) => [t / scale, Math.max(1e-12, d)]), INK.one, 2.2);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          {GIANTS.map((g) => <Key key={g.name} colour={g.colour}>{g.name}</Key>)}
          <Key colour={INK.one}>growing difference</Key>
        </Legend>
        <LabeledSlider label="All four masses multiplied by" value={times} min={1} max={60} displayValue={`× ${times}`} onValueChange={(v) => { setTimes(v); setAt(1); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={result ? withMath(sci(last, 1)) : '—'} label="AU between the twins at the end" />
          <DemoStat value={result ? withMath(sci(result.drift, 0)) : '—'} label="largest relative drift of the energy" />
        </div>
        <Callout>
          {!done
            ? 'Working out the future.'
            : `First system: ${ending(result!.broken, result!.at)}. Its twin: ${ending(result!.twin, result!.twinAt)}. `}
          {done
            ? result!.broken || result!.twin
              ? result!.broken === result!.twin && Math.abs(result!.at - result!.twinAt) < 1
                ? 'They were torn apart before 14 metres could make a difference.'
                : 'Fourteen metres decided how it ended.'
              : last < 1e-4
                ? 'At this mass the planets keep well apart, and even the twins stay close.'
                : 'The twins no longer agree about where Jupiter is, and yet no planet comes near another. Chaotic does not have to mean unstable.'
            : ''}
        </Callout>
        <DemoNote>The real orbits and masses of the four giants, in three dimensions, without the inner planets. “Met” means close enough for their pull on each other to outdo the Sun’s (one Hill radius). The method lets the energy wobble a little but not run away.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
