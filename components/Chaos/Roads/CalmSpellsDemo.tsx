'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { logistic, spells, WINDOW_THREE } from '@/lib/chaos/routes';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, polyline, Stage, tens } from '../shared/kit';

const STEPS = 200000;
const SHOWN = 700;
const thrice = (r: number, x: number) => logistic(r, logistic(r, logistic(r, x)));
/** Just before a window of order opens, chaos comes in bursts, with ever longer calm spells between them. */
export function CalmSpellsDemo() {
  const [tight, setTight] = useState(4);
  const [from, setFrom] = useState(0);
  const gap = 10 ** -tight;
  const r = WINDOW_THREE - gap;
  const run = useMemo(() => spells(gap, STEPS), [gap]);
  const measured = useMemo(() => [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6].map((k): [number, number] => [10 ** -k, spells(10 ** -k, STEPS).mean]).filter((p) => p[1] > 0), []);
  // The narrow channel near x = 0.5, magnified around the place where the curve comes closest to the diagonal.
  const mid = 0.51436;
  const half = clamp(Math.sqrt(gap) * 6, 0.004, 0.06);
  const steps = useMemo(() => {
    const out: [number, number][] = [];
    // The curve lies below the diagonal here, so orbits creep downwards through the channel.
    const up = thrice(r, mid) > mid;
    let x = mid + (up ? -half : half) * 0.95;
    for (let i = 0; i < 400 && Math.abs(x - mid) < half; i++) {
      const y = thrice(r, x);
      out.push([x, x], [x, y], [y, y]);
      x = y;
    }
    return out;
  }, [r, half]);
  return (
    <DemoFrame>
      <Stage
        label="Successive values of the rule, with calm spells and bursts"
        height={(w) => clamp(w * 0.34, 190, 270)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, SHOWN], y: [0, 1], xTicks: [0, 200, 400, 600], xText: (v) => (from + v).toLocaleString('en-US'), yTicks: [0, 0.5, 1], xName: 'step', yName: 'value', left: 30 });
          for (let i = 0; i < SHOWN; i++) {
            const k = from + i;
            c.dot(i, run.values[k], run.calm[k] ? INK.calm : INK.one, 1.9);
          }
        }}
      />
      <Pair>
        <Panel title="The channel, three steps at a time">
          <Stage
            label="Cobweb of the third iterate squeezing through the narrow gap at the diagonal"
            height={(w) => clamp(w * 0.75, 240, 310)}
            draw={(ctx, w, h) => {
              const tick = half / 2;
              const c = chart(ctx, w, h, { x: [mid - half, mid + half], y: [mid - half, mid + half], xTicks: [mid - tick, mid, mid + tick], yTicks: [mid - tick, mid, mid + tick], xText: (v) => v.toFixed(3), yText: (v) => v.toFixed(3), xName: 'value now', yName: 'value three steps later', left: 42 });
              c.curve([[mid - half, mid - half], [mid + half, mid + half]], INK.theory, 1.5, [5, 4]);
              c.curve(Array.from({ length: 121 }, (_, i): [number, number] => { const x = mid - half + (2 * half * i) / 120; return [x, thrice(r, x)]; }), INK.crowd, 2.2);
              c.inside(() => polyline(ctx, steps.map(([a, b]) => [c.X(a), c.Y(b)] as [number, number]), INK.calm, 1));
            }}
          />
        </Panel>
        <Panel title="Average length of a calm spell">
          <Stage
            label="Average length of calm spells against distance from the window"
            height={(w) => clamp(w * 0.75, 240, 310)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [3e-2, 5e-7], y: [3, 2000], logX: true, logY: true, xTicks: [1e-2, 1e-4, 1e-6], yTicks: [10, 100, 1000], xText: tens, yText: tens, xName: 'distance of the dial from the window', yName: 'steps', left: 42 });
              c.curve([[3e-2, 0.57 / Math.sqrt(3e-2)], [5e-7, 0.57 / Math.sqrt(5e-7)]], INK.theory, 1.5, [5, 4]);
              for (const p of measured) c.dot(...p, INK.one, 4);
              if (run.mean) c.dot(gap, run.mean, INK.two, 6.5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>calm: nearly the same every third step</Key>
          <Key colour={INK.one} dot>burst; averages measured here</Key>
          <Key colour={INK.theory} dashed>1/√(distance)</Key>
          <Key colour={INK.two} dot>your setting</Key>
        </Legend>
        <LabeledSlider label="Closer to the window" value={tight} min={2} max={6} step={0.25} displayValue={<>10<sup>−{fmt(tight, 2)}</sup> away</>} onValueChange={(v) => { setTight(v); setFrom(0); }} />
        <ActionButton onClick={() => setFrom((f) => (f + SHOWN) % (STEPS - SHOWN))}>Look further on</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={run.count ? `${fmt(run.mean, 0)} steps` : 'none ended'} label="average calm spell" />
          <DemoStat value={`${run.longest.toLocaleString('en-US')} steps`} label={`longest of ${run.count.toLocaleString('en-US')}`} />
        </div>
        <Callout>
          {`The dial stands at ${r.toFixed(7)}, just short of 1 + √8, where a cycle of three is born. The cycle is not there yet, but the curve nearly touches the dashed line, and the orbit has to squeeze through the gap in tiny steps. That is a calm spell. Then it breaks out, and no one can say how long the burst will last or where it will end.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
