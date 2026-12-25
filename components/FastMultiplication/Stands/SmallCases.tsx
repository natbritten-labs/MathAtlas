'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SMALL_CASES } from '@/lib/fast-multiplication/records';
import { Bar, Board, Caption } from '../shared/Kit';
import { INK } from '../shared/palette';

/** For each small size: the ordinary count, the fewest products known, and the best lower bound. */
export function SmallCases() {
  const [dims, setDims] = useState(SMALL_CASES[1].dims);
  const c = SMALL_CASES.find((x) => x.dims === dims)!;
  const gap = c.best - c.lower;
  return (
    <DemoFrame>
      <Board>
        <Caption>Products needed to multiply two small square matrices exactly. The truth lies somewhere between the two lower bars.</Caption>
        <div className="space-y-2">
          <Bar share={1} colour={INK.add} label="ordinary method" value={c.schoolbook} />
          <Bar share={c.best / c.schoolbook} colour={INK.product} label={`fewest known: ${c.bestWho}, ${c.bestOver}`} value={c.best} />
          <Bar share={c.lower / c.schoolbook} colour={INK.c} label={`lower bound: ${c.lowerWho}`} value={c.lower} />
        </div>
        {c.note && <p className="text-xs" style={{ color: INK.dim }}>{c.note}</p>}
        <a href={c.source} className="text-xs underline decoration-dotted hover:decoration-solid" style={{ color: INK.dim }} target="_blank" rel="noreferrer">
          Source for the fewest known
        </a>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Size" value={dims} onValueChange={setDims} options={SMALL_CASES.map((x) => ({ value: x.dims, label: x.dims }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={c.best} label="fewest known" tone="violet" />
          <DemoStat value={c.lower} label="lower bound" tone="emerald" />
          <DemoStat value={gap} label="gap" />
        </div>
        <DemoCallout>
          {gap === 0
            ? `Settled: ${c.best} products, and no fewer will do.`
            : `Somewhere from ${c.lower} to ${c.best}. Nobody knows which, even for matrices this small.`}
        </DemoCallout>
        <DemoNote>
          Small cases and ω are separate questions: a 3 × 3 scheme with 21 products would beat Strassen’s exponent, but the bound of 9/4 came from huge tensors, not small schemes. Only 2 × 2 is settled.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
