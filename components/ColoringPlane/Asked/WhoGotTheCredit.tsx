'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CREDITS, PEOPLE } from '@/lib/coloring-plane/credits';
import { Board } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** Thirty years of print, and whom each source named for the problem. */
export function WhoGotTheCredit() {
  const [row, setRow] = useState(0);
  const [person, setPerson] = useState<string | null>(null);
  const now = CREDITS[row];
  const names = PEOPLE.map((p) => p.short);
  return (
    <DemoFrame>
      <Board>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-[11px] sm:text-xs">
            <thead>
              <tr>
                <th className="py-1 pr-1 text-left font-normal" style={{ color: INK.dim }}>In print</th>
                {names.map((n) => <th key={n} className="h-20 px-0 align-bottom font-semibold sm:h-auto" style={{ color: person === n ? PAINTS[0] : INK.text }}><span className="inline-block [writing-mode:vertical-rl] rotate-180 sm:[writing-mode:horizontal-tb] sm:rotate-0">{n}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {CREDITS.map((c, i) => (
                <tr key={`${c.year} ${c.source}`} onClick={() => setRow(i)} style={{ background: i === row ? INK.panel : undefined, cursor: 'pointer' }}>
                  <th scope="row" className="whitespace-nowrap py-1.5 pr-1 text-left font-normal"><button type="button" className="text-left underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-yellow-300" aria-pressed={i === row} onClick={() => setRow(i)}><span className="tabular-nums" style={{ color: INK.dim }}>{c.year}</span> {c.source}</button></th>
                  {names.map((n) => <td key={n}>{c.names.includes(n) ? <span className="mx-auto block h-3.5 w-3.5 rounded-full" style={{ background: person && person !== n ? INK.slate : PAINTS[n === 'Nelson' ? 1 : 0] }} title={`${c.source} names ${n}`} /> : null}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Board>
      <DemoControls>
        <DemoCallout>{now.names.length ? <><strong>{now.source}, {now.year}:</strong> {now.said}</> : <><strong>{now.source}, {now.year}:</strong> {now.said} No name at all.</>}</DemoCallout>
        <p className="text-xs text-muted-foreground">What did each of them really do?</p>
        <OptionGroup aria-label="Person" value={person ?? names[0]} onValueChange={setPerson} options={names.map((n) => ({ value: n, label: n }))} />
        <DemoCallout tone="amber">{PEOPLE.find((p) => p.short === (person ?? names[0]))!.did}</DemoCallout>
        <DemoNote>After Table 3.1 and chapter 3 of Alexander Soifer’s The Mathematical Coloring Book (2009), which settled the question by letters and phone calls to the people involved.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
