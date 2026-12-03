'use client';

import React from 'react';
import { MathText } from '@/components/shared/MathText';
import { INK } from '../shared/canvas';
import type { Verdict } from '../Functions/verdicts';

export interface VerdictRow {
  /** The function's name, such as "g ∘ f". */
  name: string;
  /** Domain → codomain, such as "A → C". */
  type: string;
  v: { injective: Verdict; surjective: Verdict; bijective: Verdict };
}

const COLS = [
  ['injective', 'Injective'],
  ['surjective', 'Surjective'],
  ['bijective', 'Bijective'],
] as const;

/** A compact table of the three verdicts for several functions at once, each with its reason. */
export function VerdictGrid({ rows }: { rows: readonly VerdictRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="bg-muted/40">
            <th scope="col" className="px-2 py-1.5 font-medium text-muted-foreground">
              function
            </th>
            {COLS.map(([, label]) => (
              <th key={label} scope="col" className="px-2 py-1.5 font-medium text-muted-foreground">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody aria-live="polite">
          {rows.map((r) => (
            <tr key={r.name} className="border-t align-top">
              <th scope="row" className="whitespace-nowrap px-2 py-1.5 font-mono text-sm font-semibold">
                <MathText>{r.name}</MathText>
                <div className="font-sans text-[10px] font-normal text-muted-foreground">{r.type}</div>
              </th>
              {COLS.map(([key]) => {
                const v = r.v[key];
                const colour = v.state === 'yes' ? INK.good : v.state === 'no' ? INK.bad : INK.muted;
                return (
                  <td key={key} className="px-2 py-1.5" style={{ background: `${colour}12` }}>
                    <div className="font-mono text-sm font-bold" style={{ color: colour }}>
                      {v.state === 'yes' ? 'yes' : v.state === 'no' ? 'no' : '—'}
                    </div>
                    <div className="text-[10px] leading-tight text-muted-foreground">
                      <MathText>{v.reason}</MathText>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
