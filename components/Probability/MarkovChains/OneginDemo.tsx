'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ONEGIN, oneginChain, pairCounts, simulateChain } from '@/lib/probability/markov';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The first Markov chain applied to data. In 1913 A. A. Markov counted vowels and consonants in
 * the first 20,000 letters of Pushkin's Eugene Onegin. If letters were independent, a vowel would
 * be followed by a vowel 43% of the time; in the text it happens 13% of the time. A two-state
 * chain built from his counts reproduces the pairs; an independent model does not.
 */

const N = ONEGIN.letters;

export function OneginDemo() {
  const [seed, setSeed] = useState(1);
  const { P, vowelShare } = oneginChain();
  const sims = useMemo(() => {
    const rng = mulberry32(seed * 1913);
    const chain = simulateChain(rng, P, rng() < vowelShare ? 0 : 1, N - 1);
    const indep = Array.from({ length: N }, () => (rng() < vowelShare ? 0 : 1));
    return { chain, indep, chainPairs: pairCounts(chain), indepPairs: pairCounts(indep) };
  }, [seed, P, vowelShare]);

  const rows = [
    { label: 'Pushkin', colour: INK.event, c: { vv: ONEGIN.vv, cc: ONEGIN.cc, mixed: ONEGIN.mixed } },
    { label: 'Markov chain', colour: INK.sim, c: sims.chainPairs },
    { label: 'Independent letters', colour: INK.fail, c: sims.indepPairs },
  ];
  const exactIndepVV = (N - 1) * vowelShare * vowelShare;

  const callout = `Markov found ${int(ONEGIN.vowels)} vowels in ${int(N)} letters, ${pct(vowelShare, 1)}. If each letter were chosen independently, about ${int(exactIndepVV)} adjacent pairs would be two vowels; the simulated independent text has ${int(sims.indepPairs.vv)}. Pushkin has ${int(ONEGIN.vv)}. In Russian a vowel is followed by another vowel only ${pct(P[0][0], 1)} of the time, and a consonant by a consonant ${pct(P[1][1], 1)}. A chain that remembers just the previous letter, with those probabilities, produces ${int(sims.chainPairs.vv)} vowel pairs in a simulated text of the same length.`;

  const sample = sims.chain.slice(0, 60);
  const sampleIndep = sims.indep.slice(0, 60);

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={150} label="Vowel–vowel, consonant–consonant and mixed pairs in Pushkin's text, a simulated Markov chain and simulated independent letters.">
          {(w) => {
            const left = 8;
            const max = N;
            const bar = (v: number) => ((w - left - 10) * v) / max;
            return (
              <>
                {rows.map((r, i) => {
                  let x = left;
                  const parts = [
                    { v: r.c.vv, col: INK.exact },
                    { v: r.c.cc, col: INK.alt },
                    { v: r.c.mixed, col: INK.dim },
                  ];
                  return (
                    <g key={r.label}>
                      <text x={left} y={12 + i * 46} fontSize={12} fill={r.colour}>
                        {r.label}: {int(r.c.vv)} vowel pairs
                      </text>
                      {parts.map((p, j) => {
                        const x0 = x;
                        x += bar(p.v);
                        return <rect key={j} x={x0} y={17 + i * 46} width={Math.max(0, bar(p.v) - 1)} height={20} fill={p.col} fillOpacity={0.8} />;
                      })}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.exact, label: 'vowel then vowel' },
            { colour: INK.alt, label: 'consonant then consonant' },
            { colour: INK.dim, label: 'mixed' },
          ]}
        />
        <div className="mt-2 space-y-1 px-1 font-mono text-xs break-all" style={{ color: INK.dim }}>
          <div>
            <span style={{ color: INK.sim }}>chain: </span>
            {sample.map((s) => (s === 0 ? 'v' : 'c')).join('')}
          </div>
          <div>
            <span style={{ color: INK.fail }}>independent: </span>
            {sampleIndep.map((s) => (s === 0 ? 'v' : 'c')).join('')}
          </div>
        </div>
      </ChartPanel>
      <DemoControls>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Generate new texts</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={int(ONEGIN.vv)} label="vowel pairs, Pushkin" tone="emerald" />
          <DemoStat value={int(sims.chainPairs.vv)} label="Markov chain" />
          <DemoStat value={int(sims.indepPairs.vv)} label="independent letters" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Counts from A. A. Markov&rsquo;s 1913 paper, as reported by Brian Hayes, &ldquo;First Links in the Markov Chain&rdquo;, American Scientist 101(2), 2013. The
          three printed pair counts add to 20,000 rather than the 19,999 adjacent pairs in 20,000 letters, a discrepancy too small to matter here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
