'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ballCrowd } from '@/lib/functional-analysis/crowds';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, planeOf, SMALL, Stage } from '../shared/kit';

const SIZES = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];
const COUNT = 700;
const bins = (v: Float64Array, top: number, n: number) => {
  const out = new Array<number>(n).fill(0);
  v.forEach((x) => (out[clamp(Math.floor((x / top) * n), 0, n - 1)] += 1 / v.length));
  return out;
};
export function HighDimensionsDemo() {
  const [k, setK] = useState(1);
  const [skin, setSkin] = useState(0.1);
  const n = SIZES[k];
  const crowd = useMemo(() => ballCrowd(n, COUNT, 7), [n]);
  const inSkin = 1 - (1 - skin) ** n;
  const apart = useMemo(() => [...crowd.apart].sort((a, b) => a - b), [crowd]);
  const middle = apart[apart.length >> 1];
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`Points spread evenly in a ball of ${n} dimension${n === 1 ? '' : 's'}`} tone={INK.crowd}>
          <Stage
            label="Each point at its true distance from the middle"
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, 1.08);
              disc(ctx, v.X(0), v.Y(0), v.unit, INK.gapSoft);
              disc(ctx, v.X(0), v.Y(0), v.unit * (1 - skin), INK.background);
              // Height is a true coordinate; the way across holds all the rest, so distances from the middle are right.
              crowd.radius.forEach((r, i) => {
                const y = crowd.first[i];
                const x = Math.sqrt(Math.max(0, r * r - y * y)) * (i % 2 ? 1 : -1);
                disc(ctx, v.X(x), v.Y(y), 1.8, r > 1 - skin ? INK.gap : INK.crowd);
              });
              label(ctx, 'up: one of the coordinates', 8, 14, INK.dim, 'left', SMALL);
            }}
          />
        </Panel>
        <Panel title="Distances between pairs of them" tone={INK.crowd}>
          <Stage
            label="How far apart pairs of points are"
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const b = bins(crowd.apart, 2, 40);
              const c = chart(ctx, w, h, { x: [0, 2], y: [0, Math.max(0.12, ...b) * 1.1], xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [], yName: 'share of pairs', xName: 'distance', left: 18 });
              b.forEach((v, i) => c.bar(i / 20, (i + 1) / 20, v, INK.crowd));
              c.upright(Math.SQRT2, INK.exact);
              label(ctx, '√2', c.X(Math.SQRT2) + 6, c.top + 8, INK.exact, 'left', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.gap} dot>in the outer skin</Key>
          <Key colour={INK.crowd} dot>deeper inside</Key>
        </Legend>
        <LabeledSlider label="Dimensions" value={k} min={0} max={SIZES.length - 1} onValueChange={setK} displayValue={n.toLocaleString('en-US')} />
        <LabeledSlider label="Thickness of the skin" value={skin} min={0.01} max={0.5} step={0.01} onValueChange={setSkin} displayValue={`${fmt(100 * skin, 0)}% of the radius`} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={inSkin > 0.9999 ? 'over 99.99%' : `${fmt(100 * inSkin, 1)}%`} label="of the volume is in the skin" />
          <DemoStat value={fmt(middle, 2)} label="typical distance between two points" />
          <DemoStat value={fmt(crowd.first.reduce((s, v) => s + Math.abs(v), 0) / COUNT, 3)} label="typical size of one coordinate" />
        </div>
        <Callout>
          {n <= 3
            ? <>In low dimensions points are found at all depths and at all distances. Now add dimensions.</>
            : n < 50
              ? <>The middle is emptying. A ball of radius {fmt(1 - skin, 2)} holds {fmt(1 - skin, 2)}<sup>{n}</sup> of the volume, so more and more of it lies near the surface.</>
              : <>Almost every point is near the surface, almost every pair is about √2 apart, which is the distance between two arrows at a right angle, and every single coordinate is tiny. A space of functions is like this, only more so.</>}
        </Callout>
        <DemoNote>{COUNT} random points, each paired with {crowd.apart.length / COUNT} others. The share in the skin is exact: 1 − (1 − thickness)<sup>n</sup>. The first picture folds all other dimensions into the way across, and keeps the distance from the middle true.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
