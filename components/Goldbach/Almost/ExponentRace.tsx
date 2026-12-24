'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AS_OF_TEXT, EXPONENTS } from '@/lib/goldbach/status';
import { Board, Key, Plot } from '../shared/Plot';
import { INK } from '../shared/palette';

const NEEDS = { nothing: 'assumes nothing unproved', GRH: 'takes GRH as given', 'zero-free': 'takes a zero-free strip as given' } as const;

/** Published and claimed exponents for the number of possible exceptions. */
export function ExponentRace() {
  const [i, setI] = useState(6);
  const [k, setK] = useState(30);
  const it = EXPONENTS[i];
  const year = Math.floor(it.year);
  // The years 2025 and 2026 are crowded, so the axis is stretched towards the present.
  const place = (t: number) => -Math.log(2032 - t);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={330}
          x={[place(1920), place(2028)]}
          y={[0, 1.05]}
          xTicks={[1924, 1980, 2000, 2010, 2018, 2026].map(place)}
          yTicks={[0, 0.25, 0.5, 0.75, 1]}
          formatX={(v) => String(Math.round(2032 - Math.exp(-v)))}
          formatY={(v) => String(v)}
          xLabel="year"
          yLabel="exponent θ"
          label={`${it.who}, ${year}: exponent ${it.theta.toFixed(3)}, ${it.standing}, ${NEEDS[it.needs]}.`}
        >
          {({ x, y }) => EXPONENTS.map((en, j) => {
            const c = en.needs === 'nothing' ? INK.good : INK.model;
            return (
              <g key={en.who + en.year} onClick={() => setI(j)} style={{ cursor: 'pointer' }}>
                <circle cx={x(place(en.year))} cy={y(en.theta)} r={12} fill="transparent" />
                <circle cx={x(place(en.year))} cy={y(en.theta)} r={6.5} fill={en.standing === 'proved' ? c : INK.background} stroke={c} strokeWidth={2.5} />
                {j === i && <circle cx={x(place(en.year))} cy={y(en.theta)} r={11} fill="none" stroke={INK.picked} strokeWidth={2} />}
              </g>
            );
          })}
        </Plot>
        <Key items={[[INK.good, 'no assumption'], [INK.model, 'assumes something about L-functions'], [INK.picked, 'your choice']]} />
        <p className="text-xs" style={{ color: INK.dim }}>Filled: accepted. Hollow: claimed. We found no independent check by a named outsider.</p>
      </Board>
      <DemoControls>
        <LabeledSlider label="Result" value={i + 1} displayValue={`${it.who}, ${year}`} min={1} max={EXPONENTS.length} onValueChange={(v) => setI(v - 1)} />
        <LabeledSlider label="Suppose X is" value={k} displayValue={`10^${k}`} min={3} max={100} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={it.theta.toFixed(3)} label="exponent" />
          <DemoStat value={`10^(${(k * it.theta).toFixed(1)})`} label={`size of X^θ when X is 10^${k}`} />
          <DemoStat value={it.standing} label={NEEDS[it.needs]} tone={it.standing === 'proved' ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{it.note}</DemoCallout>
        <DemoNote>As of {AS_OF_TEXT}. The bounds hold for large X, with constants that are not shown, so 10<sup>{k}</sup> is only an illustration. No exponent above 0, however small, rules out infinitely many exceptions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
