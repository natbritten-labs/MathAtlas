'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { orbitFrom } from '@/lib/chaos/islands';
import { averageRate, guessRate } from '@/lib/chaos/open';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage } from '../shared/kit';

const KS = Array.from({ length: 39 }, (_, i) => 1 + i / 2);
/** Every computer sees that the kicked rotor is chaotic. For most settings, nobody can prove it. */
export function SeenAndProvedDemo() {
  const [K, setK] = useState(5);
  const curve = useMemo(() => KS.map((k): [number, number] => [k, averageRate(k, 60, 500).rate]), []);
  const here = useMemo(() => averageRate(K, 200, 1500), [K]);
  const orbits = useMemo(() => Array.from({ length: 40 }, (_, i) => orbitFrom((i * 0.618034 + 0.11) % 1, (i * 0.381966 + 0.07) % 1, K, 700)), [K]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Forty orbits, 700 kicks each">
          <Stage
            label="Orbits of the kicked rotor on its square"
            height={(w) => Math.min(w, 400)}
            draw={(ctx, w, h) => {
              const s = Math.min(w, h) - 16;
              const [ox, oy] = [(w - s) / 2, (h - s) / 2];
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(ox, oy, s, s);
              orbits.forEach((o, i) => {
                ctx.fillStyle = [INK.one, INK.crowd, INK.calm, INK.two][i % 4];
                for (let k = 0; k < o.length; k += 2) ctx.fillRect(ox + o[k] * s, oy + (1 - o[k + 1]) * s, 1.1, 1.1);
              });
            }}
          />
        </Panel>
        <Panel title="Average growth of an error with each kick">
          <Stage
            label="Average exponent against the strength of the kicks"
            height={(w) => clamp(w * 0.9, 250, 400)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 20], y: [0, 2.6], xTicks: [0, 5, 10, 15, 20], yTicks: [0, 1, 2], xName: 'strength of the kicks, K', yName: 'exponent' });
              c.curve(Array.from({ length: 90 }, (_, i): [number, number] => [2 + i / 5, guessRate(2 + i / 5)]), INK.theory, 1.6, [6, 4]);
              curve.forEach((p) => c.dot(...p, INK.crowd, 3));
              c.dot(K, here.rate, INK.one, 6.5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd} dot>computed</Key>
          <Key colour={INK.one} dot>your setting</Key>
          <Key colour={INK.theory} dashed>rule of thumb, ln(K / 2)</Key>
        </Legend>
        <LabeledSlider label="Strength of the kicks, K" value={K} min={1} max={20} step={0.1} displayValue={fmt(K, 1)} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(here.rate, 3)} label="average over 200 starts" />
          <DemoStat value={K > 2 ? fmt(guessRate(K), 3) : 'no use here'} label="rule of thumb" />
        </div>
        <Callout>
          {K < 2
            ? `With kicks this weak the square is a patchwork of islands, whole curves and thin chaotic seas, so the average is only ${fmt(here.rate, 2)} per kick. The seas look chaotic, but no proof says that any of them has any area at this K.`
            : here.least < 0.05
            ? `Among 200 starts, the calmest shows a growth of only ${fmt(Math.max(0, here.least), 3)} per kick. So there are islands, or places close to them. The rest looks like one chaotic sea, but no proof says that this sea has any area at this K.`
            : `All 200 starts are chaotic, as far as 1,500 kicks can show. The computed value fits the rule of thumb closely. Tiny islands may still hide between the starts, and at this K nobody has proved that the sea has any area.`}
        </Callout>
        <DemoNote>For area-preserving maps, positive exponents on a set with area and positive metric entropy are the same thing (Pesin’s formula). Status on 25 December 2026; see the text for what has been claimed for very large K.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
