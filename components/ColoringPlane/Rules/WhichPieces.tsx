'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF_TEXT } from '@/lib/coloring-plane/status';
import { Board } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

type Pieces = 'any' | 'measurable' | 'map' | 'polygons';
type Cell = 'out' | 'lean' | 'open' | 'claim';
const LOOK: Record<Cell, { c: string; text: string }> = {
  out: { c: INK.bad, text: 'ruled out' },
  lean: { c: INK.claim, text: 'ruled out by a Lean proof, not yet refereed' },
  claim: { c: INK.claim, text: 'ruled out in a preprint' },
  open: { c: INK.good, text: 'still possible' },
};
const CASES: Record<Pieces, { label: string; cells: [Cell, Cell, Cell, Cell]; text: string }> = {
  any: { label: 'Any sets at all', cells: ['out', 'lean', 'open', 'open'], text: 'The original question. A color may be any set of points, including sets with no area that no one could draw. Four was ruled out in 2018, thirty-seven years after the same was known for measurable sets.' },
  measurable: { label: 'Sets with an area', cells: ['out', 'lean', 'open', 'open'], text: 'Each color must be a measurable set. Kenneth Falconer ruled out four in 1981. OpenAI’s argument, if it holds up, covers this case too: a measurable coloring is one kind of coloring.' },
  map: { label: 'Regions of a map', cells: ['out', 'out', 'open', 'open'], text: 'Each color is made of regions with ordinary borders, finitely many in any bounded area. Five colors fail here by the argument at the corner. Woodall’s proof of 1973 had a gap, and Stephen Townsend’s closed it.' },
  polygons: { label: 'Straight-sided regions', cells: ['out', 'out', 'claim', 'open'], text: 'If every region is a polygon, Sokolov and Voronov argue that six colors fail as well. Hexagons do it in seven, so here the answer would be exactly seven. Their paper is a preprint of February 2025.' },
};

/** The answer depends on what a color is allowed to look like. */
export function WhichPieces() {
  const [pieces, setPieces] = useState<Pieces>('any');
  const now = CASES[pieces];
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {now.cells.map((cell, i) => (
            <div key={i} className="rounded-md p-3 text-center" style={{ border: `2px solid ${LOOK[cell].c}`, background: cell === 'open' ? 'rgba(52,211,153,0.10)' : INK.panel }}>
              <div className="flex justify-center gap-1" aria-hidden>{Array.from({ length: i + 4 }, (_, k) => <span key={k} className="h-3 w-3 rounded-sm" style={{ background: PAINTS[k], opacity: cell === 'open' ? 1 : 0.35 }} />)}</div>
              <div className="mt-2 text-2xl font-bold" style={{ textDecoration: cell === 'open' ? undefined : 'line-through', opacity: cell === 'open' ? 1 : 0.6 }}>{i + 4}</div>
              <div className="text-xs" style={{ color: LOOK[cell].c }}>{LOOK[cell].text}</div>
            </div>
          ))}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What a color may look like" value={pieces} onValueChange={setPieces} options={(Object.keys(CASES) as Pieces[]).map((p) => ({ value: p, label: CASES[p].label }))} />
        <DemoCallout>{now.text}</DemoCallout>
        <DemoNote>As of {AS_OF_TEXT}. The stricter the rule for a color, the more colors it can take, and never fewer. Seven is enough in every case.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
