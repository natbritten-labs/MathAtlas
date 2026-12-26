'use client';

import { useState } from 'react';
import { bellLog, telegraph } from '@/lib/pdes/heat';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Sliders, Stage, Stats, tens, ToggleButton, trace } from '../shared/kit';

const FAR = 12;
/** Heat on a logarithmic scale: nowhere zero, yet nowhere noticeable beyond a certain place. */
export function HowFarDemo() {
  const [t, setT] = useState(1);
  const [digits, setDigits] = useState(12);
  const [limited, setLimited] = useState(true);
  const [tau, setTau] = useState(0.1);
  const front = t / Math.sqrt(tau);
  // Where the bell sinks below 10^−digits.
  const inside = digits * Math.LN10 - 0.5 * Math.log(4 * Math.PI * t);
  const horizon = inside > 0 ? Math.sqrt(4 * t * inside) : 0;
  const low = -40;
  return (
    <DemoFrame>
      <Stage
        label={`Temperature against distance on a logarithmic scale at time ${fmt(t, 2)}`}
        height={(w) => clamp(w * 0.55, 280, 420)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, FAR], y: [low, 3], xTicks: [0, 2, 4, 6, 8, 10, 12], yTicks: [0, -10, -20, -30, -40], yText: (v) => tens(10 ** v), yName: 'temperature, each line ten thousand million times lower', xName: 'distance from where the heat was dropped', left: 46 });
          c.level(-digits, INK.start, [6, 4], 1.6);
          c.curve(trace((x) => bellLog(x, t), 0, FAR, 240), INK.now, 2.8);
          if (limited) {
            const end = Math.min(FAR, front);
            c.curve(trace((x) => Math.log10(Math.max(1e-300, telegraph(Math.min(x, front * 0.999999), t, tau).body)), 0, end, 200), INK.other, 2.4);
            if (front < FAR) c.upright(front, INK.other, [3, 4], 1.6);
          }
          if (horizon < FAR && horizon > 0) c.dot(horizon, -digits, INK.start, 5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>heat equation</Key>
          {limited && <Key colour={INK.other}>heat with a speed limit (telegraph equation)</Key>}
          <Key colour={INK.start} dashed>smallest warmth your thermometer shows</Key>
        </Legend>
        <LabeledSlider label="Time since the heat was dropped" value={t} min={0.02} max={6} step={0.02} displayValue={fmt(t, 2)} onValueChange={setT} />
        <Sliders>
          <LabeledSlider label="Decimals on the thermometer" value={digits} min={1} max={35} step={1} onValueChange={setDigits} />
          {limited && <LabeledSlider label="Delay before heat starts to flow" value={tau} min={0.02} max={1} step={0.02} displayValue={fmt(tau, 2)} onValueChange={setTau} />}
        </Sliders>
        <ToggleButton aria-label="Compare with a speed limit" pressed={limited} onPressedChange={setLimited}>Compare with a speed limit</ToggleButton>
        <Stats>
          <DemoStat value={fmt(horizon, 2)} label={`distance at which ${digits} decimals notice anything`} />
          <DemoStat value={fmt(Math.sqrt(2 * t), 2)} label="width of the bell, √(2t)" />
          {limited && <DemoStat value={fmt(front, 2)} label="farthest that heat with a limit can be" />}
        </Stats>
        <Callout>
          {limited && front < horizon
            ? 'Here the two laws really disagree: the heat equation puts noticeable warmth where a signal with a speed limit has not arrived yet. That happens only within a time comparable to the delay, which in metals is far below a billionth of a second.'
            : 'The heat equation never reaches zero, however far you look. But it falls so steeply that a better thermometer hardly sees farther: twice the decimals give about 1.4 times the distance.'}
        </Callout>
        <DemoNote>One unit of heat, spreading rate 1. The telegraph equation is τu<sub>tt</sub> + u<sub>t</sub> = u<sub>xx</sub>, and its signals travel at 1/√τ. Its two sharp fronts, which carry a share exp(−t/2τ) of the heat, are marked by the dotted line only.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
