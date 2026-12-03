'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Interactive sigma-algebra builder.
 * Given a finite sample space, users toggle subsets and see
 * whether their collection forms a valid sigma-algebra.
 */
export function SigmaAlgebraDemo({ className = '' }: { className?: string }) {
  const omega = ['a', 'b', 'c', 'd'];
  const allSubsets = generateSubsets(omega);

  const [selected, setSelected] = useState<Set<string>>(
    new Set(['∅', '{a,b,c,d}']) // Start with empty set and Omega
  );

  const toggleSubset = (label: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  // Check sigma-algebra properties
  const selectedSets = allSubsets.filter(s => selected.has(s.label));
  const selectedElements = selectedSets.map(s => s.elements);

  const hasEmpty = selected.has('∅');
  const hasOmega = selected.has(`{${omega.join(',')}}`);

  // Check closure under complement
  const complementsClosed = selectedElements.every(set => {
    const complement = omega.filter(e => !set.includes(e));
    const compLabel = complement.length === 0 ? '∅' : `{${complement.join(',')}}`;
    return selected.has(compLabel);
  });

  // Check closure under union (pairwise)
  let unionsClosed = true;
  for (let i = 0; i < selectedElements.length && unionsClosed; i++) {
    for (let j = i + 1; j < selectedElements.length && unionsClosed; j++) {
      const union = [...new Set([...selectedElements[i], ...selectedElements[j]])].sort();
      const unionLabel = union.length === 0 ? '∅' : `{${union.join(',')}}`;
      if (!selected.has(unionLabel)) unionsClosed = false;
    }
  }

  const isValid = hasEmpty && hasOmega && complementsClosed && unionsClosed;

  // Preset sigma-algebras
  const presets = [
    { name: 'Trivial', sets: ['∅', '{a,b,c,d}'] },
    { name: 'Power set', sets: allSubsets.map(s => s.label) },
    { name: '{{a},{b,c,d}}', sets: ['∅', '{a}', '{b,c,d}', '{a,b,c,d}'] },
    { name: '{{a,b},{c,d}}', sets: ['∅', '{a,b}', '{c,d}', '{a,b,c,d}'] },
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-2">
        {presets.map(p => (
          <ActionButton onClick={() => setSelected(new Set(p.sets))} key={p.name}>
            {p.name}
          </ActionButton>
        ))}
      </div>

      <div className="text-xs text-gray-400 mb-2">
        Ω = {'{'}a, b, c, d{'}'} — click subsets to toggle them in your collection:
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {allSubsets.map(s => (
          <ToggleButton
            pressed={selected.has(s.label)}
            onPressedChange={() => toggleSubset(s.label)}
            key={s.label}
            className="font-mono"
          >
            {s.label}
          </ToggleButton>
        ))}
      </div>

      {/* Validation */}
      <div className="bg-gray-800/50 rounded-lg p-4 space-y-2">
        <h4 className="text-sm font-medium text-gray-200">σ-algebra check ({selected.size} sets selected)</h4>
        <div className="space-y-1 text-sm">
          <div className={hasEmpty ? 'text-emerald-400' : 'text-red-400'}>
            {hasEmpty ? '✓' : '✗'} Contains ∅
          </div>
          <div className={hasOmega ? 'text-emerald-400' : 'text-red-400'}>
            {hasOmega ? '✓' : '✗'} Contains Ω
          </div>
          <div className={complementsClosed ? 'text-emerald-400' : 'text-red-400'}>
            {complementsClosed ? '✓' : '✗'} Closed under complements
          </div>
          <div className={unionsClosed ? 'text-emerald-400' : 'text-red-400'}>
            {unionsClosed ? '✓' : '✗'} Closed under unions
          </div>
        </div>
        <div className={`text-sm font-medium mt-2 ${isValid ? 'text-emerald-400' : 'text-red-400'}`}>
          {isValid ? '✓ Valid σ-algebra!' : '✗ Not a σ-algebra'}
        </div>
      </div>
    </div>
  );
}

/** Generate all subsets of an array, labeled as set notation */
function generateSubsets(elements: string[]): { label: string; elements: string[] }[] {
  const n = elements.length;
  const subsets: { label: string; elements: string[] }[] = [];

  for (let mask = 0; mask < (1 << n); mask++) {
    const subset: string[] = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) subset.push(elements[i]);
    }
    const label = subset.length === 0 ? '∅' : `{${subset.join(',')}}`;
    subsets.push({ label, elements: subset });
  }

  return subsets.sort((a, b) => a.elements.length - b.elements.length);
}
