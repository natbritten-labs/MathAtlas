'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fromSines } from '@/lib/functional-analysis/operators';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, pointsOf, Stage } from '../shared/kit';

const STAGES = [1, 2, 4, 8, 16, 32, 64, 128, 256];
const SIGNS = {
  plus: { name: 'All plus', at: () => 1 },
  turn: { name: 'Plus, minus, plus …', at: (k: number) => (k % 2 ? 1 : -1) },
  dice: { name: 'Thrown at random', at: () => 1 },
} as const;
export function DecayDemo() {
  const [s, setS] = useState(0.75);
  const [stage, setStage] = useState(6);
  const [signs, setSigns] = useState<keyof typeof SIGNS>('dice');
  const [seed, setSeed] = useState(4);
  const m = STAGES[stage];
  const coins = useMemo(() => { const r = makeRng(seed); return Array.from({ length: 256 }, () => (r.uniform() < 0.5 ? -1 : 1)); }, [seed]);
  const f = useMemo(() => fromSines(Array.from({ length: m }, (_, k) => 0.55 * (signs === 'dice' ? coins[k] : SIGNS[signs].at(k + 1)) * (k + 1) ** -s), 1024), [m, s, signs, coins]);
  const energy = useMemo(() => { let t = 0; return Array.from({ length: 4096 }, (_, k) => (t += (k + 1) ** (-2 * s))); }, [s]);
  const square = s > 0.5;
  const plain = s > 1;
  return (
    <DemoFrame>
      <Stage
        label={`The sum of the first ${m} waves`}
        height={(w) => clamp(w * 0.42, 210, 320)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [-4, 4], xTicks: [0, 0.5, 1], yTicks: [-3, 0, 3], bottom: 30, left: 34 });
          c.curve(pointsOf(f), INK.one, m > 32 ? 1.3 : 2.2);
        }}
      />
      <Stage
        label="The squares of the coordinates, added up"
        height={() => 180}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [1, 4096], y: [0, 10], logX: true, xTicks: [1, 8, 64, 512, 4096], yTicks: [0, 5, 10], yName: 'squared length after so many waves', xName: 'waves' });
          c.curve(energy.map((v, k): [number, number] => [k + 1, v]).filter((_, k) => k < 64 || k % 16 === 0), square ? INK.out : INK.gap, 2.6);
          c.upright(m, INK.one);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the function so far</Key>
          <Key colour={square ? INK.out : INK.gap}>its squared length</Key>
        </Legend>
        <LabeledSlider label="How fast the coordinates shrink: the k-th has size 1 ⁄ k to the power" value={s} min={0} max={2} step={0.05} onValueChange={setS} displayValue={fmt(s, 2)} />
        <LabeledSlider label="Waves added up" value={stage} min={0} max={STAGES.length - 1} onValueChange={setStage} displayValue={m} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Signs" value={signs} onValueChange={setSigns} options={(Object.keys(SIGNS) as (keyof typeof SIGNS)[]).map((k) => ({ value: k, label: SIGNS[k].name }))} />
          {signs === 'dice' ? <ActionButton onClick={() => setSeed((v) => v + 1)}>Throw again</ActionButton> : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={square ? 'finite' : 'grows for ever'} label="squared length of the whole sum" alarming={!square} />
          <DemoStat value={plain ? 'finite' : 'grows for ever'} label="the sizes themselves, added up" />
        </div>
        <Callout tone={square ? 'teal' : 'orange'}>
          {plain
            ? <>Power {fmt(s, 2)}: even the plain sizes have a finite sum, so the waves settle at every place at once, on a continuous function.</>
            : square
              ? <>Power {fmt(s, 2)} is above ½, so the squares have a finite sum. The Riesz–Fischer theorem then promises a function with exactly these coordinates, whatever the signs. It may be far too rough to be continuous.</>
              : <>Power {fmt(s, 2)} is not above ½: the squares add up beyond any bound. No function of finite length has these coordinates, and the picture only gets wilder as more waves arrive.</>}
        </Callout>
        <DemoNote>The rule at ½ is that 1 + 1⁄2<sup>2s</sup> + 1⁄3<sup>2s</sup> + … is finite exactly when s is above ½. The curve of squared lengths stops at 4,096 waves and can’t show that by itself: just above ½ it still climbs for a very long time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
