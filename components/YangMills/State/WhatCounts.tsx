'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { CASES, CONDITIONS } from '@/lib/yang-mills/status';

/** Tick what a claimed solution shows, and see what is still missing. */
export function WhatCounts() {
  const [has, setHas] = useState<readonly string[]>(CASES.find((c) => c.id === 'construction')!.has);
  const match = CASES.find((c) => c.has.length === has.length && c.has.every((h) => has.includes(h)));
  const missing = CONDITIONS.filter((c) => !has.includes(c.id));
  const names = missing.map((c) => c.missing);
  const list = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const maths = missing.filter((c) => c.id !== 'published' && c.id !== 'accepted');

  return (
    <DemoFrame>
      <div className="space-y-1.5 p-3 sm:p-4">
        {CONDITIONS.map((c) => {
          const on = has.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => setHas(on ? has.filter((h) => h !== c.id) : [...has, c.id])}
              className={cn('flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:border-primary/40', on && 'border-emerald-500/40 bg-emerald-500/10')}
            >
              <span aria-hidden className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold', on ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-muted-foreground/50')}>{on ? '✓' : ''}</span>
              {c.name}
            </button>
          );
        })}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Start from a known case" options={CASES.map((c) => ({ value: c.id, label: c.name }))} value={match?.id ?? ''} onValueChange={(id) => setHas(CASES.find((c) => c.id === id)!.has)} />
        <DemoCallout tone={missing.length === 0 ? 'emerald' : undefined}>
          {missing.length === 0 ? (
            <><strong>Every box is ticked.</strong> Under its published rules the Clay Institute would now consider the solution. No claim has reached this point.</>
          ) : maths.length === 0 ? (
            <><strong>The mathematics would be done.</strong> Still missing: {list}. These conditions exist because long proofs often contain gaps that take time to find.</>
          ) : (
            <><strong>Still missing:</strong> {list}. {match?.note}</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
