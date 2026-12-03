'use client';

import React, { useState } from 'react';
import { symmetricGroup3, dihedralGroup, findSubgroups, isNormalSubgroup, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import { computeLeftCosets, computeRightCosets } from '@/lib/group-theory/subgroups';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'S3', getElements: symmetricGroup3 },
  { label: 'D4', getElements: () => dihedralGroup(4) },
];

export function NormalVsNonNormal() {
  const [groupIdx, setGroupIdx] = useState(0);
  const [subgroupIdx, setSubgroupIdx] = useState(0);

  const elements = GROUPS[groupIdx].getElements();
  const subgroups = findSubgroups(elements);
  const H = subgroups[subgroupIdx] || [];
  const labels = elements.map((e, i) => i === 0 ? 'e' : toCycleNotation(e));

  const leftCosets = computeLeftCosets(elements, H);
  const rightCosets = computeRightCosets(elements, H);
  const normal = isNormalSubgroup(elements, H);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={groupIdx} onChange={e => { setGroupIdx(Number(e.target.value)); setSubgroupIdx(0); }} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        <select value={subgroupIdx} onChange={e => setSubgroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {subgroups.map((sg, i) => <option key={i} value={i}>H of order {sg.length}</option>)}
        </select>
        <span className={`text-sm font-semibold ${normal ? 'text-module' : 'text-amber-500'}`}>
          {normal ? 'Normal' : 'Not Normal'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">Left Cosets (gH)</h4>
          <div className="space-y-1">
            {leftCosets.map((coset, i) => (
              <div key={i} className="text-xs font-mono bg-muted/50 rounded p-2 text-muted-foreground">
                <MathText>{'{' + coset.map(idx => labels[idx]).join(', ') + '}'}</MathText>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">Right Cosets (Hg)</h4>
          <div className="space-y-1">
            {rightCosets.map((coset, i) => (
              <div key={i} className="text-xs font-mono bg-muted/50 rounded p-2 text-muted-foreground">
                <MathText>{'{' + coset.map(idx => labels[idx]).join(', ') + '}'}</MathText>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {normal
          ? 'Left and right cosets are equal -- this is a normal subgroup, so we can form a quotient group.'
          : 'Left and right cosets differ -- this subgroup is NOT normal.'}
      </p>
    </div>
  );
}
