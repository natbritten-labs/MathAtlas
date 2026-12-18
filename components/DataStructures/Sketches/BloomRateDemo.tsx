'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { bloomFalsePositiveRate, bloomOptimalK, measureBloom } from '@/lib/data-structures/sketches';
import { INK } from '../shared/palette';

const KEYS = 1000;
const TRIALS = 20000;
const KS = Array.from({ length: 16 }, (_, i) => i + 1);

/** The measured false positive rate of a filter holding 1,000 keys, against the formula, for each k. */
export function BloomRateDemo() {
  const [bits, setBits] = useState(10);
  const [k, setK] = useState(3);
  const m = bits * KEYS;
  const measured = useMemo(() => KS.map((j) => measureBloom(m, j, KEYS, TRIALS)), [m]);
  const best = bloomOptimalK(m, KEYS);
  const rate = measured[k - 1];
  const theory = bloomFalsePositiveRate(m, KEYS, k);
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          logX={false}
          xLabel="hash functions, k"
          yLabel="false positive rate"
          label={`False positive rate against the number of hash functions at ${bits} bits per key`}
          height={270}
          series={[
            { label: 'predicted: (1 − e^(−kn/m))ᵏ', colour: INK.theory, dashed: true, points: KS.map((j) => [j, bloomFalsePositiveRate(m, KEYS, j)] as [number, number]) },
            { label: 'measured', colour: INK.item, dotsOnly: true, points: KS.map((j, i) => [j, measured[i]] as [number, number]) },
            { label: 'your k', colour: INK.current, dotsOnly: true, points: [[k, rate]] },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Bits per key, m/n" value={bits} min={2} max={16} onValueChange={setBits} />
        <LabeledSlider label="Hash functions, k" value={k} min={1} max={16} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(rate * 100).toFixed(2)}%`} label="measured rate" />
          <DemoStat value={`${(theory * 100).toFixed(2)}%`} label="predicted rate" />
          <DemoStat value={best} label="best k: (m/n) ln 2" tone="emerald" />
        </div>
        <DemoCallout>
          {k < best
            ? `With k = ${k}, each test checks few bits, so coincidences are easy. Up to k = ${best}, more hash functions help.`
            : k === best
              ? `k = ${best} is the best for ${bits} bits per key. About half the bits are on, which is when the filter holds the most information.`
              : `With k = ${k}, every key turns on so many bits that the filter fills up. ${best} would do better.`}{' '}
          Storing a 64-bit key exactly takes {(64 / bits).toFixed(0)} times the space or more.
        </DemoCallout>
        <DemoNote>
          Each dot: a filter loaded with {KEYS.toLocaleString('en-US')} keys and asked about {TRIALS.toLocaleString('en-US')} others. Dots are missing where no false positive occurred.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
