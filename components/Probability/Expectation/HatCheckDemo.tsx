'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { matchProbability } from '@/lib/probability/expectation';
import { mulberry32, shuffle } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * The hat-check problem. n people leave their hats; the hats come back in random order. How many
 * people get their own hat? Linearity of expectation answers at once: each person does with
 * chance 1/n, so on average exactly one person does, whatever n is. The distribution of matches
 * is computed exactly and settles to Poisson with mean 1.
 */

const SHOWN = 10;

export function HatCheckDemo() {
  const [n, setN] = useState(8);
  const rng = useRef(mulberry32(1708));
  const [perm, setPerm] = useState<number[]>(() => shuffle(mulberry32(3), Array.from({ length: 8 }, (_, i) => i)));
  const [counts, setCounts] = useState<number[]>([]);
  const exact = useMemo(() => Array.from({ length: SHOWN + 1 }, (_, k) => (k < SHOWN ? matchProbability(n, k) : 1 - Array.from({ length: SHOWN }, (_, j) => matchProbability(n, j)).reduce((a, b) => a + b, 0))), [n]);

  const trials = counts.reduce((a, b) => a + b, 0);
  const matches = perm.filter((h, i) => h === i).length;
  const meanMatches = trials ? counts.reduce((s, c, k) => s + c * k, 0) / trials : NaN;

  const run = (times: number) => {
    const next = counts.length ? counts.slice() : new Array(SHOWN + 1).fill(0);
    let last = perm;
    for (let t = 0; t < times; t++) {
      last = shuffle(rng.current, Array.from({ length: n }, (_, i) => i));
      next[Math.min(SHOWN, last.filter((h, i) => h === i).length)]++;
    }
    setPerm(last);
    setCounts(next);
  };

  const setSize = (v: number) => {
    setN(v);
    setCounts([]);
    setPerm(shuffle(rng.current, Array.from({ length: v }, (_, i) => i)));
  };

  let callout = `This time ${matches} of ${n} people got their own hat back. `;
  callout += `Each person gets theirs with chance 1/${n}, so the expected number of matches is ${n} × 1/${n} = 1, for any number of people, even though the matches are not independent.`;
  if (trials >= 100) callout += ` Over ${int(trials)} shuffles the average was ${fix(meanMatches, 3)}, and nobody matched ${pct(counts[0] / trials)} of the time against the exact ${pct(matchProbability(n, 0))}${n >= 6 ? `, close to 1/e ≈ ${pct(Math.exp(-1))}` : ''}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={70} label={`${n} people and the hats they got back; ${matches} matches.`}>
          {(w) => {
            const step = Math.min(44, (w - 8) / n);
            const ox = (w - step * n) / 2;
            return (
              <>
                {perm.map((h, i) => (
                  <g key={i}>
                    <circle cx={ox + (i + 0.5) * step} cy={42} r={Math.min(13, step * 0.36)} fill={h === i ? INK.event : 'rgba(148,163,184,0.3)'} />
                    <rect x={ox + (i + 0.5) * step - Math.min(11, step * 0.32)} y={14} width={Math.min(22, step * 0.64)} height={9} rx={2} fill={h === i ? INK.event : INK.sim} fillOpacity={0.85} />
                    {step >= 16 && (
                      <>
                        <text x={ox + (i + 0.5) * step} y={46} fontSize={FONT.tick} fill={INK.background} textAnchor="middle">
                          {i + 1}
                        </text>
                        <text x={ox + (i + 0.5) * step} y={10} fontSize={10} fill={INK.dim} textAnchor="middle">
                          {h + 1}
                        </text>
                      </>
                    )}
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <BarChart
          labels={exact.map((_, k) => (k === SHOWN ? `${SHOWN}+` : String(k)))}
          observed={trials ? counts.map((c) => c / trials) : undefined}
          exact={exact}
          yMax={0.55}
          xLabel="people who got their own hat"
          yLabel="probability"
          label="Distribution of the number of matches: exact and simulated."
        />
        <Legend
          items={[
            { colour: INK.sim, label: 'simulated shuffles' },
            { colour: INK.exact, label: 'exact', outline: true },
            { colour: INK.event, label: 'own hat' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <LabeledSlider label="People" value={n} min={2} max={40} onValueChange={(v) => setSize(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => run(1)}>Hand back the hats</ActionButton>
          <ActionButton onClick={() => run(10_000)}>Do it 10,000 times</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={matches} label="matches this time" tone="emerald" />
          <DemoStat value="1" label="expected matches, exact" tone="cyan" />
          <DemoStat value={trials ? fix(meanMatches, 3) : '—'} label={`average over ${int(trials)}`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Above the people: the number on the hat each one received. Exact probabilities come from counting derangements, permutations with no fixed point.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
