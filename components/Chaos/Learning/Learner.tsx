'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { heldBack, level } from '@/lib/chaos/learning';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, useTask, type Points } from '../shared/kit';

const SIZES = [15, 50, 150, 300] as const;
const TESTS = 12;
export interface Lesson {
  /** Rows of three channels. */
  data: Float64Array;
  rows: number;
  steps: number;
  /** Length of one step, and what the time axis counts. */
  step: number;
  xTicks: readonly number[];
  xName: string;
  unit: string;
  colour: string;
  truthName: string;
  /** The two channels drawn against each other. */
  plane: readonly [number, number];
  planeNames: readonly [string, string];
  say: (typical: number, good: number | null, nodes: number) => string;
  note: string;
}
/** A network with fixed random links listens to a recording, and then runs on without it. */
export function Learner({ id, lesson }: { id: string; lesson: Lesson }) {
  const [nodes, setNodes] = useState<number>(300);
  const [test, setTest] = useState(1);
  const { data, rows, steps, step } = lesson;
  const { result, fresh } = useTask('learn', { data, channels: 3, rows, nodes, tests: TESTS, steps, seed: 1 }, `${id}-${nodes}`);
  const now = fresh ? result : null;
  const run = now?.tests[test - 1] ?? null;
  const scores = now ? now.tests.map((t) => t.good ?? steps) : [];
  const typical = scores.length ? scores.slice().sort((a, b) => a - b)[TESTS / 2] * step : 0;
  const good = run ? run.good : null;
  // What really happened is known before the network has learnt anything.
  const truth = useMemo(() => {
    const at = heldBack(test - 1, TESTS, rows, data.length / 3, steps);
    return level(data, 3).data.slice(3 * at, 3 * (at + steps));
  }, [data, rows, steps, test]);
  const line = (v: Float64Array, k: number): Points => Array.from({ length: steps }, (_, t) => [t * step, v[3 * t + k]]);
  const plane = (v: Float64Array): Points => Array.from({ length: steps }, (_, t) => [v[3 * t + lesson.plane[0]], v[3 * t + lesson.plane[1]]]);
  const seen = plane(truth);
  const range = (k: 0 | 1): [number, number] => {
    const v = seen.map((p) => p[k]);
    return [Math.min(-3, ...v) - 0.3, Math.max(3, ...v) + 0.3];
  };
  const [rx, ry] = [range(0), range(1)];
  const shape = (v: Float64Array | null, colour: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const c = chart(ctx, w, h, { x: rx, y: ry, xName: lesson.planeNames[0], yName: lesson.planeNames[1], left: 14 });
    if (v) c.inside(() => c.curve(plane(v), colour, 1.3));
  };
  return (
    <DemoFrame>
      <Panel title={`What happened, and what the network said would happen${now ? '' : ' (learning)'}`}>
        <Stage
          label="True signal and the network's own continuation"
          height={(w) => clamp(w * 0.34, 210, 280)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, steps * step], y: rx, xTicks: lesson.xTicks, xName: lesson.xName, left: 14 });
            c.curve(line(truth, 0), lesson.colour, 3);
            if (!run) return;
            c.curve(line(run.guess, 0), INK.one, 1.8, [6, 3]);
            if (run.good !== null) c.upright(run.good * step, INK.limit, [3, 4]);
          }}
        />
      </Panel>
      <Pair>
        <Panel title="The true shape">
          <Stage label="Two channels of the true signal against each other" height={(w) => clamp(w * 0.7, 210, 290)} draw={shape(truth, lesson.colour)} />
        </Panel>
        <Panel title="The shape that the network dreams">
          <Stage label="Two channels of the network's continuation against each other" height={(w) => clamp(w * 0.7, 210, 290)} draw={shape(run?.guess ?? null, INK.one)} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={lesson.colour}>{lesson.truthName}</Key>
          <Key colour={INK.one} dashed>the network, on its own</Key>
          <Key colour={INK.limit} dashed>here it has gone wrong</Key>
        </Legend>
        <OptionGroup aria-label="Size of the network" value={nodes} onValueChange={setNodes} options={SIZES.map((n) => ({ value: n, label: `${n} nodes` }))} />
        <LabeledSlider label={`Moment at which it is left alone (of ${TESTS})`} value={test} min={1} max={TESTS} onValueChange={setTest} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={run ? (good === null ? `over ${fmt(steps * step, 1)}` : fmt(good * step, 2)) : '…'} label={`good for, in ${lesson.unit}`} />
          <DemoStat value={now ? fmt(typical, 2) : '…'} label={`typical, over ${TESTS} moments`} />
        </div>
        <Callout>{now && run ? lesson.say(typical, good, nodes) : 'The network is listening to the recording.'}</Callout>
        <DemoNote>{lesson.note} It is trained on {rows.toLocaleString('en-US')} readings, and tested on later ones that it has never heard. “Gone wrong” means off by 0.4 of the usual spread.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
