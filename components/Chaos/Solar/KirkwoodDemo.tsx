'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ASTEROID_COUNTS } from '@/lib/chaos/data/asteroids';
import { MARS_REACH, resonance } from '@/lib/chaos/solar';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Panel, Stage, tags, trace, useTask } from '../shared/kit';

const COUNT = 300;
const YEARS = 200000;
const MARKS = [[3, 1], [5, 2], [7, 3], [2, 1]] as const;
type Zone = 'belt' | 'gap';
const ZONES: Record<Zone, [number, number]> = { belt: [2.1, 3.4], gap: [2.42, 2.58] };
/** Jupiter's rhythm clears lanes in the asteroid belt: the real belt above, a simulated one below. */
export function KirkwoodDemo() {
  const [zone, setZone] = useState<Zone>('belt');
  const [weight, setWeight] = useState(1);
  const [pick, setPick] = useState(2.5);
  const [from, to] = ZONES[zone];
  const { result, busy, fresh } = useTask('belt', { count: COUNT, from, to, weight, jupiterE: 0.0484, years: YEARS, seed: 3 }, `${zone} ${weight}`);
  const x: [number, number] = zone === 'belt' ? [2.0, 3.5] : [2.41, 2.59];
  const xTicks = zone === 'belt' ? [2, 2.5, 3, 3.5] : [2.42, 2.46, 2.5, 2.54, 2.58];
  const lost = result ? result.lost.filter(Boolean).length : 0;
  const nearest = result ? result.start.reduce((b, a, i) => (Math.abs(a - pick) < Math.abs(result.start[b] - pick) ? i : b), 0) : 0;
  const inGap = (a: number) => Math.abs(a - resonance(3, 1)) < 0.02;
  const wide = (w: number) => clamp(w * 0.3, 160, 230);
  return (
    <DemoFrame>
      <Panel title="The real belt: 62,758 asteroids">
        <Stage
          label="Number of real asteroids by distance from the Sun"
          height={wide}
          draw={(ctx, w, h) => {
            const shown = ASTEROID_COUNTS.map((n, i) => ({ a: 2 + i / 100, n })).filter((b) => b.a + 0.01 > x[0] && b.a < x[1]);
            const top = Math.max(...shown.map((b) => b.n)) * 1.25;
            const c = chart(ctx, w, h, { x, y: [0, top], xTicks, yTicks: [0, 500, 1000, 1500].filter((v) => v < top), yName: 'asteroids per 0.01 AU', left: 42, bottom: 24 });
            for (const b of shown) c.bar(b.a, b.a + 0.01, b.n, INK.real);
            const tag = tags(ctx, w);
            for (const [p, q] of MARKS) {
              const a = resonance(p, q);
              if (a < x[0] || a > x[1]) continue;
              c.upright(a, INK.limit);
              tag(`${p} : ${q}`, c.X(a), c.top + 6, INK.limit, 'center');
            }
          }}
        />
      </Panel>
      <Panel title={`A belt of ${COUNT} made-up asteroids, ${result ? Math.round(result.years).toLocaleString('en-US') : 0} years on`}>
        <Stage
          label="How stretched each simulated orbit has become, by its first distance. Tap to pick an asteroid."
          height={(w) => clamp(w * 0.42, 230, 330)}
          pointer={{
            start: (px, _y, w) => {
              setPick(clamp(x[0] + ((px - 42) / (w - 56)) * (x[1] - x[0]), from, to));
              return {};
            },
            move: (px, _y, _s, w) => setPick(clamp(x[0] + ((px - 42) / (w - 56)) * (x[1] - x[0]), from, to)),
          }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x, y: [0, 0.6], xTicks, yTicks: [0, 0.2, 0.4, 0.6], xName: 'distance from the Sun at the start, AU (Earth = 1)', yName: 'most stretched so far (0 = circle)', left: 42 });
            for (const [p, q] of MARKS) c.upright(resonance(p, q), INK.limit);
            c.curve(trace((a) => 1 - MARS_REACH / a, x[0], x[1]), INK.two, 1.6, [6, 4]);
            result?.start.forEach((a, i) => c.dot(a, Math.min(0.59, result.top[i]), result.lost[i] ? INK.one : INK.crowd, i === nearest ? 6 : result.lost[i] ? 4 : 2.6));
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.real}>real asteroids</Key>
          <Key colour={INK.crowd} dot>simulated</Key>
          <Key colour={INK.one} dot>lost</Key>
          <Key colour={INK.two} dashed>above this, the orbit reaches that of Mars</Key>
          <Key colour={INK.limit} dashed>in step with Jupiter</Key>
        </Legend>
        <OptionGroup aria-label="Part of the belt" options={[{ value: 'belt', label: 'The whole belt' }, { value: 'gap', label: 'Close to 3 : 1' }]} value={zone} onValueChange={(z) => { setZone(z); setPick(2.5); }} />
        <LabeledSlider label="Mass of Jupiter" value={weight} min={0} max={3} step={0.5} displayValue={weight === 1 ? 'as it is' : `× ${fmt(weight, 1)}`} onValueChange={setWeight} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${lost} of ${COUNT}`} label="lost so far" />
          <DemoStat value={result ? fmt(result.top[nearest], 2) : '—'} label={`stretch of the one that began at ${result ? fmt(result.start[nearest], 3) : '…'} AU`} />
        </div>
        <Callout>
          {weight === 0
            ? 'Without Jupiter nothing happens. Every orbit keeps its shape for ever, and there would be no gaps.'
            : result && inGap(result.start[nearest])
              ? 'This asteroid goes round three times while Jupiter goes round once. So Jupiter’s pulls always come at the same places, and they add up. Its orbit is stretched, relaxes and is stretched again, by amounts that no one can foretell. When it reaches the orbit of Mars, or that of the Earth, its days in the belt are numbered.'
              : 'Most asteroids hardly notice Jupiter: its pulls come at ever new places and cancel out. The towers stand where the times round the Sun form a simple ratio, just where the real belt has gaps.'}
          {busy || !fresh ? ' Still running.' : ''}
        </Callout>
        <DemoNote>The simulation has only the Sun and Jupiter, all in one plane, and {YEARS.toLocaleString('en-US')} years. The real gaps took far longer to become so clean, with the help of Mars, Saturn and the Earth. Counts: numbered asteroids of absolute magnitude below 15, NASA/JPL Small-Body Database, 25 December 2026.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
