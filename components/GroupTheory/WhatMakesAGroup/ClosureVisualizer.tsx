'use client';

import React, { useState } from 'react';
import { getAllSymmetries } from '@/lib/group-theory/geometry';
import { MathText } from '@/components/shared/MathText';

export function ClosureVisualizer() {
  const n = 3;
  const symmetries = getAllSymmetries(n, 100);
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);

  const permA = symmetries[a].permutation;
  const permB = symmetries[b].permutation;
  const composed = new Array(n);
  for (let i = 0; i < n; i++) composed[i] = permA[permB[i]];

  const resultIdx = symmetries.findIndex(s => s.permutation.every((v, i) => v === composed[i]));

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        Pick any two symmetries of the triangle. Their composition is always another symmetry in the group.
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <select value={a} onChange={e => setA(Number(e.target.value))} className="px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground font-mono">
          {symmetries.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
        </select>
        <span className="text-lg font-mono text-muted-foreground">*</span>
        <select value={b} onChange={e => setB(Number(e.target.value))} className="px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground font-mono">
          {symmetries.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
        </select>
        <span className="text-lg font-mono text-muted-foreground">=</span>
        <span className="px-3 py-2 rounded-lg bg-primary/10 text-teal-800 dark:text-teal-200 font-mono font-semibold">
          <MathText>{resultIdx >= 0 ? symmetries[resultIdx].label : '?'}</MathText>
        </span>
      </div>

      {/* All elements with result highlighted */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {symmetries.map((s, i) => (
          <div
            key={i}
            className={`px-3 py-2 rounded-lg text-center text-sm font-mono transition-all duration-300 ${
              i === resultIdx
                ? 'bg-primary text-primary-foreground ring-2 ring-teal-400 scale-105'
                : i === a
                ? 'bg-primary/10 text-module border border-primary/30'
                : i === b
                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                : 'bg-gray-50 dark:bg-gray-700 text-muted-foreground border border-border'
            }`}
          >
            <MathText>{s.label}</MathText>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        The result <strong className="text-module"><MathText>{resultIdx >= 0 ? symmetries[resultIdx].label : '?'}</MathText></strong> is always in the group. This is <strong>closure</strong>.
      </p>
    </div>
  );
}
