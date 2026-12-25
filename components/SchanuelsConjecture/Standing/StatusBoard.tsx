'use client';

import React, { useState } from 'react';
import { AS_OF_TEXT, CLAIMS, standingIn, STOPS } from '@/lib/schanuel/status';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, plural, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';
import { LOOK } from './look';

const ORDER = ['proved', 'lean', 'deduced', 'open'] as const;

/** The claims of the module on one board, in any year since 1870. */
export function StatusBoard() {
  const [stop, setStop] = useState(STOPS.length - 1);
  const [picked, setPicked] = useState('schanuel');
  const year = STOPS[stop];
  const now = CLAIMS.map((c) => ({ ...c, now: standingIn(c, year) }));
  const claim = now.find((c) => c.id === picked)!;
  const fresh = now.filter((c) => c.year === year);
  const last = stop === STOPS.length - 1;
  const count = (k: (typeof ORDER)[number]) => now.filter((c) => c.now === k).length;
  return (
    <DemoFrame>
      <Board>
        <p className="mb-3 text-center text-2xl font-bold tabular-nums" style={{ color: INK.white }}>{year}</p>
        <div className="space-y-4">
          {ORDER.filter((k) => count(k) > 0).map((k) => (
            <div key={k}>
              <p className="mb-1.5 text-xs font-semibold" style={{ color: LOOK[k].color }}>{k === 'open' && !last ? 'Not settled yet' : LOOK[k].label} ({count(k)})</p>
              <div className="flex flex-wrap gap-1.5">
                {now.filter((c) => c.now === k).map((c) => (
                  <button key={c.id} type="button" aria-pressed={c.id === picked} onClick={() => setPicked(c.id)} className="min-h-9 rounded-md border px-2.5 py-1 text-left text-sm focus-visible:outline-2 focus-visible:outline-violet-300" style={{ borderColor: c.id === picked ? INK.white : LOOK[k].color, background: c.year === year ? `${LOOK[k].color}40` : INK.panel, color: INK.text }}>
                    {withMath(c.title)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Board>
      <DemoControls>
        <LabeledSlider label="Year" value={stop} min={0} max={STOPS.length - 1} step={1} onValueChange={setStop} displayValue={String(year)} />
        <DemoCallout>
          <span className="block font-semibold">{withMath(claim.title)}</span>
          {claim.now === 'open' && claim.year ? <>In {year} nobody had a proof. Move the slider to {claim.year} to see it change.</> : (
            <>{withMath(claim.detail)} <span className="mt-1 block text-xs text-muted-foreground">Source: {claim.url ? <a className="underline" href={claim.url} target="_blank" rel="noopener noreferrer">{claim.source}</a> : claim.source}.</span></>
          )}
        </DemoCallout>
        <DemoNote>{fresh.length ? <>The {plural(fresh.length, 'brighter button', 'brighter buttons')} changed in {year}. </> : <>Every button is waiting for its proof. </>}The board shows what was known on {AS_OF_TEXT}. Some of these questions were not asked until long after 1870.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
