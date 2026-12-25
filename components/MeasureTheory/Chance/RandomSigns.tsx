'use client';

import React, { useMemo, useState } from 'react';
import { randomSigns, remainingSpread } from '@/lib/measure-theory/chance';
import { Board, axes, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, HUES, INK, LabeledSlider, fmt } from '../shared/kit';

const LAST = 30000;
const AT = [...new Set(Array.from({ length: 220 }, (_, i) => Math.round(LAST ** (i / 219))))];
const RUNS = 8;

export function RandomSigns() {
  const [s, setS] = useState(1);
  const [seed, setSeed] = useState(1);
  const runs = useMemo(() => Array.from({ length: RUNS }, (_, i) => randomSigns(500 * seed + i, s, AT)), [s, seed]);
  const spread = remainingSpread(s, 1000, LAST);
  const after = runs.map((r) => { const late = r.filter((_, i) => AT[i] >= 1000); return Math.max(...late) - Math.min(...late); });
  const top = Math.max(2.5, 1.1 * Math.max(...runs.flat().map(Math.abs)));
  const mark = top > 40 ? 20 * Math.floor(top / 40) : top > 8 ? 4 * Math.floor(top / 8) : top > 4 ? 3 : 2;
  const draw = (pen: Pen) => {
    axes(pen, [0, 1, 2, 3, 4], [-mark, 0, mark], { yName: 'sum of the first n terms', xName: 'n', fx: (v) => (10 ** v).toLocaleString('en-US'), fy: (v) => String(v).replace('-', '−') });
    inside(pen, () => {
      curve(pen, [[3, -top], [3, top]], INK.exact, { width: 1, dash: [4, 4] });
      runs.forEach((r, k) => curve(pen, r.map((v, i) => [Math.log10(AT[i]), v] as [number, number]), HUES[k], { width: 1.7 }));
    });
  };
  return (
    <DemoFrame>
      <Board view={[0, Math.log10(LAST), -top, top]} height={360} margin={{ left: 36, right: 18, top: 28, bottom: 40 }} draw={draw} label="Eight series with random signs" />
      <DemoControls>
        <LabeledSlider label="The terms are 1 over n to the power s, with s" displayValue={fmt(s, 2)} value={s} min={0.2} max={1.5} step={0.01} onValueChange={(v) => setS(Math.round(100 * v) / 100)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>Toss again</ActionButton>
          <ActionButton onClick={() => setS(0.5)}>s = 1/2</ActionButton>
          <ActionButton onClick={() => setS(0.6)}>s = 0.6</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(spread, 3)} label="typical size of what comes after term 1,000, as far as 30,000" />
          <DemoStat value={fmt(Math.max(...after), 3)} label="widest swing after term 1,000 among the eight" />
        </div>
        <DemoCallout>
          {s > 0.5
            ? `The squares of the terms have a finite sum, since 2s = ${fmt(2 * s, 2)} is above 1. So the series converges with probability 1. ${s <= 1 ? 'With all signs plus it would run off to infinity.' : 'Here it converges whatever the signs.'} ${s < 0.65 ? 'It is so slow here that the picture can hardly show it.' : ''}`
            : `The squares of the terms have an infinite sum, since 2s = ${fmt(2 * s, 2)} is not above 1. So the series diverges with probability 1, whichever way the coins fall. ${s > 0.45 ? 'It happens so slowly here that the picture can hardly show it.' : ''}`}{' '}
          There is no power at which the chance of converging is 1/2.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
