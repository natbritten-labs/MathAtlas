'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { EVENTS, STATUS_DATE, type EventKind } from '@/lib/yang-mills/status';

const KINDS: Record<EventKind, { name: string; dot: string }> = {
  idea: { name: 'Ideas', dot: 'bg-slate-400' },
  proved: { name: 'Proofs', dot: 'bg-emerald-400' },
  preprint: { name: 'Preprints', dot: 'bg-teal-600' },
  measured: { name: 'Measurements', dot: 'bg-sky-400' },
  assessed: { name: 'Assessed, not refereed', dot: 'bg-amber-400' },
  unverified: { name: 'Unverified claims', dot: 'bg-rose-400' },
};
type Filter = EventKind | 'all';

/** A dated record of the problem, sorted by the kind of evidence. */
export function StatusBoard() {
  const [filter, setFilter] = useState<Filter>('all');
  const [title, setTitle] = useState(EVENTS.find((e) => e.kind === 'assessed')!.title);
  const shown = EVENTS.filter((e) => filter === 'all' || e.kind === filter);
  const open = shown.find((e) => e.title === title) ?? shown[shown.length - 1];

  return (
    <DemoFrame>
      <DemoControls className="border-t-0">
        <OptionGroup aria-label="Kind of entry" options={[{ value: 'all' as Filter, label: 'Everything' }, ...(Object.keys(KINDS) as EventKind[]).map((k) => ({ value: k as Filter, label: KINDS[k].name }))]} value={filter} onValueChange={setFilter} />
      </DemoControls>
      <ol className="space-y-1 p-3 sm:p-4">
        {shown.map((e) => (
          <li key={e.title}>
            <button type="button" aria-expanded={e === open} onClick={() => setTitle(e.title)} className={cn('w-full rounded-lg border border-transparent px-3 py-1.5 text-left text-sm transition-colors hover:border-primary/40', e === open && 'border-primary/40 bg-primary/5')}>
              <span className="flex items-baseline gap-2.5">
                <span aria-hidden className={cn('h-2 w-2 shrink-0 self-center rounded-full', KINDS[e.kind].dot)} />
                <span className="w-24 shrink-0 text-xs tabular-nums text-muted-foreground">{e.date}</span>
                <span className="font-medium">{e.title}</span>
              </span>
              {e === open && (
                <span className="mt-1.5 block pl-[1.1rem] text-sm leading-relaxed text-muted-foreground">
                  {e.detail} <span className="block pt-1 text-xs">{KINDS[e.kind].name}. Source: {e.source}.</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
      <DemoControls>
        <DemoCallout>
          {filter === 'proved' ? (
            <><strong>Nothing here is a gap in the continuum.</strong> The proofs of a gap are on lattices at strong coupling, and the continuum proofs are in two dimensions, in finite volume or for short times.</>
          ) : filter === 'measured' ? (
            <><strong>The measurements all say yes.</strong> More than forty years of them agree that a gap exists, and they give its size.</>
          ) : filter === 'assessed' || filter === 'unverified' || filter === 'preprint' ? (
            <><strong>These entries may change.</strong> They describe what could be read on {STATUS_DATE}. None of the arguments had been refereed and generally accepted by then.</>
          ) : filter === 'idea' ? (
            <><strong>The questions are old.</strong> Pauli’s question about the mass was asked before the paper of 1954 was written.</>
          ) : (
            <><strong>On {STATUS_DATE} the problem was open.</strong> The first half, existence, had a construction that one group of experts judged to be a proof, with no journal review yet. The second half, the mass gap, had no accepted proof.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
