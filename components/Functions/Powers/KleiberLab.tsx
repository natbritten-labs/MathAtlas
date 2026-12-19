'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { KLEIBER_1932 } from '@/lib/functions/data/kleiber';
import { logFit } from '@/lib/functions/fit';
import { fixed, show } from '@/lib/functions/format';
import { powerThrough } from '@/lib/functions/powers';
import { INK } from '../shared/palette';
import { Curve, Dots, Label, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const CHEWERS = /Steer|Cow|Sheep/;
const all = KLEIBER_1932.map((r) => [r.kg, r.kcalPerDay] as const);
const some = KLEIBER_1932.filter((r) => !CHEWERS.test(r.animal)).map((r) => [r.kg, r.kcalPerDay] as const);
const SHOWN: Record<string, [string, number, number, 'start' | 'end']> = {
  'Steer (heavier)': ['steer', -6, -10, 'end'],
  Man: ['man', -6, -10, 'end'],
  'Male dog': ['dog', -6, -10, 'end'],
  Hen: ['hen', 8, 14, 'start'],
  'Ring dove': ['ring dove', -4, 20, 'start'],
};

/** Kleiber's thirteen groups of animals, and the exponent that joins them. */
export function KleiberLab() {
  const [p, setP] = useState(1);
  const [without, setWithout] = useState(false);
  const data = without ? some : all;
  const best = useMemo(() => logFit(data, true, true).m, [data]);
  const { a, spread } = useMemo(() => powerThrough(data, p), [data, p]);
  const off = (spread - 1) * 100;
  const bestOff = (powerThrough(data, best).spread - 1) * 100;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0.1, 1000]} y={[5, 20000]} logX logY left={50} xLabel="body weight, kg" yLabel="heat, kcal a day" label="Heat given off against body weight for Kleiber's animals, on logarithmic axes">
          {(s) => (
            <>
              <Curve f={(kg) => a * kg ** p} s={s} colour={INK.fit} />
              {without && <Dots points={all.filter((q) => !some.some((r) => r[0] === q[0]))} s={s} colour={INK.ghost} r={4} hollow />}
              <Dots points={data} s={s} r={4.5} />
              {KLEIBER_1932.filter((r) => SHOWN[r.animal]).map((r) => {
                const [text, dx, dy, anchor] = SHOWN[r.animal];
                return (
                  <Label key={text} x={s.x(r.kg) + dx} y={s.y(r.kcalPerDay) + dy} anchor={anchor}>
                    {text}
                  </Label>
                );
              })}
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'Kleiber’s measurements, collected in 1932', dot: true },
            { colour: INK.fit, label: `heat = ${show(a, 3)} × weight to the power ${fixed(p, 3)}` },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Exponent" value={p} min={0.5} max={1.1} step={0.005} displayValue={fixed(p, 3)} onValueChange={setP} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setP(1)}>In step with weight, 1</ActionButton>
          <ActionButton onClick={() => setP(2 / 3)}>In step with skin, 2/3</ActionButton>
          <ActionButton onClick={() => setP(3 / 4)}>Three quarters</ActionButton>
          <ActionButton onClick={() => setP(best)}>Best fit</ActionButton>
          <ToggleButton pressed={without} onPressedChange={setWithout}>
            Leave out cattle and sheep
          </ToggleButton>
        </div>
        <DemoCallout>
          With exponent {fixed(p, 3)} the curve typically misses by {show(off, 2)}%. The best exponent for {without ? 'these nine' : 'all thirteen'} groups is {fixed(best, 3)}, which misses by {show(bestOff, 2)}%.{' '}
          {p > 0.95
            ? 'If heat simply kept step with weight, a steer would give off far more than it does and a dove far less.'
            : `For every tenfold increase in weight this curve has heat rising ${show(10 ** p, 3)} times.`}
        </DemoCallout>
        <DemoNote>
          Data: M. Kleiber, “Body size and metabolism”, Hilgardia 6 (1932). The curve’s height is chosen to fit best at each exponent, and the typical miss is measured as a ratio, so that doves and cattle
          count alike.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
