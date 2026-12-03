'use client';

import React, { useState } from 'react';
import { GROUP_ZOO } from '@/lib/group-theory/group-zoo';
import { permOrder, findSubgroups, buildCayleyTable } from '@/lib/galois/groups';
import { isTableSymmetric } from '@/lib/group-theory/cayley-table';
import { MathText } from '@/components/shared/MathText';

export function GroupPropertiesCalculator() {
  const [selectedIdx, setSelectedIdx] = useState(7); // S3

  const entry = GROUP_ZOO[selectedIdx];
  const elements = entry.getElements();
  const table = buildCayleyTable(elements);
  const subgroups = findSubgroups(elements);
  const orders = elements.map(e => permOrder(e));
  const orderCounts = new Map<number, number>();
  for (const o of orders) orderCounts.set(o, (orderCounts.get(o) || 0) + 1);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select value={selectedIdx} onChange={e => setSelectedIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUP_ZOO.map((g, i) => <option key={i} value={i}>{g.def.shortName} -- {g.def.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <div className="bg-muted/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-module">{entry.def.order}</div>
          <div className="text-xs text-gray-500">Order</div>
        </div>
        <div className="bg-muted/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-module">{subgroups.length}</div>
          <div className="text-xs text-gray-500">Subgroups</div>
        </div>
        <div className="bg-muted/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-module">{entry.properties.centerSize}</div>
          <div className="text-xs text-gray-500">|Center|</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {[
          ['Abelian', entry.properties.abelian],
          ['Cyclic', entry.properties.cyclic],
          ['Simple', entry.properties.simple],
          ['Symmetric table', isTableSymmetric(table)],
        ].map(([label, val]) => (
          <div key={label as string} className="flex items-center gap-2 text-sm">
            <div className={`w-3 h-3 rounded-full ${val ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <span className="text-foreground/80"><MathText>{label as string}</MathText></span>
          </div>
        ))}
      </div>

      <div className="bg-muted/50 rounded-lg p-3">
        <h4 className="text-xs font-semibold text-muted-foreground mb-2">Element order distribution</h4>
        <div className="flex flex-wrap gap-2">
          {Array.from(orderCounts.entries()).sort((a, b) => a[0] - b[0]).map(([ord, count]) => (
            <span key={ord} className="px-2 py-1 text-xs font-mono bg-card rounded border border-border">
              ord {ord}: {count}x
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
