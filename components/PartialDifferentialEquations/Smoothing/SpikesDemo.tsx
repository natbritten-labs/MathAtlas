'use client';

import { useMemo, useState } from 'react';
import { bell } from '@/lib/pdes/heat';
import { CurvePad, CURVES, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, Key, LabeledSlider, Legend, Panel, Row, Stage, ToggleButton, type Points } from '../shared/kit';

const N = 241;
/** Any start is a crowd of spikes, and every spike becomes a bell. */
export function SpikesDemo() {
  const [start, setStart] = useState(() => sample((x) => CURVES.block(x) + 0.7 * Math.exp(-(((x - 0.76) / 0.03) ** 2)), N));
  const [slices, setSlices] = useState(16);
  const [log, setLog] = useState(-3.4);
  const [bells, setBells] = useState(true);
  const t = 10 ** log;
  const { parts, sum, exact } = useMemo(() => {
    const parts = Array.from({ length: slices }, (_, k) => {
      let heat = 0;
      const [a, b] = [(k * (N - 1)) / slices, ((k + 1) * (N - 1)) / slices];
      for (let i = Math.ceil(a); i < b; i++) heat += start[i] / (N - 1);
      return { at: (k + 0.5) / slices, heat };
    });
    const place = (i: number) => i / (N - 1);
    const sum = Float64Array.from({ length: N }, (_, i) => parts.reduce((s, p) => s + p.heat * bell(place(i) - p.at, t), 0));
    // The same integral with every sample as a slice of its own.
    const exact = Float64Array.from({ length: N }, (_, i) => {
      if (Math.sqrt(2 * t) < 1.2 / (N - 1)) return start[i];
      let s = 0;
      for (let j = 0; j < N; j++) s += (start[j] * bell((i - j) / (N - 1), t)) / (N - 1);
      return s;
    });
    return { parts, sum, exact };
  }, [start, slices, t]);
  const width = Math.sqrt(2 * t);
  const gap = Math.max(...sum.map((v, i) => Math.abs(v - exact[i])));
  const line = (u: ArrayLike<number>): Points => Array.from(u, (v, i) => [i / (N - 1), v] as const);
  const lowest = Math.min(0, ...start);
  const axes = { x: [0, 1], y: [lowest < 0 ? -1.1 : -0.1, 1.15], yTicks: [0, 1], left: 26, bottom: 14, top: 22 } as const;
  return (
    <DemoFrame>
      <CurvePad label="The temperature along a rod at the start" values={start} onChange={setStart} axes={{ ...axes, x: [0, 1], y: [-1.1, 1.15], yName: 'draw the temperature along a rod' }} height={(w) => clamp(w * 0.26, 150, 210)} extra={(c) => {
        for (let k = 1; k < slices; k++) c.upright(k / slices, INK.grid, [], 1);
      }} />
      <Panel title="Each slice, dropped as one spike, has spread into a bell. Their sum is the answer.">
        <Stage
          label={`${slices} bells and their sum`}
          height={(w) => clamp(w * 0.44, 230, 340)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { ...axes, x: [0, 1], y: [axes.y[0], 1.15] });
            c.curve(line(start), INK.start, 1.2, [4, 4]);
            if (bells) for (const p of parts) if (p.heat) c.curve(Array.from({ length: 121 }, (_, i) => [i / 120, clamp(p.heat * bell(i / 120 - p.at, t), -9, 9)] as const), INK.otherSoft.replace('0.25', '0.6'), 1.1);
            c.curve(line(sum.map((v) => clamp(v, -9, 9))), INK.now, 2.8);
            c.curve(line(exact), INK.exact, 1.4, [5, 5]);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>start</Key>
          <Key colour={INK.other}>one bell for each slice</Key>
          <Key colour={INK.now}>sum of the bells</Key>
          <Key colour={INK.exact} dashed>sum with {N} slices</Key>
        </Legend>
        <Row>
          <ToggleButton aria-label="Show the single bells" pressed={bells} onPressedChange={setBells}>Single bells</ToggleButton>
          <ActionButton onClick={() => setStart(sample(CURVES.block, N))}>One block</ActionButton>
          <ActionButton onClick={() => setStart(sample((x) => (Math.floor(x * 12) % 2 ? 0.9 : 0), N))}>A comb</ActionButton>
        </Row>
        <LabeledSlider label="Slices" value={slices} min={2} max={80} step={1} onValueChange={setSlices} />
        <LabeledSlider label="Time" value={log} min={-5} max={-1} step={0.05} displayValue={`bells ${fmt(200 * width, width < 0.05 ? 1 : 0)}% of the rod wide`} onValueChange={setLog} />
        <Callout>
          {width < 0.45 / slices
            ? 'The bells are still narrower than the slices, so you can count them. Give them time, or cut finer.'
            : gap < 0.02
              ? `With only ${slices} slices the sum can no longer be told from the exact answer. Fine detail of the start does not matter to heat for long.`
              : 'The bells have begun to overlap and to hide the slices they came from.'}
        </Callout>
        <DemoNote>The rod goes on beyond both ends of the picture and is at 0 there, so heat leaks out of view. A bell is as wide as √(2t), and its area never changes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
