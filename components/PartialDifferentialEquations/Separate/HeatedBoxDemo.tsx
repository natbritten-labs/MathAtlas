'use client';

import { useMemo, useState } from 'react';
import { boxHeat, sineAmounts } from '@/lib/pdes/separate';
import { SWING } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Pair, paintGrid, Panel, Row, Scale, Stage, Stats, trace } from '../shared/kit';

const N = 121;
const TERMS = 24;
const [NX, NY] = [72, 54];
const STARTS: [string, (x: number) => number][] = [
  ['Block', (x) => (x > 0.02 && x < 0.98 ? 0.7 : 0)],
  ['Roof', (x) => 1.7 * Math.min(x, 1 - x)],
  ['Ripples', (x) => 0.45 * Math.sin(Math.PI * x) + 0.45 * Math.sin(9 * Math.PI * x)],
];
/** A box warmed along its lid. The lid is split into sines, and each sine goes down into the box on its own. */
export function HeatedBoxDemo() {
  const [lid, setLid] = useState(() => sample(STARTS[2][1], N));
  const [own, setOwn] = useState<number[] | null>(null);
  const [terms, setTerms] = useState(TERMS);
  const [tall, setTall] = useState(0.8);
  const [chosen, setChosen] = useState(0);
  const amounts = useMemo(() => own ?? sineAmounts(lid, TERMS), [own, lid]);
  const used = amounts.map((a, k) => (k < terms && (!chosen || k === chosen - 1) ? a : 0));
  const key = used.join();
  const field = useMemo(() => Float64Array.from({ length: NX * NY }, (_, i) => boxHeat(used, tall, ((i % NX) + 0.5) / NX, (1 - (Math.floor(i / NX) + 0.5) / NY) * tall)), [key, tall]); // eslint-disable-line react-hooks/exhaustive-deps
  const sum = (x: number) => used.reduce((s, a, k) => s + a * Math.sin((k + 1) * Math.PI * x), 0);
  const deep = (k: number) => 1 / (k * Math.PI);
  const strongest = used.reduce((b, a, k) => (Math.abs(a) > Math.abs(used[b]) ? k : b), 0) + 1;
  const setAmount = (k: number, v: number) => {
    const next = amounts.slice();
    next[k] = clamp(v, -1, 1);
    setOwn(next);
  };
  const axes = { x: [0.4, TERMS + 0.6], y: [-1, 1], xTicks: [1, 5, 10, 15, 20, 24], yTicks: [-1, 0, 1], xName: 'number of humps', yName: 'amount of each sine: drag the bars' } as const;
  return (
    <DemoFrame>
      <CurvePad
        label="Temperature along the lid"
        pinned
        values={own ? Float64Array.from({ length: N }, (_, i) => clamp(sum(i / (N - 1)), -1.1, 1.1)) : lid}
        onChange={(v) => { setOwn(null); setLid(v); }}
        axes={{ x: [0, 1], y: [-1.1, 1.1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0], yName: 'the lid: draw its temperature' }}
        height={() => 130}
        extra={(c) => c.curve(trace(sum, 0, 1, 200), INK.now, 5)}
      />
      <Pair>
        <Panel title="Inside the box: cold floor and cold sides">
          <Stage label="Temperature inside the box" height={(w) => clamp(w * 0.72, 220, 300)} draw={(ctx, w, h) => paintGrid(ctx, NX, NY, (i) => 0.5 + 0.55 * clamp(field[i], -0.9, 0.9), SWING, { x: 0, y: 0, w, h })} />
        </Panel>
        <Panel title="The recipe of the lid">
          <Stage<{ k: number }>
            label="Amounts of the sines"
            height={(w) => clamp(w * 0.72, 220, 300)}
            pointer={{
              start: (x, y, w, h) => {
                const k = clamp(Math.round(0.4 + ((x - 40) / (w - 54)) * (TERMS + 0.2)), 1, TERMS) - 1;
                setAmount(k, 1 - (2 * (y - 28)) / (h - 68));
                return { k };
              },
              move: (_x, y, s, _w, h) => setAmount(s.k, 1 - (2 * (y - 28)) / (h - 68)),
            }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { ...axes, x: [0.4, TERMS + 0.6], y: [-1, 1], xTicks: [...axes.xTicks], yTicks: [...axes.yTicks] });
              amounts.forEach((a, k) => {
                const on = used[k] !== 0;
                c.curve([[k + 1, 0], [k + 1, clamp(a, -1, 1)]], on ? INK.now : INK.grid, Math.max(4, (w - 54) / TERMS - 5));
                if (on) c.dot(k + 1, clamp(a, -1, 1), INK.start, 3);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Scale colours={SWING} from="cold" to="hot" />
          <Key colour={INK.start}>the lid</Key>
          <Key colour={INK.now}>sum of the sines in use</Key>
        </Legend>
        <Row>
          {STARTS.map(([name, f]) => (
            <ActionButton key={name} onClick={() => { setOwn(null); setLid(sample(f, N)); setChosen(0); }}>{name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Sines in use" value={terms} min={1} max={TERMS} step={1} onValueChange={setTerms} />
        <LabeledSlider label="Show one sine alone" value={chosen} min={0} max={TERMS} step={1} displayValue={chosen ? `number ${chosen}` : 'off: all together'} onValueChange={(v) => { setChosen(v); if (v > terms) setTerms(v); }} />
        {chosen > 0 && <LabeledSlider label="Its amount" value={amounts[chosen - 1]} min={-1} max={1} step={0.01} displayValue={fmt(amounts[chosen - 1], 2)} onValueChange={(v) => setAmount(chosen - 1, v)} />}
        <LabeledSlider label="Depth of the box" value={tall} min={0.1} max={2} step={0.05} displayValue={`${fmt(tall, 2)} × its width`} onValueChange={setTall} />
        <Stats>
          <DemoStat value={fmt(boxHeat(used, tall, 0.5, tall / 2), 3)} label="temperature in the middle of the box" />
          <DemoStat value={`${fmt(100 * deep(strongest), 0)}%`} label={`of the width: how deep sine ${strongest} reaches before it falls to about a third`} />
        </Stats>
        <Callout>
          {chosen
            ? `Sine ${chosen} keeps its shape on the way down and only fades. ${chosen > 5 ? 'It hardly gets past the lid.' : 'It reaches deep into the box.'}`
            : 'The fine ripples of the lid stay near the lid. Only the broad ones reach the floor, so deep in the box you cannot tell what was drawn above.'}
        </Callout>
        <DemoNote>Each part is sin(kπx) times sinh(kπy)/sinh(kπh), a function of x alone times a function of y alone. With only {TERMS} sines, jumps in the lid are softened and overshoot a little.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
