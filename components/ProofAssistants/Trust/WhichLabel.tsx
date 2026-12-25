'use client';

import React, { useState } from 'react';
import { StatusMark } from '@/components/GreatProblems/StatusMark';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { GREAT_PROBLEMS } from '@/lib/great-problems/data';
import { STATUS_INFO, STATUS_ORDER } from '@/lib/great-problems/labels';
import { type Evidence, labelFor } from '@/lib/proof-assistants/trust';
import { Board, Box, Caption, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

export function WhichLabel() {
  const [e, setE] = useState<Evidence>({ released: 'lean', shows: 'yes', rerun: 'anonymous', compared: false, accepted: false });
  const { status, why } = labelFor(e);
  const set = (x: Partial<Evidence>) => setE({ ...e, ...x });
  const same = GREAT_PROBLEMS.filter((p) => p.status === status);
  return (
    <DemoFrame>
      <Board>
        <ul className="dark space-y-1.5" aria-label="The five labels">
          {STATUS_ORDER.map((s) => (
            <li key={s} className="rounded-md px-3 py-2" style={{ background: s === status ? INK.panel : undefined, border: `1.5px solid ${s === status ? INK.picked : INK.faint}`, opacity: s === status ? 1 : 0.5 }} aria-current={s === status || undefined}>
              <StatusMark status={s} />
              <p className="mt-0.5 text-xs" style={{ color: INK.dim }}>{STATUS_INFO[s].meaning}</p>
            </li>
          ))}
        </ul>
        <Box tone={INK.type} title={`Problems with this label on the Great Problems page: ${same.length}`}>
          <p className="text-xs">{same.length ? same.map((p) => p.name).join(', ') : 'None at the moment.'}</p>
        </Box>
      </Board>
      <DemoControls>
        <Caption>What has been released?</Caption>
        <OptionGroup aria-label="Released" options={[{ value: 'nothing', label: 'Nothing' }, { value: 'paper', label: 'A paper' }, { value: 'lean', label: 'Lean files' }]} value={e.released} onValueChange={(released) => set({ released })} />
        {e.released !== 'nothing' && <OptionGroup aria-label="What it shows" options={[{ value: 'yes', label: 'It proves the statement' }, { value: 'no', label: 'It gives a counterexample' }]} value={e.shows} onValueChange={(shows) => set({ shows })} />}
        {e.released === 'lean' && (
          <>
            <Caption>Who outside the work has run the check again?</Caption>
            <OptionGroup aria-label="Who ran it again" options={[{ value: 'nobody', label: 'Nobody' }, { value: 'anonymous', label: 'Somebody without a name' }, { value: 'named', label: 'A named person or group' }]} value={e.rerun} onValueChange={(rerun) => set({ rerun })} />
            {e.rerun !== 'nobody' && <ToggleButton pressed={e.compared} onPressedChange={(compared) => set({ compared })}>They compared the statement with the claim</ToggleButton>}
          </>
        )}
        {e.released !== 'nothing' && <div><ToggleButton pressed={e.accepted} onPressedChange={(accepted) => set({ accepted })}>Refereed, or accepted by mathematicians</ToggleButton></div>}
        <DemoCallout tone={status === 'proved' || status === 'disproved' ? 'emerald' : status === 'lean' ? 'cyan' : 'amber'}><strong>{STATUS_INFO[status].label}.</strong> {why}</DemoCallout>
        <DemoNote>This is the rule used on this site. Others draw the lines elsewhere. {plural(GREAT_PROBLEMS.length, 'problem')} are labelled with it by hand, and the labels change when the evidence does.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
