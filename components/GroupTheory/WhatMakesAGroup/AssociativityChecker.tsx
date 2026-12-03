'use client';

import React, { useState } from 'react';
import { getAllSymmetries } from '@/lib/group-theory/geometry';
import { MathText } from '@/components/shared/MathText';

export function AssociativityChecker() {
  const n = 3;
  const symmetries = getAllSymmetries(n, 100);
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);
  const [c, setC] = useState(3);

  const permA = symmetries[a].permutation;
  const permB = symmetries[b].permutation;
  const permC = symmetries[c].permutation;

  // (a * b) * c
  const ab = new Array(n);
  for (let i = 0; i < n; i++) ab[i] = permA[permB[i]];
  const ab_c = new Array(n);
  for (let i = 0; i < n; i++) ab_c[i] = ab[permC[i]];

  // a * (b * c)
  const bc = new Array(n);
  for (let i = 0; i < n; i++) bc[i] = permB[permC[i]];
  const a_bc = new Array(n);
  for (let i = 0; i < n; i++) a_bc[i] = permA[bc[i]];

  const areEqual = ab_c.every((v, i) => v === a_bc[i]);

  const findLabel = (perm: number[]) => {
    const found = symmetries.find(s => s.permutation.every((v, i) => v === perm[i]));
    return found?.label ?? '?';
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        Pick three symmetries a, b, c. Compare (a · b) · c versus a · (b · c).
      </p>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[['a', a, setA], ['b', b, setB], ['c', c, setC]].map(([label, val, setter]) => (
          <div key={label as string} className="flex items-center gap-1">
            <span className="text-sm font-mono text-muted-foreground"><MathText>{label as string}</MathText>=</span>
            <select
              value={val as number}
              onChange={e => (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value))}
              className="px-2 py-1 text-sm rounded border border-border bg-white dark:bg-gray-700 text-foreground font-mono"
            >
              {symmetries.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Left: (a*b)*c */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">(<MathText>{symmetries[a].label}</MathText> * <MathText>{symmetries[b].label}</MathText>) * <MathText>{symmetries[c].label}</MathText></h4>
          <div className="space-y-1 text-sm font-mono text-muted-foreground">
            <p><MathText>{symmetries[a].label}</MathText> * <MathText>{symmetries[b].label}</MathText> = <span className="text-module"><MathText>{findLabel(ab)}</MathText></span></p>
            <p><MathText>{findLabel(ab)}</MathText> * <MathText>{symmetries[c].label}</MathText> = <span className="text-module font-semibold"><MathText>{findLabel(ab_c)}</MathText></span></p>
          </div>
        </div>

        {/* Right: a*(b*c) */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-foreground/80 mb-2"><MathText>{symmetries[a].label}</MathText> * (<MathText>{symmetries[b].label}</MathText> * <MathText>{symmetries[c].label}</MathText>)</h4>
          <div className="space-y-1 text-sm font-mono text-muted-foreground">
            <p><MathText>{symmetries[b].label}</MathText> * <MathText>{symmetries[c].label}</MathText> = <span className="text-module"><MathText>{findLabel(bc)}</MathText></span></p>
            <p><MathText>{symmetries[a].label}</MathText> * <MathText>{findLabel(bc)}</MathText> = <span className="text-module font-semibold"><MathText>{findLabel(a_bc)}</MathText></span></p>
          </div>
        </div>
      </div>

      <div className={`mt-4 p-3 rounded-lg text-sm font-mono text-center ${
        areEqual
          ? 'bg-primary/10 text-module'
          : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
      }`}>
        <MathText>{findLabel(ab_c)}</MathText> {areEqual ? '=' : '!='} <MathText>{findLabel(a_bc)}</MathText> -- Associativity {areEqual ? 'holds!' : 'fails?!'}
      </div>
    </div>
  );
}
