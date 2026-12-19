'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { reliability, testRetest, topGroup } from '@/lib/probability/paradoxes';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Regression to the mean. Two thousand people take a test twice; each score is true skill plus
 * luck. Pick the top scorers on the first test and they do worse on the second, with no change in
 * skill at all. The expected fall is exact: the second score of a group is predicted by
 * reliability × its first score.
 */

const PEOPLE = 2000;
const LIM = 4;

export function RegressionDemo() {
  const [noise, setNoise] = useState(0.8);
  const [share, setShare] = useState(0.1);
  const [seed, setSeed] = useState(1);
  const scores = useMemo(() => testRetest(mulberry32(seed * 1886 + Math.round(noise * 100)), PEOPLE, noise), [seed, noise]);
  const top = topGroup(scores, share);
  const rel = reliability(noise);
  const predicted = rel * top.firstMean;
  const sd = Math.sqrt(1 + noise * noise);
  const picked = new Set(top.indices);

  const callout = `The top ${pct(share, 0)} on the first test (${int(top.count)} people) averaged ${fix(top.firstMean, 2)} there, and ${fix(top.secondMean, 2)} on the second: they fell back ${pct(1 - top.secondMean / top.firstMean, 0)} of the way to the average, though nobody's skill changed. The share of score variance that is skill is ${pct(rel, 0)}, so the expected second score is ${pct(rel, 0)} of the first: ${fix(predicted, 2)}. ${noise < 0.15 ? 'With almost no luck in the scores there is almost no regression.' : 'High scorers were partly skilled and partly lucky, and the luck does not repeat.'}`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={(w) => Math.min(320, w * 0.8)} label="First test score against second test score for 2,000 people, with the top scorers highlighted.">
          {(w, h) => {
            const size = Math.min(w - 50, h - 40);
            const ox = 40 + (w - 50 - size) / 2;
            const oy = 8;
            const X = (v: number) => ox + ((v / sd + LIM) / (2 * LIM)) * size;
            const Y = (v: number) => oy + ((LIM - v / sd) / (2 * LIM)) * size;
            return (
              <>
                <rect x={ox} y={oy} width={size} height={size} fill="none" stroke={INK.axis} />
                <line x1={X(-LIM * sd)} y1={Y(-LIM * sd)} x2={X(LIM * sd)} y2={Y(LIM * sd)} stroke={INK.dim} strokeDasharray="4 4" />
                <line x1={X(-LIM * sd)} y1={Y(-LIM * sd * rel)} x2={X(LIM * sd)} y2={Y(LIM * sd * rel)} stroke={INK.exact} strokeWidth={1.8} />
                {scores.first.map((f, i) => (
                  <circle key={i} cx={X(f)} cy={Y(scores.second[i])} r={picked.has(i) ? 2.2 : 1.5} fill={picked.has(i) ? INK.sim : INK.alt} fillOpacity={picked.has(i) ? 0.9 : 0.35} />
                ))}
                <circle cx={X(top.firstMean)} cy={Y(top.secondMean)} r={6} fill="none" stroke={INK.pick} strokeWidth={2.5} />
                <text x={ox + size / 2} y={oy + size + 16} fontSize={11} fill={INK.dim} textAnchor="middle">
                  first test
                </text>
                <text x={ox - 8} y={oy + size / 2} fontSize={11} fill={INK.dim} textAnchor="middle" transform={`rotate(-90 ${ox - 8} ${oy + size / 2})`}>
                  second test
                </text>
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.sim, label: 'top scorers on the first test' },
            { colour: INK.pick, label: 'their average' },
            { colour: INK.exact, label: 'expected second score' },
            { colour: INK.dim, label: 'no change' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Luck in each score (sd, skill sd = 1)" value={noise} min={0} max={2} step={0.05} displayValue={noise.toFixed(2)} onValueChange={setNoise} />
          <LabeledSlider label="Top share picked" value={share} min={0.01} max={0.5} step={0.01} displayValue={pct(share, 0)} onValueChange={setShare} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New people</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(top.firstMean, 2)} label="top group, first test" />
          <DemoStat value={fix(top.secondMean, 2)} label="same people, second test" />
          <DemoStat value={fix(predicted, 2)} label="expected, reliability × first" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each score is skill plus independent luck, both normal. Reliability is skill variance over score variance, 1/(1 + luck²). Scores are in skill units.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
