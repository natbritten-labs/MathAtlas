'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { zigzag, zigzagEnergy } from '@/lib/functional-analysis/spaces';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, pointsOf, sci, Stage, tens } from '../shared/kit';

const TEETH = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64];
export function ZigzagDemo() {
  const [k, setK] = useState(1);
  const [price, setPrice] = useState(0);
  const teeth = TEETH[k];
  // The price of a corner on a logarithmic scale; 0 means free.
  const cost = price ? 10 ** (price / 10 - 6.5) : 0;
  const f = useMemo(() => zigzag(teeth, 4096), [teeth]);
  const energy = zigzagEnergy(teeth, cost);
  const all = TEETH.map((t) => zigzagEnergy(t, cost));
  const best = all.indexOf(Math.min(...all));
  // The continuous optimum: 1⁄(48 t²) + 2 t c is least at t³ = 1⁄(48 c).
  const ideal = cost ? (1 / (48 * cost)) ** (1 / 3) : Infinity;
  const level = 1;
  return (
    <DemoFrame>
      <Stage
        label={`A zigzag with ${teeth} teeth`}
        height={(w) => clamp(w * 0.34, 180, 240)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [-0.3, 0.3], xTicks: [0, 0.5, 1], yTicks: [-0.25, 0, 0.25], yName: 'the function: slope +1 or −1 everywhere', bottom: 30, left: 44 });
          c.level(0, INK.dim);
          c.curve(pointsOf(f), INK.one, 2.2);
        }}
      />
      <Stage<number>
        label="Energy for every number of teeth"
        height={() => 210}
        pointer={{ start: (px, _y, w) => { setK(clamp(Math.floor(((px - 52) / (w - 66)) * TEETH.length), 0, TEETH.length - 1)); return 0; }, move: () => {} }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, TEETH.length], y: [1e-6, 1.5], logY: true, yTicks: [1e-6, 1e-4, 1e-2, 1], yText: tens, xTicks: TEETH.map((_, i) => i + 0.5), xText: (v) => String(TEETH[Math.floor(v)]), yName: 'energy', xName: 'teeth', left: 52 });
          all.forEach((v, i) => c.bar(i + 0.15, i + 0.85, v, i === k ? INK.one : cost && i === best ? INK.out : INK.oneSoft));
          c.level(level, INK.gap);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>this zigzag</Key>
          <Key colour={INK.gap} dashed>energy of the function 0: exactly 1</Key>
          {cost ? <Key colour={INK.out}>the cheapest shown</Key> : null}
        </Legend>
        <LabeledSlider label="Teeth" value={k} min={0} max={TEETH.length - 1} onValueChange={setK} displayValue={teeth} />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="Price of a corner" value={price} min={0} max={40} onValueChange={setPrice} displayValue={cost ? sci(cost, 1) : 'free'} />
          <ActionButton onClick={() => setK(cost ? best : TEETH.length - 1)}>{cost ? 'Go to the cheapest' : 'As fine as shown here'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sci(energy, 1)} label="energy of this zigzag" />
          <DemoStat value={fmt(1 / (4 * teeth), 3)} label="how far it strays from 0" />
          <DemoStat value={cost ? fmt(ideal, 1) : 'no end'} label="best number of teeth" alarming={!cost} />
        </div>
        <Callout tone={cost ? 'teal' : 'orange'}>
          {cost
            ? <>With a price on corners there is a best pattern again, with about {fmt(ideal, ideal < 10 ? 1 : 0)} teeth. {ideal > 64 ? 'That is finer than anything shown here.' : 'Cheaper corners make it finer.'} Real crystals settle this way: layers of twins of one definite width.</>
            : <>This function wants its slope to be 1 or −1 and its height to be 0. More teeth are always better, and the energy falls towards 0. But the zigzags close in on the function 0, whose slope is 0 and whose energy is 1. So there is no best function.</>}
        </Callout>
        <DemoNote>The energy is ∫ (<em>f</em>′² − 1)² + <em>f</em>² over 0 to 1, plus the price for each corner. In this family it is 1 ⁄ (48 · teeth²) + 2 · teeth · price, taking both ends of the interval as corners shared with a neighbour. The slopes ±1 go weakly to 0, and at a weak limit an energy can jump up when it is not a convex function of the slope.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
