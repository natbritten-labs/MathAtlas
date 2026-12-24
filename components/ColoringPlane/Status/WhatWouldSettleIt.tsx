'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF_TEXT } from '@/lib/coloring-plane/status';
import { Board } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

interface News { label: string; low: number; high: number; text: string }
const NEWS: readonly News[] = [
  { label: 'Referees accept the 2026 proof', low: 6, high: 7, text: 'Then five is out for good, and one question is left: six or seven?' },
  { label: 'The 2026 proof has a gap', low: 5, high: 7, text: 'Then the lower bound goes back to de Grey’s five, which does not depend on it. A Lean proof makes a gap in the logic very unlikely. The usual worry is whether the formal statement says the right thing, and here an outside reviewer has compared the two.' },
  { label: 'A graph that needs seven', low: 7, high: 7, text: 'A finite list of points and a checked certificate would end the story: exactly seven. If seven is the answer, such a graph exists, though it may be enormous.' },
  { label: 'A six-coloring by tiles', low: 5, high: 6, text: 'A drawing that anyone could check. If Sokolov and Voronov are right, it could not be made of straight-sided tiles alone: some border would have to be an arc of a circle of radius one, or some corner would have to join more than three tiles. Together with the 2026 proof, it would make the answer exactly six.' },
  { label: 'A six-coloring from the axiom of choice', low: 5, high: 6, text: 'Such a coloring could not be drawn. If the transfer step in the 2026 proof is right, it would also give a coloring by measurable sets, one that misses the rule only on a set of area zero.' },
  { label: 'A computer finds no six-coloring of a big graph', low: 7, high: 7, text: 'If the search finished, that is a graph that needs seven. If it only ran out of time, it is no news at all.' },
];

/** What each piece of news would do to the list of possible answers. */
export function WhatWouldSettleIt() {
  const [at, setAt] = useState(3);
  const now = NEWS[at];
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-3 gap-2">
          {[5, 6, 7].map((n) => {
            const on = n >= now.low && n <= now.high;
            return (
              <div key={n} className="rounded-md p-3 text-center" style={{ border: `2px solid ${on ? INK.good : INK.bad}`, background: on ? 'rgba(52,211,153,0.10)' : INK.panel, opacity: on ? 1 : 0.55 }}>
                <div className="text-3xl font-bold" style={{ textDecoration: on ? undefined : 'line-through' }}>{n}</div>
                <div className="mt-1 flex flex-wrap justify-center gap-1" aria-hidden>{Array.from({ length: n }, (_, k) => <span key={k} className="h-2.5 w-2.5 rounded-sm" style={{ background: PAINTS[k] }} />)}</div>
                <div className="mt-1 text-xs" style={{ color: on ? INK.good : INK.bad }}>{on ? 'possible' : 'out'}</div>
              </div>
            );
          })}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Suppose this happens" value={at} onValueChange={setAt} options={NEWS.map((n, i) => ({ value: i, label: n.label }))} />
        <DemoStat value={now.low === now.high ? now.low : now.high - now.low === 1 ? `${now.low} or ${now.high}` : `${now.low}, 6 or ${now.high}`} label="possible answers, counting only refereed work and this news" />
        <DemoCallout>{now.text}</DemoCallout>
        <DemoNote>None of these had happened by {AS_OF_TEXT}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
