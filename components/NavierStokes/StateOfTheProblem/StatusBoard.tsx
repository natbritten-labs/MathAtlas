'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { STATUS_DATE, STATUS_ENTRIES, type Standing } from '@/lib/navier-stokes/status';

/** The dated record: every result and claim the module mentions, filtered by the reader. */

const STANDING: Record<Standing, { label: string; className: string; means: string }> = {
  theorem: { label: 'Proved and refereed', className: 'border-emerald-500/50 text-emerald-500', means: 'Published in a refereed journal.' },
  partial: { label: 'Proof partly refereed', className: 'border-teal-500/50 text-teal-500', means: 'Part of the proof has been published in a refereed journal. For the rest we found only a preprint.' },
  checked: { label: 'Lean proof, re-checked independently, not yet refereed', className: 'border-violet-500/50 text-violet-500', means: 'A full proof is public with a Lean version, and a named person outside the authors has re-run that check and compared the statement. We found no refereed version.' },
  claimed: { label: 'Claimed, not refereed', className: 'border-amber-500/50 text-amber-500', means: 'The authors have made a full proof public. We found no refereed version and no independent check of the whole proof.' },
  numerical: { label: 'Computed', className: 'border-sky-500/50 text-sky-500', means: 'A computation, with no claim to be a proof.' },
};
type StandingFilter = Standing | 'all';
type EquationFilter = 'all' | 'Navier–Stokes' | 'Euler' | 'model';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function StatusBoard() {
  const [standing, setStanding] = useState<StandingFilter>('all');
  const [equation, setEquation] = useState<EquationFilter>('Navier–Stokes');
  const shown = STATUS_ENTRIES.filter((e) => (standing === 'all' || e.standing === standing) && (equation === 'all' || e.equation === equation));
  const open = shown.filter((e) => e.clay !== 'none');
  let callout: string;
  if (!shown.length) callout = 'Nothing on this board matches both choices.';
  else if (open.length === 0) callout = `${plural(shown.length, 'entry', 'entries')} shown. ${shown.length === 1 ? 'It settles' : 'Together they settle'} none of the four Clay statements.`;
  else
    callout = `${plural(shown.length, 'entry', 'entries')} shown. ${open.length === 1 ? 'One of them, if it stands, settles Clay statements' : `${open.length} of them, if they stand, each settle Clay statements`}, and by ${STATUS_DATE} ${open.length === 1 ? 'it had not been refereed' : 'none of those had been refereed'}.`;

  return (
    <DemoFrame>
      <ul className="max-h-[34rem] space-y-3 overflow-y-auto p-4" tabIndex={0} aria-label="Results and claims, oldest first">
        {shown.map((e) => (
          <li key={e.id} className="rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-module">{e.date}</span>
              <span className={`rounded border px-1.5 py-0.5 text-xs ${STANDING[e.standing].className}`}>{STANDING[e.standing].label}</span>
              {e.clay !== 'none' && <span className="rounded border border-primary/50 px-1.5 py-0.5 text-xs text-module">Clay {e.clay}</span>}
              <span className="text-xs text-muted-foreground">{e.equation === 'model' ? 'model equation' : e.equation}</span>
            </div>
            <p className="mt-1.5 font-medium">{e.who}</p>
            <p className="mt-0.5">{e.what}</p>
            <p className="mt-1 break-words text-xs text-muted-foreground">{e.source}</p>
          </li>
        ))}
      </ul>
      <DemoControls>
        <OptionGroup
          aria-label="Equation"
          options={[
            { value: 'Navier–Stokes', label: 'Navier–Stokes' },
            { value: 'Euler', label: 'Euler' },
            { value: 'model', label: 'Models' },
            { value: 'all', label: 'Everything' },
          ]}
          value={equation}
          onValueChange={setEquation}
        />
        <OptionGroup
          aria-label="Standing"
          options={[{ value: 'all' as StandingFilter, label: 'Any standing' }, ...(Object.keys(STANDING) as Standing[]).map((s) => ({ value: s as StandingFilter, label: STANDING[s].label }))]}
          value={standing}
          onValueChange={setStanding}
          itemClassName="h-auto min-h-7 max-w-full whitespace-normal py-1 text-left"
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>{standing === 'all' ? `Checked on ${STATUS_DATE}. Recent entries will date quickly.` : STANDING[standing].means}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
