'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { henon } from '@/lib/chaos/stretch';
import { Callout, chart, clamp, fmt, INK, Key, Legend, Pair, Panel, Stage, useTask } from '../shared/kit';
import { circuitPeaks, CREDIT, echoNoise } from './signals';

const FAKES = 39;
type Id = 'circuit' | 'henon' | 'noise';
const hen = () => {
  let [x, y] = [0.1, 0.1];
  const out: number[] = [];
  for (let i = 0; i < 1224; i++) {
    [x, y] = henon(1.4, x, y);
    if (i >= 200) out.push(x);
  }
  return Float64Array.from(out);
};
/** Two jagged lines that every average calls alike. One of them has a rule. */
export function ChaosOrNoiseDemo() {
  const [id, setId] = useState<Id>('circuit');
  const v = useMemo(() => Array.from(id === 'circuit' ? circuitPeaks() : id === 'henon' ? hen() : echoNoise()), [id]);
  const { result, busy, fresh } = useTask('noise', { v, dim: 2, fakes: FAKES }, id);
  const now = fresh ? result : null;
  const sample = now?.sample ?? null;
  const [lo, hi] = [Math.min(...v), Math.max(...v)];
  const pad = 0.06 * (hi - lo);
  const range = [lo - pad, hi + pad] as const;
  const series = (points: readonly number[] | null, colour: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const c = chart(ctx, w, h, { x: [0, 80], y: range, xTicks: [0, 20, 40, 60, 80], left: 16, bottom: 22, top: 10 });
    if (!points) return;
    c.curve(points.slice(0, 81).map((p, i) => [i, p]), colour, 1.6);
    points.slice(0, 81).forEach((p, i) => c.dot(i, p, colour, 2.2));
  };
  const pairs = (points: readonly number[] | null, colour: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const c = chart(ctx, w, h, { x: range, y: range, xName: 'one reading', yName: 'the next', left: 16 });
    if (points) for (let i = 0; i + 1 < points.length; i++) c.dot(points[i], points[i + 1], colour, 1.7);
  };
  const beaten = now ? now.others.filter((o) => now.real[0] < o[0]).length : 0;
  const done = now ? now.others.length : 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The recording">
          <Stage label="First eighty readings of the recording" height={(w) => clamp(w * 0.4, 130, 180)} draw={series(v, INK.real)} />
          <Stage label="Each reading of the recording against the next" height={(w) => clamp(w * 0.72, 210, 300)} draw={pairs(v.slice(0, 400), INK.real)} />
        </Panel>
        <Panel title="A disguise: same readings, same rhythms, new order">
          <Stage label="First eighty readings of the disguise" height={(w) => clamp(w * 0.4, 130, 180)} draw={series(sample, INK.old)} />
          <Stage label="Each reading of the disguise against the next" height={(w) => clamp(w * 0.72, 210, 300)} draw={pairs(sample, INK.old)} />
        </Panel>
      </Pair>
      <Panel title="How badly the past foretells the future">
        <Stage
          label="Forecast error of the recording and of its disguises"
          height={(w) => clamp(w * 0.32, 210, 260)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0.7, 8.3], y: [0, 1.4], xTicks: [1, 2, 3, 4, 6, 8], yTicks: [0, 0.5, 1], yText: (x) => fmt(x, 1), xName: 'readings ahead', yName: 'error (1 = guessing the average)', left: 32 });
            c.level(1, INK.theory, [4, 4]);
            now?.others.forEach((o) => c.curve(o.map((e, i) => [now.ahead[i], e]), 'rgba(148,163,184,0.45)', 1));
            if (now) {
              c.curve(now.real.map((e, i) => [now.ahead[i], e]), INK.real, 2.6);
              now.real.forEach((e, i) => c.dot(now.ahead[i], e, INK.real, 4));
            }
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.real}>recording</Key>
          <Key colour={INK.old}>{FAKES} disguises</Key>
          <Key colour={INK.theory} dashed>always guessing the average</Key>
        </Legend>
        <OptionGroup aria-label="Recording" value={id} onValueChange={setId} options={[{ value: 'circuit', label: 'Real circuit' }, { value: 'henon', label: 'Hénon’s map' }, { value: 'noise', label: 'Pure noise' }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={now ? fmt(now.real[0]) : '…'} label="error one reading ahead" />
          <DemoStat value={now ? `${beaten} of ${done}` : '…'} label="disguises that do worse" />
        </div>
        <Callout>
          {!now
            ? 'Making the disguises.'
            : busy
              ? `${done} of ${FAKES} disguises tested.`
              : beaten === FAKES
                ? `The recording can be foretold and none of its ${FAKES} disguises can. Averages and rhythms do not explain that, so there is a rule in the order of the readings. A few readings ahead it is lost, as chaos would have it.`
                : 'The recording does no better than most of its disguises. Its jaggedness is what chance with a rhythm produces, and there is no sign of a hidden rule.'}
        </Callout>
        <DemoNote>The guess: look up the four most similar moments in the first half of the recording and see what followed. Passing this test rules out simple noise. It does not by itself prove chaos. {id === 'circuit' ? `The readings are 1,024 successive peaks of the first voltage. ${CREDIT}` : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
