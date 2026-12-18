'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { REQUIREMENTS, THEORIES, type Verdict } from '@/lib/yang-mills/axioms';

const MARK: Record<Verdict, { text: string; className: string }> = {
  yes: { text: 'yes', className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  no: { text: 'no', className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  partly: { text: 'in part', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  open: { text: 'open', className: 'bg-violet-500/20 text-violet-700 dark:text-violet-300' },
};

/** Which theories meet which requirements; choose a theory, then open a requirement. */
export function AxiomLedger() {
  const [id, setId] = useState('phi');
  const [open, setOpen] = useState('positive');
  const theory = THEORIES.find((t) => t.id === id)!;
  const missing = REQUIREMENTS.filter((r) => theory.verdicts[r.id] !== 'yes');

  return (
    <DemoFrame>
      <div className="space-y-1.5 p-3 sm:p-4">
        {REQUIREMENTS.map((r, i) => {
          const v = MARK[theory.verdicts[r.id]];
          return (
            <div key={r.id}>
              {(i === 0 || REQUIREMENTS[i - 1].kind !== r.kind) && (
                <p className="pb-1 pt-2 text-xs font-semibold text-muted-foreground">{r.kind === 'axiom' ? 'The axioms of Osterwalder and Schrader' : 'What the Millennium problem adds'}</p>
              )}
              <button type="button" onClick={() => setOpen(r.id)} aria-expanded={open === r.id} className={cn('w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:border-primary/40', open === r.id && 'border-primary/40 bg-primary/5')}>
                <span className="flex items-center justify-between gap-3">
                  <span className="font-medium">{r.name}</span>
                  <span className={cn('shrink-0 rounded px-2 py-0.5 text-xs font-semibold', v.className)}>{v.text}</span>
                </span>
                {open === r.id && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{r.meaning}</span>}
              </button>
            </div>
          );
        })}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Theory" options={THEORIES.map((t) => ({ value: t.id, label: t.name }))} value={id} onValueChange={setId} itemClassName="h-auto min-h-8 whitespace-normal py-1 text-left" />
        <DemoCallout>
          <strong>{theory.name}</strong> falls short on {missing.length === 0 ? 'nothing' : missing.map((r) => r.name.toLowerCase().replace('yang–mills', 'being Yang–Mills').replace('not free', 'interaction')).join(', ')}. {theory.comment}
          <span className="mt-2 block text-xs text-muted-foreground">Source: {theory.source}.</span>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
