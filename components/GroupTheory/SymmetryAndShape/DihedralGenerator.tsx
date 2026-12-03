'use client';

import React, { useState, useCallback } from 'react';
import { buildDihedralGroup } from '@/lib/group-theory/dihedral';
import { compose, type Permutation } from '@/lib/galois/groups';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function DihedralGenerator() {
  const [n, setN] = useState(3);
  const elements = buildDihedralGroup(n);
  const [discovered, setDiscovered] = useState<Set<string>>(new Set(['e']));
  const [stepLog, setStepLog] = useState<string[]>(['Start with identity e']);

  const rot: Permutation = Array.from({ length: n }, (_, i) => (i + 1) % n);
  const ref: Permutation = Array.from({ length: n }, (_, i) => (n - i) % n);

  const reset = () => {
    setDiscovered(new Set(['e']));
    setStepLog(['Start with identity e']);
  };

  const findLabel = (perm: Permutation): string => {
    const found = elements.find(el => el.permutation.every((v, i) => v === perm[i]));
    return found?.label ?? '?';
  };

  const step = useCallback(() => {
    const currentElements = elements.filter(el => discovered.has(el.label));
    const newDiscovered = new Set(discovered);
    const newLogs: string[] = [];

    let foundNew = false;
    for (const el of currentElements) {
      for (const [gen, genLabel] of [[rot, 'r'], [ref, 's']] as [Permutation, string][]) {
        const product = compose(el.permutation, gen);
        const label = findLabel(product);
        if (!newDiscovered.has(label)) {
          newDiscovered.add(label);
          newLogs.push(`${el.label} * ${genLabel} = ${label}`);
          foundNew = true;
        }
      }
      if (foundNew) break; // one step at a time
    }

    if (!foundNew) {
      newLogs.push('All elements discovered!');
    }

    setDiscovered(newDiscovered);
    setStepLog(prev => [...prev, ...newLogs]);
  }, [n, discovered, elements, rot, ref]);

  const discoverAll = () => {
    const allLabels = new Set(elements.map(el => el.label));
    setDiscovered(allLabels);
    setStepLog(prev => [...prev, `All ${elements.length} elements of D${n} discovered!`]);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select
          value={n}
          onChange={(e) => { setN(Number(e.target.value)); reset(); }}
          className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground"
        >
          {[3, 4, 5, 6].map(v => (
            <option key={v} value={v}>D{v} (order {2*v})</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <ActionButton primary size="default" onClick={step}>
          Step
        </ActionButton>
        <ActionButton onClick={discoverAll} size="default">
          Discover All
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Element grid */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mb-4">
        {elements.map(el => (
          <div
            key={el.label}
            className={`px-3 py-2 rounded-lg text-center text-sm font-mono transition-all duration-300 ${
              discovered.has(el.label)
                ? el.isRotation
                  ? 'bg-primary/10 text-teal-800 dark:text-teal-200 border border-primary/30'
                  : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'bg-secondary text-muted-foreground border border-border'
            }`}
          >
            <MathText>{discovered.has(el.label) ? el.label : '?'}</MathText>
          </div>
        ))}
      </div>

      {/* Discovery log */}
      <div className="bg-muted/50 rounded-lg p-3 max-h-32 overflow-y-auto">
        {stepLog.map((log, i) => (
          <p key={i} className="text-xs font-mono text-muted-foreground">
            <MathText>{log}</MathText>
          </p>
        ))}
      </div>

      <p className="mt-3 text-sm text-muted-foreground">
        Discovered: <strong className="text-module">{discovered.size}</strong> / {elements.length} elements
      </p>
    </div>
  );
}
