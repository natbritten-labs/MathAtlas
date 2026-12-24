'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { AS_OF_TEXT, STATUS, type Standing, type StatusEntry } from '@/lib/goldbach/status';
import { Board, plural } from '../shared/Plot';
import { INK } from '../shared/palette';

const LOOK: Record<Standing, { c: string; label: string }> = {
  proved: { c: INK.good, label: 'Proved' },
  computed: { c: INK.prime, label: 'Checked by computer' },
  lean: { c: INK.model, label: 'Lean proof, re-checked, not yet refereed' },
  claimed: { c: INK.sum, label: 'Claimed' },
  open: { c: INK.bad, label: 'Open' },
};
const labelOf = (s: StatusEntry) => (s.standing === 'claimed' && s.leanFile ? 'Claimed, with a Lean proof' : LOOK[s.standing].label);
const MEANING: Record<Standing | 'all', string> = {
  all: 'Press an entry to see what it rests on. The first one is the conjecture itself, and nothing below it settles the question.',
  proved: 'Refereed, or accepted by the people who work in the field. Where a paper is still formally a preprint, the entry says so.',
  computed: 'Every case up to the limit was tried. That says nothing about the next one.',
  lean: 'A computer has checked every step of the argument, and a named person outside the team has re-run the check and compared the statement. Referees have not reported yet. Lean guarantees the statement written in the file, so people still have to read that statement.',
  claimed: 'A manuscript, sometimes with a Lean proof of its own. We found no named person outside the team who has confirmed it. Some of these may turn out to be right.',
  open: 'No accepted proof either way.',
};

/** Everything dated in the module, on one board. */
export function StatusBoard() {
  const [filter, setFilter] = useState<Standing | 'all'>('all');
  const [open, setOpen] = useState('two');
  const list = STATUS.filter((s) => filter === 'all' || s.standing === filter);

  return (
    <DemoFrame>
      <Board>
        {list.map((s) => {
          const on = s.id === open;
          return (
            <div key={s.id} className="rounded-md" style={{ background: INK.panel, borderLeft: `4px solid ${LOOK[s.standing].c}` }}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : s.id)} className="w-full p-3 text-left focus-visible:outline-2 focus-visible:outline-yellow-300">
                <span className="block text-xs font-semibold" style={{ color: LOOK[s.standing].c }}>{labelOf(s)}</span>
                <span className="font-semibold"><MathText>{s.title}</MathText></span>
              </button>
              {on && (
                <div className="space-y-2 px-3 pb-3">
                  <p><MathText>{s.summary}</MathText></p>
                  <p style={{ color: INK.dim }}><MathText>{s.detail}</MathText></p>
                  <p className="text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>Source: {s.url ? <a className="underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.source}</a> : s.source}. Checked {s.checked}.</p>
                </div>
              )}
            </div>
          );
        })}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Show" value={filter} onValueChange={setFilter} options={[{ value: 'all', label: 'Everything' }, ...(Object.keys(LOOK) as Standing[]).map((k) => ({ value: k, label: LOOK[k].label }))]} />
        <DemoCallout>{MEANING[filter]}</DemoCallout>
        <DemoNote>{plural(list.length, 'entry', 'entries')} shown, as of {AS_OF_TEXT}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
