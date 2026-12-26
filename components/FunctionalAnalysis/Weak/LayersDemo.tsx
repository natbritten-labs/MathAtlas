'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { harmonicMean, layered, plainMean } from '@/lib/functional-analysis/spaces';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Stage, trace } from '../shared/kit';

const COUNTS = [1, 2, 3, 5, 8, 12, 20, 40, 80];
export function LayersDemo() {
  const [k, setK] = useState(2);
  const [b, setB] = useState(10);
  const [share, setShare] = useState(0.5);
  const [guess, setGuess] = useState(true);
  const layers = COUNTS[k];
  const { u, top } = useMemo(() => layered(b, 1, share, layers), [b, share, layers]);
  const [good, bad] = [harmonicMean(b, 1, share), plainMean(b, 1, share)];
  const roof = Math.max(top, 1 / (8 * good)) * 1.15;
  return (
    <DemoFrame>
      <Stage
        label={`Temperature in a wall of ${2 * layers} layers`}
        height={(w) => clamp(w * 0.52, 250, 370)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [0, roof], xTicks: [0, 0.5, 1], yTicks: [0, Number((roof / 2).toPrecision(1))], yName: 'temperature', xName: 'depth in the wall' });
          c.inside(() => {
            for (let i = 0; i < layers; i++) {
              const [x0, x1, x2] = [c.X(i / layers), c.X((i + share) / layers), c.X((i + 1) / layers)];
              ctx.fillStyle = 'rgba(251, 146, 60, 0.2)';
              ctx.fillRect(x0, c.top, x1 - x0, c.bottom - c.top);
              ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
              ctx.fillRect(x1, c.top, x2 - x1, c.bottom - c.top);
            }
          });
          if (guess) c.curve(trace((x) => (x * (1 - x)) / (2 * bad), 0, 1), INK.gap, 2, [4, 4]);
          c.curve(trace((x) => (x * (1 - x)) / (2 * good), 0, 1), INK.exact, 2, [7, 5]);
          const step = Math.max(1, Math.floor(u.length / 1600));
          c.curve(Array.from(u, (v, i): [number, number] => [i / (u.length - 1), v]).filter((_, i) => i % step === 0 || i === u.length - 1), INK.one, 2.6);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the layered wall</Key>
          <Key colour={INK.exact} dashed>an even wall that conducts {fmt(good, 2)}</Key>
          {guess ? <Key colour={INK.gap} dashed>an even wall with the plain average, {fmt(bad, 2)}</Key> : null}
        </Legend>
        <LabeledSlider label="Pairs of layers" value={k} min={0} max={COUNTS.length - 1} onValueChange={setK} displayValue={layers} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="The orange layers conduct this many times better" value={b} min={1} max={40} onValueChange={setB} />
          <LabeledSlider label="Share of orange" value={share} min={0.05} max={0.95} step={0.05} onValueChange={setShare} displayValue={`${Math.round(100 * share)}%`} />
        </div>
        <ToggleButton pressed={guess} onPressedChange={setGuess} aria-label="Show the wall with the plain average">Show the plain average</ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(top, 3)} label="highest temperature in the layered wall" />
          <DemoStat value={fmt(1 / (8 * good), 3)} label="in the even wall that replaces it" />
          <DemoStat value={fmt(1 / (8 * bad), 3)} label="if the plain average were right" alarming={b > 1} />
        </div>
        <Callout tone={layers > 11 ? 'teal' : undefined}>
          {b === 1
            ? <>Both layers are the same, so this is an even wall already. Make the orange ones conduct better.</>
            : layers > 11
              ? <>From a distance the wall has become one even material. It conducts {fmt(good, 2)}, not the plain average of {fmt(bad, 2)}: heat has to pass through every layer, so the bad ones count most.</>
              : <>The temperature climbs in steps, steep in the blue layers and flat in the orange. Slice the wall more finely and the steps vanish into a smooth curve. Which one?</>}
        </Callout>
        <DemoNote>The wall is heated evenly from within and held at temperature 0 on both faces: −(<em>a u</em>′)′ = 1, solved exactly at each number of layers. As the layers thin out, <em>a</em> goes weakly to its plain average and <em>u</em>′ goes weakly to a limit too, but the product of weak limits is not the limit of the products. The right constant is one over the average of 1 ⁄ <em>a</em>.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
