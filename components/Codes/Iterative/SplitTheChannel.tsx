'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { polarise } from '@/lib/codes/polar';
import { Axes, Board, Caption, Key, PixelSvg, linear, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Channel polarisation on the erasure channel, exact at every size. */
export function SplitTheChannel() {
  const [loss, setLoss] = useState(40);
  const [stages, setStages] = useState(8);
  const [order, setOrder] = useState<'given' | 'sorted'>('given');
  const [lost, setLost] = useState<[boolean, boolean]>([true, false]);
  const e = loss / 100;
  const uses = useMemo(() => polarise(e, stages), [e, stages]);
  const n = uses.length;
  const shown = useMemo(() => (order === 'sorted' ? [...uses].sort((a, b) => b - a) : uses), [order, uses]);
  const good = uses.filter((z) => z < 0.01).length;
  const bad = uses.filter((z) => z > 0.99).length;
  const between = n - good - bad;
  const firstOk = !lost[0] && !lost[1];
  const secondOk = !lost[0] || !lost[1];
  const flip = (i: 0 | 1) => setLost((l) => (i ? [l[0], !l[1]] : [!l[0], l[1]]));

  return (
    <DemoFrame>
      <Board>
        <Caption>First picture: the trick, once. Bits a and b are sent as a + b and b.</Caption>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {([['a + b', lost[0]], ['b', lost[1]]] as const).map(([name, gone]) => (
            <div key={name} className="rounded p-2 text-center" style={{ background: INK.panel, color: gone ? INK.erased : INK.data }}>{name}: {gone ? 'lost' : 'arrived'}</div>
          ))}
          <div className="rounded p-2 text-center" style={{ background: INK.panel, color: firstOk ? INK.fixed : INK.hit }}>{firstOk ? 'a can be found' : 'a cannot be found'}</div>
          <div className="rounded p-2 text-center" style={{ background: INK.panel, color: secondOk ? INK.fixed : INK.hit }}>{secondOk ? 'once a is known, b can be found' : 'even knowing a, b is gone'}</div>
        </div>
        <Caption>Second picture: the trick repeated {stages} times on {n.toLocaleString('en-US')} uses of the line. Each dot is one input and its chance of being lost.</Caption>
        <PixelSvg height={270} label={`${n} inputs: ${good} almost perfect, ${bad} almost useless, ${between} between.`}>
          {(w, h) => {
            const box = { left: 44, right: w - 10, top: 10, bottom: h - 34 };
            const x = linear(-0.5, n - 0.5, box.left, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel={order === 'sorted' ? 'inputs, worst first' : 'inputs, in order'} formatY={(v) => `${100 * v}%`} />
                <line x1={box.left} x2={box.right} y1={y(e)} y2={y(e)} stroke={INK.erased} strokeWidth={1.5} strokeDasharray="5 4" />
                {shown.map((z, i) => <circle key={i} cx={x(i)} cy={y(z)} r={n > 200 ? 1.8 : n > 30 ? 3 : 5} fill={z < 0.01 ? INK.fixed : z > 0.99 ? INK.hit : INK.check} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.fixed, 'almost perfect: lost less than 1% of the time'], [INK.hit, 'almost useless: lost more than 99%'], [INK.check, 'in between'], [INK.erased, 'the line itself']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={lost[0]} onPressedChange={() => flip(0)}>Lose a + b</ToggleButton>
          <ToggleButton pressed={lost[1]} onPressedChange={() => flip(1)}>Lose b</ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Share of symbols the line loses" value={loss} displayValue={`${loss}%`} min={5} max={95} onValueChange={setLoss} />
          <LabeledSlider label="Times the trick is repeated" value={stages} min={0} max={11} onValueChange={setStages} />
        </div>
        <OptionGroup aria-label="Order of the dots" value={order} onValueChange={setOrder} options={[{ value: 'given', label: 'In order' }, { value: 'sorted', label: 'Sorted' }]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(good / n)} label="of inputs almost perfect" tone="emerald" />
          <DemoStat value={percent(between / n)} label="in between" tone="amber" />
          <DemoStat value={percent(bad / n)} label="almost useless" tone="rose" />
        </div>
        <DemoCallout>
          {stages === 0
            ? `Before the trick every input is as bad as the line: lost ${loss}% of the time.`
            : stages === 1
              ? `One use has become two different ones. The first is lost if either symbol is lost, ${percent(2 * e - e * e)} of the time. The second is lost only if both are, ${percent(e * e)}. The average has not changed.`
              : `Send data on the almost perfect inputs and fixed zeros on the rest. The share that is almost perfect creeps up towards ${100 - loss}%, which is the capacity of this line. ${stages < 9 ? 'Repeat the trick more to see the middle empty.' : 'It creeps slowly: many inputs are still in between.'}`}
        </DemoCallout>
        <DemoNote>These chances are exact for a line that erases symbols. The two buttons act on the first picture only. The decoder must find the inputs in order, because each helps with the next.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
