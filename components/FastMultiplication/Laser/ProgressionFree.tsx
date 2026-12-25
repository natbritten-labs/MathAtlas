'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { largestFree, ternaryFree } from '@/lib/fast-multiplication/exponent';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The first three-term arithmetic progression in a set, if any. */
function findProgression(set: ReadonlySet<number>): [number, number, number] | null {
  const list = [...set].sort((a, b) => a - b);
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const c = 2 * list[j] - list[i];
      if (set.has(c)) return [list[i], list[j], c];
    }
  return null;
}

/**
 * The laser method keeps copies whose labels avoid three-term progressions. Pick numbers by hand and try to keep
 * as many as the best sets do.
 */
export function ProgressionFree() {
  const [n, setN] = useState(27);
  const [chosen, setChosen] = useState<ReadonlySet<number>>(() => new Set(ternaryFree(27)));
  const largest = useMemo(() => largestFree(n), [n]);
  const visible = useMemo(() => new Set([...chosen].filter((x) => x < n)), [chosen, n]);
  const bad = findProgression(visible);
  const toggle = (x: number) => {
    const next = new Set(visible);
    if (next.has(x)) next.delete(x);
    else next.add(x);
    setChosen(next);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The numbers 0 to {n - 1}. Press numbers to choose them. A three-term progression, like 2, 5, 8, lights up in rose.
        </Caption>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Numbers to choose">
          {Array.from({ length: n }, (_, x) => {
            const on = visible.has(x);
            const inBad = bad?.includes(x);
            return (
              <button
                key={x}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(x)}
                className="h-9 w-9 rounded font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ background: inBad ? INK.wrong : on ? INK.c : INK.panel, color: on ? '#0a0a1a' : INK.dim }}
              >
                {x}
              </button>
            );
          })}
        </div>
        <Key items={[[INK.c, 'chosen'], [INK.wrong, 'a progression among the chosen']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="How many numbers" value={n} min={9} max={40} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setChosen(new Set(ternaryFree(n)))}>Base 3, digits 0 and 1 only</ActionButton>
          <ActionButton onClick={() => setChosen(new Set(largest))}>A largest set</ActionButton>
          <ActionButton onClick={() => setChosen(new Set())}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={visible.size} label="chosen" />
          <DemoStat value={ternaryFree(n).length} label="base 3 rule" />
          <DemoStat value={largest.length} label="largest possible" tone="violet" />
        </div>
        <DemoCallout>
          {bad
            ? `${bad[0]}, ${bad[1]}, ${bad[2]} is a progression: each step is ${bad[1] - bad[0]}. Drop one of them.`
            : visible.size === largest.length
              ? `No progressions, and ${visible.size} numbers: as many as any set below ${n} can have.`
              : `No progressions among ${visible.size} numbers. The largest such set below ${n} has ${largest.length}.`}
        </DemoCallout>
        <DemoNote>
          Numbers whose base-3 digits are all 0 or 1 never form a progression: adding two of them never carries, so a + c = 2b would force a and c to agree digit by digit. That rule keeps about N<sup>0.63</sup> of N numbers. Salem and Spencer (1942) and Behrend (1946) found sets of
          size N<sup>1 − o(1)</sup>, which in the laser method lose nothing in the exponent. The largest set here is found by search.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
