'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { EULER_COUNTEREXAMPLES, advanceFifthSearch, powerSumDifference, startFifthSearch, type FifthSearch } from '@/lib/fermat/beyond';
import { num } from '@/lib/fermat/text';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Run {
  search: FifthSearch;
}
// The search object is advanced in place; a new wrapper tells React that it moved.
const advance = (s: Run): Run => {
  advanceFifthSearch(s.search);
  return { search: s.search };
};
const running = (s: Run) => s.search.next <= s.search.limit;
const CLAIMS = [
  { value: 0, label: '144⁵' },
  { value: 2, label: '422481⁴' },
  { value: 1, label: '20615673⁴' },
] as const;

/** Look for four fifth powers that add to a fifth power, then check the published examples digit by digit. */
export function EulerSums() {
  const [limit, setLimit] = useState(100);
  const [claim, setClaim] = useState<0 | 1 | 2>(0);
  const [nudge, setNudge] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<Run>(() => ({ search: startFifthSearch(limit) }), [limit]);
  const { search } = usePausableRun(box, start, advance, running);
  const done = search.next > limit;
  const tested = Math.max(0, search.next - 1);

  const c = EULER_COUNTEREXAMPLES[claim];
  const terms = c.terms.map((t, i) => (i === 0 ? t + nudge : t));
  const e = BigInt(c.k);
  const difference = powerSumDifference(terms, c.total, c.k);
  const up = c.k === 5 ? '⁵' : '⁴';
  const colours = [INK.x, INK.y, INK.quoted, INK.data];

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <p className="text-center font-serif text-base">a⁵ + b⁵ + c⁵ + d⁵ = e⁵</p>
          <div className="h-4 overflow-hidden rounded" style={{ background: INK.grid }} role="img" aria-label={`Searched every e up to ${tested} of ${limit}`}>
            <div className="h-full" style={{ width: `${(100 * tested) / limit}%`, background: search.found.length ? INK.z : INK.fails, opacity: 0.75 }} />
          </div>
          <p className="text-center text-xs" style={{ color: INK.dim }}>
            every e up to {tested}, {num(search.lookups)} sums looked up
          </p>
          <p className="min-h-6 text-center font-mono" style={{ color: search.found.length ? INK.z : INK.fails }}>
            {search.found.length ? search.found.map((f) => `${f.slice(0, 4).map((t) => `${t}⁵`).join(' + ')} = ${f[4]}⁵`).join(', ') : done ? 'no solution' : 'nothing yet'}
          </p>
          <div className="border-t pt-3" style={{ borderColor: INK.faint }}>
            <div className="mx-auto w-fit max-w-full space-y-0.5 text-right font-mono text-[11px] tabular-nums sm:text-sm">
              {terms.map((t, i) => (
                <p key={i} className="flex justify-between gap-3">
                  <Ink c={colours[i]}>{num(t)}{up}</Ink>
                  <span>{num(BigInt(t) ** e)}</span>
                </p>
              ))}
              <p className="flex justify-between gap-3 border-t pt-0.5" style={{ borderColor: INK.axis }}>
                <span>sum</span>
                <span>{num(difference + BigInt(c.total) ** e)}</span>
              </p>
              <p className="flex justify-between gap-3" style={{ color: INK.z }}>
                <span>{num(c.total)}{up}</span>
                <span>{num(BigInt(c.total) ** e)}</span>
              </p>
            </div>
          </div>
          <Key items={[[INK.fails, 'searched, nothing found'], [INK.z, 'found']]} />
        </Board>
      </div>
      <DemoControls>
        <LabeledSlider label="Search e up to" value={limit} min={50} max={200} step={10} onValueChange={setLimit} />
        <div>
          <p className="mb-2 text-xs text-muted-foreground">Check a published example in full</p>
          <div className="flex flex-wrap gap-2">
            <OptionGroup aria-label="Published example" options={CLAIMS} value={claim} onValueChange={(v) => { setClaim(v); setNudge(0); }} />
            <ActionButton onClick={() => setNudge((n) => (n ? 0 : 1))}>{nudge ? 'Put it back' : 'Raise the first term by 1'}</ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={search.found.length} label={`solutions with e up to ${tested}`} />
          <DemoStat value={difference === BigInt(0) ? 'exactly 0' : num(difference)} label="sum minus the target" alarming={difference !== BigInt(0)} />
        </div>
        <DemoCallout tone={search.found.length ? 'emerald' : 'amber'}>
          {search.found.length
            ? 'Four fifth powers do make a fifth power. Euler’s rule, which asked for at least five, is false. No amount of checking below 144 would have shown it.'
            : done
              ? `Nothing up to ${limit}. If you stopped here, Euler’s rule would look true. Move the slider past 144.`
              : 'Searching. Each total e is compared with every way of choosing four smaller fifth powers.'}
        </DemoCallout>
        <DemoNote>{c.who}. {claim === 0 ? 'Found by a direct search on a CDC 6600 computer.' : claim === 2 ? 'The smallest example with fourth powers.' : 'Found with elliptic curves, which also give infinitely many more.'} The sums are exact whole-number arithmetic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
