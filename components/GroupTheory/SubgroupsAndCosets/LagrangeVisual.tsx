'use client';

import React, { useState } from 'react';
import { cyclicGroup, dihedralGroup, symmetricGroup3, symmetricGroup4, klein4, findSubgroups, type Permutation } from '@/lib/galois/groups';
import { lagrangeCheck } from '@/lib/group-theory/subgroups';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'Z4', getElements: () => cyclicGroup(4) },
  { label: 'Z6', getElements: () => cyclicGroup(6) },
  { label: 'V4', getElements: () => klein4() },
  { label: 'S3', getElements: symmetricGroup3 },
  { label: 'D4', getElements: () => dihedralGroup(4) },
  { label: 'S4', getElements: symmetricGroup4 },
];

export function LagrangeVisual() {
  const [groupIdx, setGroupIdx] = useState(3);

  const elements = GROUPS[groupIdx].getElements();
  const subgroups = findSubgroups(elements);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select value={groupIdx} onChange={e => setGroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label} (order {g.getElements().length})</option>)}
        </select>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        <strong>Lagrange&apos;s Theorem:</strong> The order of every subgroup divides the order of the group.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="py-2 px-3">Subgroup</th>
              <th className="py-2 px-3">|H|</th>
              <th className="py-2 px-3">|G|</th>
              <th className="py-2 px-3">|G|/|H|</th>
              <th className="py-2 px-3">Divides?</th>
            </tr>
          </thead>
          <tbody>
            {subgroups.map((sg, i) => {
              const check = lagrangeCheck(elements.length, sg.length);
              return (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                  <td className="py-2 px-3 font-mono text-xs">H{i}</td>
                  <td className="py-2 px-3 font-mono">{sg.length}</td>
                  <td className="py-2 px-3 font-mono">{elements.length}</td>
                  <td className="py-2 px-3 font-mono">{check.index}</td>
                  <td className="py-2 px-3">
                    <span className={`text-xs font-semibold ${check.divides ? 'text-module' : 'text-red-500'}`}>
                      {check.divides ? 'Yes' : 'No'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Visual bar representation */}
      <div className="mt-4 space-y-2">
        <p className="text-xs text-muted-foreground">Subgroup orders as fractions of |G| = {elements.length}:</p>
        {subgroups.map((sg, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-xs font-mono text-gray-500 w-8">{sg.length}</span>
            <div className="flex-1 h-4 bg-secondary rounded overflow-hidden">
              <div
                className="h-full bg-teal-500 rounded transition-all duration-300"
                style={{ width: `${(sg.length / elements.length) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
