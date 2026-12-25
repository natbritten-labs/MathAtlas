'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { multiply } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

const A0 = [2, 1, 3, 0, 4, 1, 5, 2, 1];
const B0 = [1, 3, 0, 2, 1, 4, 3, 0, 2];

/** Why every entry must be read: change the one a method skips, and the true answer moves while its answer cannot. */
export function SkipAnEntry() {
  const [skip, setSkip] = useState<{ m: 'A' | 'B'; i: number }>({ m: 'A', i: 4 });
  const [value, setValue] = useState(7);
  const original = skip.m === 'A' ? A0[skip.i] : B0[skip.i];
  const a = A0.map((x, i) => (skip.m === 'A' && i === skip.i ? value : x));
  const b = B0.map((x, i) => (skip.m === 'B' && i === skip.i ? value : x));
  const truth = multiply(3, 3, 3, a, b);
  const blind = multiply(3, 3, 3, A0, B0);
  const differ = truth.map((x, i) => x !== blind[i]);
  const off = differ.filter(Boolean).length;
  const mark = (m: 'A' | 'B') => (i: number) => (skip.m === m && skip.i === i ? INK.picked : undefined);
  const choose = (m: 'A' | 'B') => (i: number) => {
    setSkip({ m, i });
    setValue((m === 'A' ? A0[i] : B0[i]) + 5);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Press any entry of A or B: that is the one a would-be method never reads. Then change its value.</Caption>
        <div className="flex flex-wrap items-center gap-3">
          <MatrixView values={a} columns={3} colour={INK.a} label="A" tint={mark('A')} onPick={choose('A')} size={32} />
          <span aria-hidden>×</span>
          <MatrixView values={b} columns={3} colour={INK.b} label="B" tint={mark('B')} onPick={choose('B')} size={32} />
        </div>
        <div className="flex flex-wrap gap-6">
          <figure className="space-y-1">
            <figcaption className="text-xs" style={{ color: INK.dim }}>The true product</figcaption>
            <MatrixView values={truth} columns={3} colour={INK.c} label="True product" size={36} />
          </figure>
          <figure className="space-y-1">
            <figcaption className="text-xs" style={{ color: INK.dim }}>What the method gives, never having seen the change</figcaption>
            <MatrixView values={blind} columns={3} colour={INK.c} label="The method's answer" size={36} tint={(i) => (differ[i] ? INK.wrong : undefined)} />
          </figure>
        </div>
        <Key items={[[INK.picked, 'the entry never read'], [INK.wrong, 'wrong answers']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label={`Value of the skipped entry of ${skip.m}`} value={value} min={-9} max={9} onValueChange={setValue} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${off} of 9`} label="entries of the answer wrong" tone={off ? 'rose' : 'emerald'} />
          <DemoStat value={18} label="entries every method must read" />
        </div>
        <DemoCallout>
          {off
            ? <>Changing one entry of {skip.m} changes {off} entries of the true product, and the method cannot notice. So every correct method reads all 2n<sup>2</sup> entries.</>
            : value === original
              ? 'At its original value the method happens to be right. Move the slider.'
              : 'This value multiplies only zeros, so nothing changes. Try another value or entry.'}
        </DemoCallout>
        <DemoNote>
          Reading 2n<sup>2</sup> entries and writing n<sup>2</sup> answers already costs on the order of n<sup>2</sup> steps, which is why ω ≥ 2. Every lower bound beyond this is far harder: for decades the best ones grew only like a constant times
          n<sup>2</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
