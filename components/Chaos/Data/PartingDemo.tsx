'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { delayed, nearest, parting, slopeOver } from '@/lib/chaos/series';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Panel, Stage } from '../shared/kit';
import { CREDIT, lorenzX, scrambled, STEP_US, wire } from './signals';

const SOURCES = {
  circuit: { name: 'Real circuit', data: () => wire(0), step: STEP_US, lag: 6, ahead: 180, fit: [40, 160], show: 620, unit: 'µs', range: [-6, 0], unitName: 'microseconds', ticks: [0, 1, 2, 3] },
  lorenz: { name: 'Lorenz, one variable', data: lorenzX, step: 0.02, lag: 8, ahead: 300, fit: [60, 160], show: 520, unit: 'unit of time', range: [-2, 3.5], unitName: 'time', ticks: [0, 2, 4, 6] },
  noise: { name: 'Disguised noise', data: scrambled, step: STEP_US, lag: 6, ahead: 180, fit: [40, 160], show: 180, unit: 'µs', range: [-6, 0], unitName: 'microseconds', ticks: [0, 1, 2, 3] },
} as const;
type Id = keyof typeof SOURCES;
/** In a long recording the same situation nearly comes back. What follows shows how fast twins part. */
export function PartingDemo() {
  const [id, setId] = useState<Id>('circuit');
  const [ends, setEnds] = useState<readonly [number, number]>(SOURCES.circuit.fit);
  const [pick, setPick] = useState(9);
  const s = SOURCES[id];
  const v = s.data();
  const curve = useMemo(() => parting(v, 3, s.lag, 60, s.ahead, 700), [v, s]);
  const { slope, at } = slopeOver(curve, ...ends);
  const rate = slope / s.step;
  const twin = useMemo(() => {
    const rows = delayed(v, 3, s.lag);
    const n = rows.length / 3 - s.show;
    const i = Math.floor(((pick * 0.618034) % 1) * n);
    return { i, j: nearest(rows, 3, i, 60, n).index };
  }, [v, s, pick]);
  const [lo, hi] = useMemo(() => [Math.min(...v), Math.max(...v)], [v]);
  // How straight the chosen stretch is: the farthest that the curve strays from the line.
  let stray = 0;
  for (let k = ends[0]; k <= ends[1]; k++) stray = Math.max(stray, Math.abs(curve[k] - at - slope * k));
  // Near the end the twins are as far apart as the shape allows, and the climb is over.
  const over = slope < 0.5 * slopeOver(curve, s.fit[0], s.fit[1]).slope;
  const last = s.ahead * s.step;
  const change = (x: Id) => {
    setId(x);
    setEnds(SOURCES[x].fit);
  };
  return (
    <DemoFrame>
      <Panel title="Two moments in the recording that looked alike, and what came next">
        <Stage
          label="Two stretches of the same recording that begin alike"
          height={(w) => clamp(w * 0.28, 170, 230)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, s.show * s.step], y: [lo, hi], xTicks: s.show * s.step > 6 ? [0, 2, 4, 6, 8, 10].filter((q) => q <= s.show * s.step) : s.ticks, xName: s.unitName, left: 16 });
            const part = (i: number) => Array.from({ length: s.show + 1 }, (_, k): [number, number] => [k * s.step, v[i + k]]);
            c.curve(part(twin.i), INK.one, 2.2);
            c.curve(part(twin.j), INK.two, 2.2, [6, 3]);
          }}
        />
      </Panel>
      <Panel title="Distance between twins, averaged over 700 pairs">
        <Stage
          label="Average logarithm of the distance over time, with a straight line fitted to the chosen stretch"
          height={(w) => clamp(w * 0.4, 240, 320)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, last], y: s.range, xTicks: s.ticks, yTicks: Array.from({ length: Math.floor(s.range[1]) - Math.ceil(s.range[0]) + 1 }, (_, i) => Math.ceil(s.range[0]) + i), xName: s.unitName, yName: 'logarithm of the distance' });
            c.upright(ends[0] * s.step, INK.dim, [3, 4]);
            c.upright(ends[1] * s.step, INK.dim, [3, 4]);
            c.curve(Array.from(curve, (y, k) => [k * s.step, y]), INK.crowd, 2.4);
            c.curve([[ends[0] * s.step, at + slope * ends[0]], [ends[1] * s.step, at + slope * ends[1]]], INK.limit, 3.2);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>one moment</Key>
          <Key colour={INK.two} dashed>its twin</Key>
          <Key colour={INK.crowd}>average over pairs</Key>
          <Key colour={INK.limit}>line fitted between the marks</Key>
        </Legend>
        <OptionGroup aria-label="Recording" value={id} onValueChange={change} options={(Object.keys(SOURCES) as Id[]).map((k) => ({ value: k, label: SOURCES[k].name }))} />
        <LabeledSlider label="Another pair of twins" value={pick} min={1} max={40} onValueChange={setPick} />
        <LabeledSlider label="Fit from" value={ends[0]} min={0} max={s.ahead - 30} step={5} displayValue={`${fmt(ends[0] * s.step)}`} onValueChange={(x) => setEnds([x, Math.max(ends[1], x + 30)])} />
        <LabeledSlider label="Fit to" value={ends[1]} min={30} max={s.ahead} step={5} displayValue={`${fmt(ends[1] * s.step)}`} onValueChange={(x) => setEnds([Math.min(ends[0], x - 30), x])} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(rate, 2)} label={`exponent, per ${s.unit}`} />
          <DemoStat value={rate > 0.02 ? `${fmt(Math.LN2 / rate, 2)} ${id === 'lorenz' ? '' : 'µs'}` : 'does not double'} label="time in which a distance doubles" />
        </div>
        <Callout>
          {id === 'noise'
            ? 'Twins in the noise jump apart at once and then stay about as far apart as any two moments. There is no straight climb, so any slope that you fit means nothing.'
            : over
              ? 'On this stretch the distances have nearly stopped growing, because the shape has only a certain size. The slope here says nothing about the chaos. Move the marks towards the start.'
              : `${id === 'lorenz' ? 'From one variable alone we can measure how chaotic the whole system is. The equations themselves give 0.906.' : 'Twins in the circuit drift apart steadily, which is the mark of chaos. Nobody needed to know the circuit’s equations.'} ${stray > 0.18 ? 'But the stretch you chose is not straight, so this slope is no fair measure. Leave out the start and the end.' : 'Move the marks and the number changes somewhat: an exponent from data is an estimate.'}`}
        </Callout>
        <DemoNote>Method of Michael Rosenstein, James Collins and Carlo De Luca (1993), with three delayed readings. {CREDIT}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
