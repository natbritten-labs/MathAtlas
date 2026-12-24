'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { poolResults, poolsFor } from '@/lib/codes/puzzles';
import { Board, Caption, Cells, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 15;
const POOLS = poolsFor(N);

/** One contaminated sample among fifteen, found with four tests whose results spell its number. */
export function OneBadSample() {
  const [bad, setBad] = useState<ReadonlySet<number>>(new Set([11]));
  const [look, setLook] = useState<number | null>(null);
  const results = useMemo(() => poolResults(N, bad), [bad]);
  const address = results.reduce((s, r, j) => s + (r << j), 0);
  const truth = [...bad].sort((a, b) => a - b);
  const right = bad.size === 0 ? address === 0 : bad.size === 1 && bad.has(address);
  const flip = (i: number) => setBad((s) => { const n = new Set(s); if (!n.delete(i + 1)) n.add(i + 1); return n; });

  return (
    <DemoFrame>
      <Board>
        <Caption>Fifteen samples. Press one to contaminate it or clean it.</Caption>
        <Cells
          size={46} columns={5} label="Samples" onPick={flip}
          cells={Array.from({ length: N }, (_, i) => {
            const s = i + 1;
            const inPool = look !== null && POOLS[look].includes(s);
            return { text: s, colour: inPool ? INK.picked : INK.data, fill: bad.has(s) ? INK.hit : undefined, dim: look !== null && !inPool, below: s.toString(2).padStart(4, '0'), label: `Sample ${s}, ${bad.has(s) ? 'contaminated' : 'clean'}. Press to change.` };
          })}
        />
        <Caption>Four tests, each on a mixture of eight samples. Press a test to see what went into it.</Caption>
        <div className="grid grid-cols-4 gap-1.5">
          {[3, 2, 1, 0].map((j) => (
            <button key={j} type="button" aria-pressed={look === j} onClick={() => setLook(look === j ? null : j)} className="rounded border-2 p-2 text-center focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: results[j] ? INK.hit : INK.panel, color: results[j] ? INK.background : INK.fixed, borderColor: look === j ? INK.picked : 'transparent' }}>
              <span className="block text-xs">digit worth {1 << j}</span>
              <span className="font-mono text-lg font-bold">{results[j]}</span>
            </button>
          ))}
        </div>
        <Key items={[[INK.hit, 'contaminated sample or positive test'], [INK.fixed, 'negative test'], [INK.picked, 'outlined: the test you chose and the samples in it']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setBad(new Set([(truth[0] ?? 0) * 7 % N + 1]))}>Contaminate a different one</ActionButton>
          <ActionButton onClick={() => setBad(new Set())}>Clean all</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={[3, 2, 1, 0].map((j) => results[j]).join('')} label="the four results" />
          <DemoStat value={address || 'none'} label="sample they point to" tone={right ? 'emerald' : 'rose'} />
          <DemoStat value={truth.length > 3 ? `${truth.length} samples` : truth.join(', ') || 'none'} label="really contaminated" tone="rose" />
        </div>
        <DemoCallout tone={right ? 'emerald' : 'rose'}>
          {bad.size === 0
            ? 'All four tests are negative, so all fifteen samples are clean. Contaminate one.'
            : bad.size === 1
              ? `The results read ${address.toString(2).padStart(4, '0')}, which is ${address} in binary. Four tests have picked out one sample in fifteen. This is Hamming’s check matrix, used as a list of what to mix.`
              : bad.has(address)
                ? `The results point to ${address}, which is contaminated, but they give no hint of the ${plural(bad.size - 1, 'other')}. This design is for one bad sample at most.`
                : `The results point to ${address}, which is clean. With ${bad.size} bad samples the positive results overlap, and this design cannot tell.`}
        </DemoCallout>
        <DemoNote>Mixing is not quite the same as adding bits: two bad samples in one mixture give a positive test, where two flipped bits would cancel. Codes for group testing have to allow for that.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
