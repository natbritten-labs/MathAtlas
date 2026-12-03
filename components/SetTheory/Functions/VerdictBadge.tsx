'use client';

import React from 'react';
import { MathText } from '@/components/shared/MathText';
import { INK } from '../shared/canvas';
import type { Verdict } from './verdicts';

/** One of the three verdicts (injective, surjective, bijective) with its reason underneath. */
export function VerdictBadge({ name, alias, v }: { name: string; alias: string; v: Verdict }) {
  const colour = v.state === 'yes' ? INK.good : v.state === 'no' ? INK.bad : INK.muted;
  const word = v.state === 'yes' ? 'yes' : v.state === 'no' ? 'no' : 'not yet';
  return (
    <div className="rounded-lg border p-2.5" style={{ borderColor: colour, background: `${colour}14` }}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">
          {name} <span className="font-normal text-muted-foreground">({alias})</span>
        </span>
        <span className="font-mono text-sm font-bold" style={{ color: colour }}>
          {word}
        </span>
      </div>
      <div className="mt-0.5 text-xs text-muted-foreground">
        <MathText>{v.reason}</MathText>
      </div>
    </div>
  );
}
