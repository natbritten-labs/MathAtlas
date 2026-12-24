'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { noisyVoltages } from '@/lib/codes/channel';
import { encodePixel, hadamardStages } from '@/lib/codes/hadamard';
import { makeRng } from '@/lib/codes/random';
import { Board, Caption, Key, PixelSvg, WRAP_STAT, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

/** One dot of the picture: 32 noisy voltages turned into 32 correlations in five steps. */
export function FastDecoder() {
  const [value, setValue] = useState(45);
  const [noise, setNoise] = useState(10);
  const [stage, setStage] = useState(5);
  const [seed, setSeed] = useState(4);
  const word = useMemo(() => encodePixel(value), [value]);
  const stages = useMemo(() => hadamardStages(noisyVoltages(word, noise / 10, makeRng(seed))), [noise, seed, word]);
  const voltages = stages[0];
  const final = stages[5];
  const best = final.reduce((b, v, i) => (Math.abs(v) > Math.abs(final[b]) ? i : b), 0);
  const second = final.reduce((b, v, i) => (i !== best && (b < 0 || Math.abs(v) > Math.abs(final[b])) ? i : b), -1);
  const decoded = best + (final[best] < 0 ? 32 : 0);
  const misread = voltages.filter((v, i) => (v < 0 ? 1 : 0) !== word[i]).length;
  const Bars = ({ data, limit, pick }: { data: readonly number[]; limit: number; pick?: number }) => (
    <PixelSvg height={120} label="Thirty-two bars, up for positive and down for negative.">
      {(w) => {
        const cell = w / 32;
        return (
          <>
            <line x1={0} x2={w} y1={60} y2={60} stroke={INK.axis} />
            {data.map((v, i) => {
              const h = Math.min(56, (56 * Math.abs(v)) / limit);
              return <rect key={i} x={i * cell + 1} width={cell - 2} y={v > 0 ? 60 - h : 60} height={h} fill={pick === i ? (decoded === value ? INK.fixed : INK.fooled) : pick === undefined && (v < 0 ? 1 : 0) !== word[i] ? INK.hit : INK.data} />;
            })}
          </>
        );
      }}
    </PixelSvg>
  );

  return (
    <DemoFrame>
      <Board>
        <Caption>First picture: the 32 voltages that arrive for one dot. Up means 0, down means 1.</Caption>
        <Bars data={voltages} limit={Math.max(2, ...voltages.map(Math.abs))} />
        <Caption>Second picture: after {plural(stage, 'round')} of adding and subtracting pairs</Caption>
        <Bars data={stages[stage]} limit={Math.max(2 ** stage, ...stages[stage].map(Math.abs))} pick={stage === 5 ? best : -1} />
        <Key items={[[INK.data, 'voltage or running total'], [INK.hit, 'would be read as the wrong bit'], [decoded === value ? INK.fixed : INK.fooled, decoded === value ? 'tallest bar: the right answer' : 'tallest bar: a wrong answer']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Brightness of the dot sent" value={value} min={0} max={63} onValueChange={setValue} />
          <LabeledSlider label="Noise, compared with each pulse" value={noise} displayValue={(noise / 10).toFixed(1)} min={0} max={40} onValueChange={setNoise} />
          <LabeledSlider label="Rounds done" value={stage} displayValue={`${stage} of 5`} min={0} max={5} onValueChange={setStage} />
        </div>
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Send it again</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${misread} of 32`} label="pulses misread on their own" tone="rose" />
          <DemoStat value={decoded} label={`decoded brightness (sent ${value})`} tone={decoded === value ? 'emerald' : 'amber'} />
          <DemoStat className={WRAP_STAT} value={`${Math.abs(final[best]).toFixed(1)} to ${Math.abs(final[second]).toFixed(1)}`} label="winner against runner-up" />
        </div>
        <DemoCallout tone={stage < 5 ? undefined : decoded === value ? 'emerald' : 'amber'}>
          {stage < 5
            ? `Each round combines every value with one partner, keeping their sum and their difference. After five rounds each bar measures how well the signal matches one of the 32 patterns.`
            : decoded === value
              ? `${plural(misread, 'pulse')} ${misread === 1 ? 'is' : 'are'} on the wrong side of zero, but the matching pattern stands out because its 32 small votes all point the same way. Its place says which pattern, and up or down says which of two opposites.`
              : `The noise has built a false peak taller than the true one. The decoder reports ${decoded} and has no way to know.`}
        </DemoCallout>
        <DemoNote>Comparing the signal with all 64 words one at a time takes 2,048 multiplications. This takes 160 additions and subtractions. It is the fast Fourier transform’s simpler cousin, and the receiver built for the Mariner missions worked this way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
