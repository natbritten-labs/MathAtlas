'use client';

import React, { useState } from 'react';
import { GROUP_ZOO, type GroupZooEntry } from '@/lib/group-theory/group-zoo';
import { buildCayleyTable, toCycleNotation } from '@/lib/galois/groups';
import { elementColorMap } from '@/lib/group-theory/cayley-table';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function SmallGroupsAtlas() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const grouped = new Map<number, GroupZooEntry[]>();
  for (const entry of GROUP_ZOO) {
    const order = entry.def.order;
    if (!grouped.has(order)) grouped.set(order, []);
    grouped.get(order)!.push(entry);
  }

  const selectedEntry = selectedIdx !== null ? GROUP_ZOO[selectedIdx] : null;

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        All 14 groups up to order 8. Click one to see its properties and multiplication table.
      </p>

      {/* Grid by order */}
      <div className="space-y-3 mb-6">
        {Array.from(grouped.entries()).map(([order, entries]) => (
          <div key={order} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-16">Order {order}:</span>
            <div className="flex flex-wrap gap-2">
              {entries.map(entry => {
                const globalIdx = GROUP_ZOO.indexOf(entry);
                return (
                  <ToggleButton
                    pressed={selectedIdx === globalIdx}
                    onPressedChange={() => setSelectedIdx(selectedIdx === globalIdx ? null : globalIdx)}
                    size="default"
                    key={globalIdx}
                    className="font-mono"
                  >
                    <MathText>{entry.def.shortName}</MathText>
                  </ToggleButton>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Detail panel */}
      {selectedEntry && (
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="font-semibold text-foreground mb-1"><MathText>{selectedEntry.def.name}</MathText></h4>
          <p className="text-sm text-muted-foreground mb-3"><MathText>{selectedEntry.def.description}</MathText></p>
          <div className="flex flex-wrap gap-3 text-xs mb-3">
            <span className="px-2 py-1 rounded bg-muted text-foreground/80">Order: {selectedEntry.def.order}</span>
            <span className={`px-2 py-1 rounded ${selectedEntry.properties.abelian ? 'bg-primary/10 text-teal-800 dark:text-teal-200' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200'}`}>
              {selectedEntry.properties.abelian ? 'Abelian' : 'Non-abelian'}
            </span>
            <span className={`px-2 py-1 rounded ${selectedEntry.properties.cyclic ? 'bg-primary/10 text-teal-800 dark:text-teal-200' : 'bg-muted text-foreground/80'}`}>
              {selectedEntry.properties.cyclic ? 'Cyclic' : 'Not cyclic'}
            </span>
            <span className={`px-2 py-1 rounded ${selectedEntry.properties.simple ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-200' : 'bg-muted text-foreground/80'}`}>
              {selectedEntry.properties.simple ? 'Simple' : 'Not simple'}
            </span>
            <span className="px-2 py-1 rounded bg-muted text-foreground/80">
              |Z(G)| = {selectedEntry.properties.centerSize}
            </span>
          </div>

          {/* Mini Cayley table */}
          {selectedEntry.def.order <= 8 && (() => {
            const elements = selectedEntry.getElements();
            const table = buildCayleyTable(elements);
            const colors = elementColorMap(elements.length);
            const labels = elements.map((e, i) => i === 0 ? 'e' : toCycleNotation(e));
            // Truncate label for display
            const shortLabels = labels.map(l => l.length > 5 ? l.slice(0, 5) : l);

            return (
              <div className="overflow-x-auto mt-2">
                <table className="border-collapse">
                  <thead>
                    <tr>
                      <th className="w-8 h-6 text-[8px] font-mono text-gray-500">*</th>
                      {shortLabels.map((l, j) => (
                        <th key={j} className="w-8 h-6 text-[8px] font-mono text-center" style={{ color: colors[j] }}><MathText>{l}</MathText></th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.map((row, i) => (
                      <tr key={i}>
                        <td className="w-8 h-6 text-[8px] font-mono text-center" style={{ color: colors[i] }}><MathText>{shortLabels[i]}</MathText></td>
                        {row.map((val, j) => (
                          <td key={j} className="w-8 h-6 text-[8px] font-mono text-center border border-border" style={{ backgroundColor: colors[val] + '20', color: colors[val] }}>
                            <MathText>{shortLabels[val]}</MathText>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
