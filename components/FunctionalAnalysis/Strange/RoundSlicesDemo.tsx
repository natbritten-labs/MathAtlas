'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { directions, outOfRound, sliceEdge, type Cornered } from '@/lib/functional-analysis/strange';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, polyline, region, Stage, tens, useRunning, useSimLoop } from '../shared/kit';

const SIZES = [3, 4, 6, 10, 20, 50, 100, 200, 500, 1000];
export function RoundSlicesDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<Cornered>('diamond');
  const [k, setK] = useState(0);
  const [seed, setSeed] = useState(2);
  const [turn, setTurn] = useState(0.5);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setTurn((t) => (t + 0.3 * dt) % (2 * Math.PI)), running, box);
  const n = SIZES[k];
  const e = useMemo(() => directions(n, seed), [n, seed]);
  const edge = useMemo(() => sliceEdge(kind, e, turn, 240), [kind, e, turn]);
  const off = outOfRound(edge);
  // Three slices in each dimension, so that the trend doesn't hang on one lucky cut.
  const trend = useMemo(() => SIZES.map((m) => [11, 12, 13].map((s) => outOfRound(sliceEdge(kind, directions(m, s), 0.5, 240)))), [kind]);
  const mean = edge.reduce((s, r) => s + r, 0) / edge.length;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`A flat slice through the middle, in ${n} dimensions`} tone={INK.crowd}>
          <div ref={box}>
            <Stage
              label={`The slice: longest radius ${fmt(off, 3)} times the shortest`}
              height={(w) => Math.min(w, 330)}
              draw={(ctx, w, h) => {
                const s = (Math.min(w, h) * 0.36) / mean;
                const pts = Array.from(edge, (r, i): [number, number] => { const t = (2 * Math.PI * i) / edge.length; return [w / 2 + s * r * Math.cos(t), h / 2 - s * r * Math.sin(t)]; });
                region(ctx, pts, INK.crowdSoft, INK.crowd, 2.4);
                const ring = Array.from({ length: 121 }, (_, i): [number, number] => [w / 2 + s * mean * Math.cos((i * Math.PI) / 60), h / 2 + s * mean * Math.sin((i * Math.PI) / 60)]);
                polyline(ctx, ring, INK.exact, 1.2, [5, 5]);
              }}
            />
          </div>
        </Panel>
        <Panel title="Longest radius ⁄ shortest, for random slices" tone={INK.gap}>
          <Stage
            label="How far from round the slices are, by dimension"
            height={(w) => Math.min(w, 330)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [2.7, 1200], logX: true, y: [1, 2.2], xTicks: [3, 10, 100, 1000], xText: (v) => (v === 3 ? '3' : tens(v)), yTicks: [1, 1.5, 2], yName: '1 = a perfect circle', xName: 'dimension' });
              trend.forEach((list, i) => list.forEach((v) => c.dot(SIZES[i], clamp(v, 1, 2.2), INK.gap, 3)));
              c.level(1, INK.exact, [5, 4]);
              c.dot(n, clamp(off, 1, 2.2), INK.crowd, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>your slice</Key>
          <Key colour={INK.exact} dashed>a circle of the same average radius</Key>
          <Key colour={INK.gap} dot>three other random slices in each dimension</Key>
        </Legend>
        <OptionGroup aria-label="Shape" value={kind} onValueChange={setKind} options={[{ value: 'diamond', label: 'Diamond' }, { value: 'cube', label: 'Cube' }]} />
        <LabeledSlider label="Dimensions" value={k} min={0} max={SIZES.length - 1} onValueChange={setK} displayValue={n} />
        <LabeledSlider label="Turn the slice" value={turn} min={0} max={6.28} step={0.02} onValueChange={(v) => { setRunning(false); setTurn(v); }} displayValue={`${fmt((turn * 180) / Math.PI, 0)}°`} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Keep turning'}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Another random slice</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(off, 3)} label="longest radius ⁄ shortest" />
          <DemoStat value={kind === 'cube' ? 2 * n : n < 10 ? 2 ** n : n < 20 ? 1024 : <>2<sup>{n}</sup></>} label={`flat sides of the ${kind}`} />
        </div>
        <Callout tone={off < 1.1 ? 'teal' : undefined}>
          {off < 1.1
            ? <>Not a curve anywhere in the {kind}, and yet this slice is within {fmt(100 * (off - 1), 1)}% of a circle.</>
            : <>The slice still shows its corners. Raise the dimension: random cuts through a shape with a great many corners or sides come out rounder.</>}{' '}
          {kind === 'cube' ? 'The cube is the slowest shape of all; its slices round off only like the logarithm of the dimension.' : 'The diamond rounds off fast.'}
        </Callout>
        <DemoNote>Dvoretzky’s theorem says that the unit ball of any infinite-dimensional Banach space has slices, of any finite dimension you like, as close to round as you like. The circle, and with it Hilbert’s geometry, is hidden in every one of them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
